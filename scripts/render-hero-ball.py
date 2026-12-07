"""Render two pixel-aligned images of the same 32-panel football:
   raw.png      - a ball being hand-made (bladder showing, panels missing, waxed thread, needle, loose panels)
   finished.png - the finished, glossy match ball
Both RGBA, same camera, same geometry."""
import itertools, sys
import numpy as np, cv2

OUT = sys.argv[1]
W_IMG, H_IMG = 2200, 1800
CX, CY, R = 1100.0, 840.0, 640.0
rng = np.random.default_rng(7)
phi = (1 + 5 ** .5) / 2

# ---------- geometry: truncated icosahedron projected on a sphere ----------
def cyc(t): a, b, c = t; return [(a, b, c), (c, a, b), (b, c, a)]
def signs(t): return {tuple(x * s for x, s in zip(t, sg)) for sg in itertools.product([1, -1], repeat=3)}
V = set()
for base in [(0, 1, 3 * phi), (1, 2 + phi, 2 * phi), (phi, 2, 2 * phi + 1)]:
    for p in cyc(base): V |= signs(p)
V = np.array(sorted(V), float)
ico = set()
for p in cyc((0, 1, phi)): ico |= signs(p)
ico = np.array(sorted(ico), float)
tri = [ico[i] + ico[j] + ico[k] for i, j, k in itertools.combinations(range(12), 3)
       if all(abs(np.linalg.norm(ico[a] - ico[b]) - 2) < 1e-6 for a, b in [(i, j), (j, k), (i, k)])]
N = np.vstack([ico / np.linalg.norm(ico, axis=1, keepdims=True), np.array(tri) / np.linalg.norm(tri, axis=1, keepdims=True)])
KIND = np.array([0] * 12 + [1] * 20)                     # 0 pentagon, 1 hexagon
D = (V @ N.T).max(0)
Wn = N / D[:, None]                                       # point q on sphere is in face argmax(q.Wn)
F = len(N)
# per adjacent pair: edge tangent
TAN = np.zeros((F, F, 3)); MN = np.zeros((F, F))
for i in range(F):
    for j in range(F):
        on = np.where((np.abs(V @ Wn[i] - 1) < 1e-6) & (np.abs(V @ Wn[j] - 1) < 1e-6))[0]
        m = Wn[i] - Wn[j]; MN[i, j] = np.linalg.norm(m) if i != j else 1
        if len(on) == 2:
            t = V[on[1]] - V[on[0]]; TAN[i, j] = t / np.linalg.norm(t)

