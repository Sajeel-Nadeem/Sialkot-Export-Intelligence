import Link from "next/link";

/** Football mark: green ball, ink pentagon and seams. */
export function SeiMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  return (
    <svg className={`brand-mark ${className}`} width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#1bc45a" stroke="currentColor" strokeWidth="2.5" />
      <path d="M20 13.2l6.5 4.7-2.5 7.6h-8l-2.5-7.6z" fill="currentColor" />
      <path d="M20 13.2V3M26.5 17.9l9.6-3.1M24 25.5l6 8.2M16 25.5l-6 8.2M13.5 17.9l-9.6-3.1" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function SeiLogo({ compact = false, href = "/dashboard" }: { compact?: boolean; href?: string }) {
  return (
    <Link href={href} className="brand" aria-label="SEI — Sialkot Export Intelligence">
      <SeiMark size={compact ? 32 : 38} />
      <span className="brand-copy"><strong>Sialkot</strong><small>Export Intelligence</small></span>
    </Link>
  );
}