# ---------- camera orientation ----------
def rot_to(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b
    vx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + vx + vx @ vx / (1 + c)
def rot_z(t): c, s = np.cos(t), np.sin(t); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
ROT = rot_z(0.35) @ rot_to(N[0], np.array([-0.30, 0.28, 0.91]))    # ball -> camera
NC = N @ ROT.T                                                      # face centres in camera space

# ---------- pixel grid ----------
ys, xs = np.mgrid[0:H_IMG, 0:W_IMG].astype(np.float32)
X = (xs - CX) / R; Y = -(ys - CY) / R; R2 = X ** 2 + Y ** 2
inside = R2 < 1.0 + 4 / R
idx = np.where(inside.ravel())[0]
x = X.ravel()[idx]; y = Y.ravel()[idx]; r2 = np.minimum(R2.ravel()[idx], 1.0)
z = np.sqrt(1 - r2)
ncam = np.stack([x, y, z], 1)
q = ncam @ ROT                                                       # ball space
S = q @ Wn.T
order = np.argsort(-S, axis=1)
f1, f2 = order[:, 0], order[:, 1]
s1 = S[np.arange(len(q)), f1]; s2 = S[np.arange(len(q)), f2]
dist = (s1 - s2) / MN[f1, f2]                                        # ~ angular distance to the seam
tang = TAN[f1, f2]; tcoord = np.einsum('ij,ij->i', q, tang)
sgn = np.where(f1 < f2, 1.0, -1.0)
mhat = (Wn[f1] - Wn[f2]) / MN[f1, f2][:, None]

# leather grain (screen space)
def noise(sig):
    n = cv2.GaussianBlur(rng.standard_normal((H_IMG, W_IMG)).astype(np.float32), (0, 0), sig)
    return (n / n.std()).ravel()[idx]
grain = 0.6 * noise(1.1) + 0.4 * noise(3.5)

def srgb2lin(c): return np.power(np.asarray(c, np.float32), 2.2)
def lin2srgb(c): return np.power(np.clip(c, 0, 1), 1 / 2.2)

LIGHTS = [  # direction (camera space), colour, intensity
    (np.array([-0.55, 0.62, 0.56]), np.array([1.0, 0.97, 0.92]), 1.18),
    (np.array([0.75, -0.05, 0.45]), np.array([0.85, 0.92, 1.0]), 0.28),
    (np.array([0.35, 0.65, -0.65]), np.array([1.0, 1.0, 1.0]), 0.12),   # rim
]
LIGHTS = [(l / np.linalg.norm(l), c, k) for l, c, k in LIGHTS]
VIEW = np.array([0, 0, 1.0])

def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def fres_k(nc):
    return ((1 - np.clip(nc[:, 2], 0, 1)) ** 2)[:, None]

def shade(nc, albedo, spec_k, spec_p, broad=0.0, ao=1.0, softbox=0.0):
    """nc: normals in camera space (n,3); albedo linear (n,3)."""
    amb = (0.16 + 0.10 * nc[:, 1:2]) * ao
    col = albedo * amb
    for L, c, k in LIGHTS:
        ndl = np.clip(nc @ L, 0, None)[:, None]
        col += albedo * ndl * c * k * ao
        h = (L + VIEW); h /= np.linalg.norm(h)
        ndh = np.clip(nc @ h, 0, None)[:, None]
        col += c * k * (spec_k * ndh ** spec_p + broad * ndh ** 6) * (ndl > 0)
    fres = (1 - np.clip(nc[:, 2:3], 0, 1)) ** 4
    col += 0.06 * fres
    if softbox > 0:
        # reflection of a large rectangular studio softbox up-left, plus a thin strip light on the right
        rv = 2 * nc[:, 2:3] * nc - VIEW
        ax, ay = rv[:, 0], rv[:, 1]
        box = smooth(-0.62, -0.50, ax) * (1 - smooth(-0.22, -0.10, ax)) * smooth(0.30, 0.42, ay) * (1 - smooth(0.80, 0.92, ay))
        strip = smooth(0.70, 0.76, ax) * (1 - smooth(0.82, 0.88, ax)) * smooth(-0.30, -0.10, ay) * (1 - smooth(0.35, 0.55, ay))
        col += softbox * (0.55 * box + 0.22 * strip)[:, None] * (0.35 + 0.65 * fres_k(nc))
    return col

f3 = order[:, 2]; s3 = S[np.arange(len(q)), f3]
dist3 = (s1 - s3) / MN[f1, f3]
mhat3 = (Wn[f1] - Wn[f3]) / MN[f1, f3][:, None]

def bulge_normals(amp, lam):
    """Puffy panels: tilt the sphere normal away from the two nearest seams (smooth at panel corners)."""
    nb = q.copy()
    for dd, mh in ((dist, mhat), (dist3, mhat3)):
        dh = amp / lam * np.exp(-np.abs(dd) / lam)
        mt = mh - (np.einsum('ij,ij->i', mh, q))[:, None] * q
        nb = nb + dh[:, None] * mt
    nb /= np.linalg.norm(nb, axis=1, keepdims=True)
    return nb @ ROT.T

def to_image(rgb_lin, alpha_extra=None):
    img = np.zeros((H_IMG * W_IMG, 4), np.float32)
    img[idx, :3] = lin2srgb(rgb_lin)
    a = np.clip((1 - np.sqrt(R2.ravel()[idx])) * R + 0.5, 0, 1)
    img[idx, 3] = a
    return img.reshape(H_IMG, W_IMG, 4)

def contact_shadow():
    sh = np.zeros((H_IMG, W_IMG), np.float32)
    cv2.ellipse(sh, (int(CX + 30), int(CY + R + 40)), (int(R * 0.78), 46), 0, 0, 360, 1.0, -1)
    sh = cv2.GaussianBlur(sh, (0, 0), 38) * 0.42
    core = np.zeros_like(sh)
    cv2.ellipse(core, (int(CX + 18), int(CY + R + 18)), (int(R * 0.42), 16), 0, 0, 360, 1.0, -1)
    sh += cv2.GaussianBlur(core, (0, 0), 12) * 0.35
    return np.clip(sh, 0, 0.75)

def over(top, bottom):
    a = top[..., 3:4]; b = bottom[..., 3:4]
    oa = a + b * (1 - a)
    rgb = (top[..., :3] * a + bottom[..., :3] * b * (1 - a)) / np.maximum(oa, 1e-6)
    return np.concatenate([rgb, oa], -1)

def shadow_layer(alpha, color=(0.08, 0.07, 0.06)):
    out = np.zeros((H_IMG, W_IMG, 4), np.float32); out[..., :3] = color; out[..., 3] = alpha
    return out

seam_w = 0.0072
groove = np.exp(-(dist / seam_w) ** 2)
PERIOD = 0.0155
phase = tcoord / PERIOD

# =================== FINISHED BALL ===================
def make_print():
    from PIL import Image, ImageDraw, ImageFont
    S = 1400
    im = Image.new("L", (S, S), 0); dr = ImageDraw.Draw(im)
    big = ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf", 190)
    small = ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-Bold.otf", 58)
    def center(text, font, yy, track=0):
        w = sum(dr.textlength(ch, font=font) for ch in text) + track * (len(text) - 1)
        xx = (S - w) / 2
        for ch in text:
            dr.text((xx, yy), ch, font=font, fill=255); xx += dr.textlength(ch, font=font) + track
    center("SIALKOT", big, S / 2 - 150, track=6)
    center("HAND STITCHED", small, S / 2 + 96, track=14)
    dr.rectangle([S / 2 - 230, S / 2 + 66, S / 2 + 230, S / 2 + 74], fill=255)
    return np.asarray(im, np.float32) / 255

PRINT = make_print()

def apply_print(alb):
    hexes = np.where(KIND == 1)[0]
    h0 = hexes[np.argmax(NC[hexes, 2] - 0.4 * np.abs(NC[hexes, 0]))]
    c = N[h0]
    right = np.array([1.0, 0, 0]) @ ROT; right -= (right @ c) * c; right /= np.linalg.norm(right)
    up = np.cross(c, right)
    if up @ (np.array([0, 1.0, 0]) @ ROT) < 0: up = -up
    sel = f1 == h0
    u = q[sel] @ right; v = q[sel] @ up
    span = 0.33
    S = PRINT.shape[0]
    px = ((u / span) * 0.5 + 0.5) * (S - 1); py = (0.5 - (v / span) * 0.5) * (S - 1)
    x0 = np.clip(np.floor(px).astype(int), 0, S - 2); y0 = np.clip(np.floor(py).astype(int), 0, S - 2)
    fx = np.clip(px - x0, 0, 1); fy = np.clip(py - y0, 0, 1)
    a = (PRINT[y0, x0] * (1 - fx) * (1 - fy) + PRINT[y0, x0 + 1] * fx * (1 - fy) + PRINT[y0 + 1, x0] * (1 - fx) * fy + PRINT[y0 + 1, x0 + 1] * fx * fy)
    a = a * ((px >= 0) & (px < S - 1) & (py >= 0) & (py < S - 1))
    green = srgb2lin([0.07, 0.72, 0.34])
    out = alb.copy()
    out[sel] = out[sel] * (1 - a[:, None]) + green * a[:, None]
    return out

def finished():
    nc = bulge_normals(0.006, 0.03)
    white = srgb2lin([0.95, 0.95, 0.93]); black = srgb2lin([0.055, 0.058, 0.065])
    alb = np.where((KIND[f1] == 0)[:, None], black, white) * (1 + 0.025 * grain[:, None])
    alb = apply_print(alb)
    dimple = groove * 0 + np.exp(-(dist / 0.011) ** 2) * (0.5 + 0.5 * np.cos(2 * np.pi * phase))
    ao = 1 - 0.62 * groove - 0.10 * dimple
    spec = 0.75 * (1 - 0.8 * groove) * (1 + 0.15 * grain)
    col = shade(nc, alb, spec[:, None], 140, broad=0.05, ao=ao[:, None], softbox=1.0)
    img = to_image(col)
    base = shadow_layer(contact_shadow())
    return over(img, base)

# =================== RAW BALL ===================
def raw():
    target = np.array([0.42, -0.30, 0.86]); target /= np.linalg.norm(target)
    near = np.argsort(-(NC @ target))
    missing = set(near[:4].tolist()) | {near[5]}
    miss = np.array([i in missing for i in range(F)])
    Sp = np.where(miss[None, :], -9, S); Sm = np.where(~miss[None, :], -9, S)
    fp = Sp.argmax(1); fm = Sm.argmax(1)
    in_hole = miss[f1]
    hole_d = (Sm.max(1) - Sp.max(1)) / MN[fm, fp]           # >0 inside hole, distance to its rim
    nc = bulge_normals(0.0035, 0.024)
    cream = srgb2lin([0.93, 0.89, 0.80])
    alb = np.repeat(cream[None], len(q), 0) * (1 + 0.045 * grain[:, None])
    # pencil guide marks on pentagons (not printed yet)
    pent = (KIND[f1] == 0)
    pencil = pent & (np.abs(dist - 0.03) < 0.0018)
    alb[pencil] *= 0.72
    # seams between two present panels: hand stitched with waxed orange thread
    neighbour_missing = miss[f2]
    stitched = (~in_hole) & (~neighbour_missing)
    sd = dist * sgn
    thread_band = np.abs(dist) < 0.017
    diag = np.abs(((phase + sd / 0.017 * 0.55) % 1.0) - 0.5) < 0.13
    thread = stitched & thread_band & diag
    # stitch holes along the rim of the hole (panel edges waiting to be stitched)
    rim = (~in_hole) & neighbour_missing
    hole_pt = rim & (np.hypot(np.abs(dist) - 0.016, ((phase % 1.0) - 0.5) * PERIOD) < 0.0034)
    ao = 1 - 0.50 * groove * stitched
    alb[hole_pt] = srgb2lin([0.20, 0.15, 0.10])
    global RIM_PT
    hp = idx[hole_pt]; hy, hx = hp // W_IMG, hp % W_IMG
    lower = hy > CY + R * 0.35
    k = np.argmin(np.abs(hx[lower] - 1290) + 0.2 * np.abs(hy[lower] - 1400))
    RIM_PT = (float(hx[lower][k]), float(hy[lower][k]))
    orange = srgb2lin([1.0, 0.36, 0.10])
    across = np.clip(1 - (((phase + sd / 0.017 * 0.55) % 1.0) - 0.5) ** 2 / 0.13 ** 2, 0, 1)
    alb[thread] = orange * (0.55 + 0.45 * across[thread, None])
    spec = np.full(len(q), 0.10); spec[thread] = 0.35
    col = shade(nc, alb, spec[:, None], 18, broad=0.02, ao=ao[:, None])
    # cut leather edge: thin light band on present panels right at the hole rim
    cut = rim & (np.abs(dist) < 0.004)
    col[cut] = col[cut] * 0.55 + srgb2lin([0.78, 0.70, 0.58]) * 0.45

    # ----- latex bladder seen through the hole -----
    rb = 0.972
    h = np.where(in_hole)[0]
    r2h = r2[h]
    seeb = r2h < rb ** 2
    hb = h[seeb]
    zb = np.sqrt(rb ** 2 - r2[hb]); nb = np.stack([x[hb], y[hb], zb], 1) / rb
    amber = srgb2lin([0.86, 0.50, 0.16])
    ao_b = np.clip(hole_d[hb] / 0.06, 0, 1) ** 0.7
    ao_b = 0.35 + 0.65 * ao_b
    colb = shade(nb, np.repeat(amber[None], len(hb), 0) * (1 + 0.02 * grain[hb, None]), 0.75, 110, broad=0.08, ao=ao_b[:, None], softbox=0.7)
    # subtle subsurface glow
    colb += srgb2lin([0.55, 0.22, 0.04]) * 0.10 * (1 - nb[:, 2:3])
    col[hb] = colb
    hi = h[~seeb]                                          # looking past the bladder edge into the shell
    col[hi] = srgb2lin([0.42, 0.36, 0.28]) * (0.5 + 0.5 * np.clip(-y[hi] + 0.4, 0, 1))[:, None]
    # valve on the bladder
    vdir = np.array([0.28, -0.16, 0.95]); vdir /= np.linalg.norm(vdir)
    vv = np.where(seeb)[0]
    dv = np.linalg.norm(nb - vdir, axis=1)
    valve = dv < 0.035
    col[hb[valve]] = shade(nb[valve], np.repeat(srgb2lin([0.12, 0.12, 0.13])[None], valve.sum(), 0), 0.6, 60)
    ring = (dv > 0.035) & (dv < 0.05)
    col[hb[ring]] *= 0.82

    img = to_image(col)
    base = shadow_layer(contact_shadow())
    return over(img, base), missing

# ----- loose panels, needle and thread (raw only) -----
def polygon(cx, cy, rad, n, ang):
    return np.array([[cx + rad * np.cos(ang + 2 * np.pi * k / n), cy + rad * np.sin(ang + 2 * np.pi * k / n)] for k in range(n)])

def draw_extras(base_rgba, missing):
    SS = 2
    layer = np.zeros((H_IMG * SS, W_IMG * SS, 4), np.float32)
    shadow = np.zeros((H_IMG, W_IMG), np.float32)
    pieces = [(330, 520, 150, 6, 0.25, 0.97), (1890, 640, 118, 5, -0.4, 0.94), (1600, 250, 100, 6, 0.9, 0.95)]
    for cx, cy, rad, n, ang, tone in pieces:
        pts = polygon(cx, cy, rad, n, ang)
        cv2.fillPoly(shadow, [np.int32(pts + [22, 34])], 1.0, cv2.LINE_AA)
        col = np.array([0.93, 0.89, 0.80]) * tone
        P = np.int32(pts * SS * 16)
        cv2.fillPoly(layer, [P], (*col, 1.0), cv2.LINE_AA, shift=4)
        # light top-left edge, darker bottom-right edge for thickness
        cv2.polylines(layer, [P], True, (*(col * 0.80), 1.0), 3 * SS, cv2.LINE_AA, shift=4)
        # stitch holes along each edge
        for k in range(n):
            a, b = pts[k], pts[(k + 1) % n]
            c = np.array([cx, cy]); e = b - a
            for s in np.linspace(0.08, 0.92, 9):
                p = a + e * s; p = p + (c - p) / np.linalg.norm(c - p) * 12
                cv2.circle(layer, tuple(np.int32(p * SS * 16)), int(3.2 * SS * 16), (0.22, 0.17, 0.12, 1.0), -1, cv2.LINE_AA, shift=4)
        # pencil mark on pentagon
        if n == 5:
            inner = polygon(cx, cy, rad * 0.72, n, ang)
            cv2.polylines(layer, [np.int32(inner * SS * 16)], True, (0.55, 0.52, 0.48, 1.0), 2 * SS, cv2.LINE_AA, shift=4)
    # leather grain on pieces
    g = cv2.GaussianBlur(rng.standard_normal((H_IMG * SS, W_IMG * SS)).astype(np.float32), (0, 0), 2.0)
    layer[..., :3] *= (1 + 0.04 * g / g.std())[..., None]

    # thread: from the hole rim on the ball, looping out to a needle at the right
    rim_pt = np.array(RIM_PT, float)
    needle_tip = np.array([2010.0, 1250.0]); needle_eye = np.array([1745.0, 1445.0])
    def bez(p0, p1, p2, p3, n=200):
        t = np.linspace(0, 1, n)[:, None]
        return (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3
    curve = np.vstack([bez(rim_pt, rim_pt + [40, 190], np.array([1520, 1620]), needle_eye + [-8, 6])])
    cv2.polylines(shadow, [np.int32(curve + [10, 22])], False, 0.6, 7, cv2.LINE_AA)
    cv2.polylines(layer, [np.int32(curve * SS * 16)], False, (1.0, 0.36, 0.10, 1.0), int(6.5 * SS), cv2.LINE_AA, shift=4)
    cv2.polylines(layer, [np.int32((curve + [-1.2, -1.6]) * SS * 16)], False, (1.0, 0.62, 0.38, 1.0), int(2 * SS), cv2.LINE_AA, shift=4)
    # needle: steel, tapered
    d = needle_tip - needle_eye; L = np.linalg.norm(d); u = d / L; nrm = np.array([-u[1], u[0]])
    body = np.array([needle_eye + nrm * 7, needle_tip, needle_eye - nrm * 7, needle_eye - u * 14 - nrm * 6, needle_eye - u * 14 + nrm * 6])
    cv2.fillPoly(shadow, [np.int32(body + [16, 26])], 0.8, cv2.LINE_AA)
    cv2.fillPoly(layer, [np.int32(body * SS * 16)], (0.62, 0.64, 0.68, 1.0), cv2.LINE_AA, shift=4)
    hl = np.array([needle_eye + nrm * 3.5 - u * 10, needle_tip - u * 30 + nrm * 0.5])
    cv2.polylines(layer, [np.int32(hl * SS * 16)], False, (0.97, 0.98, 1.0, 1.0), int(2.4 * SS), cv2.LINE_AA, shift=4)
    eye = needle_eye - u * 2
    cv2.ellipse(layer, tuple(np.int32(eye * SS * 16)), (int(9 * SS * 16), int(2.6 * SS * 16)), float(np.degrees(np.arctan2(u[1], u[0]))), 0, 360, (0.15, 0.15, 0.17, 1.0), -1, cv2.LINE_AA, shift=4)
    # thread end trailing beyond the eye
    tail = bez(needle_eye, needle_eye + [-60, 40], needle_eye + [-90, 120], needle_eye + [-40, 170], 80)
    cv2.polylines(layer, [np.int32(tail * SS * 16)], False, (1.0, 0.36, 0.10, 1.0), int(6.5 * SS), cv2.LINE_AA, shift=4)
    cv2.polylines(shadow, [np.int32(tail + [10, 22])], False, 0.6, 7, cv2.LINE_AA)

    layer = cv2.resize(layer, (W_IMG, H_IMG), interpolation=cv2.INTER_AREA)
    layer[..., :3] = np.where(layer[..., 3:4] > 0, layer[..., :3] / np.maximum(layer[..., 3:4], 1e-6), 0)
    shadow = cv2.GaussianBlur(shadow, (0, 0), 9) * 0.32
    out = over(shadow_layer(shadow), base_rgba)
    return over(layer, out)

def save(img, name):
    rgba = (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)
    cv2.imwrite(f"{OUT}/{name}.png", cv2.cvtColor(rgba, cv2.COLOR_RGBA2BGRA))

fin = finished(); save(fin, "finished")
rw, missing = raw(); rw = draw_extras(rw, missing); save(rw, "raw")
print("ok", sorted(missing))
