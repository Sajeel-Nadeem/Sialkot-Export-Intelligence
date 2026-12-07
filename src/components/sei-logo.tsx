import Link from "next/link";

export function SeiMark({ size = 38, className = "" }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" fill="none" role="img" aria-label="SEI globe and trade arrow">
      <defs>
        <linearGradient id="sei-blue" x1="9" y1="8" x2="55" y2="57" gradientUnits="userSpaceOnUse"><stop stopColor="#58B7FF"/><stop offset="1" stopColor="#0756D9"/></linearGradient>
      </defs>
      <circle cx="31" cy="32" r="23" stroke="url(#sei-blue)" strokeWidth="4"/>
      <path d="M9 32h44M31 9c-7 7-11 15-11 23s4 16 11 23M31 9c7 7 11 15 11 23s-4 16-11 23M14 19c10 6 24 6 35 0M14 45c10-6 24-6 35 0" stroke="url(#sei-blue)" strokeWidth="2.2" strokeLinecap="round" opacity=".9"/>
      <path d="M7 48 39 29l-2-8 19-5-5 19-6-5-34 23-4-5Z" fill="url(#sei-blue)" stroke="#B9E3FF" strokeWidth="1.4" strokeLinejoin="round"/>
    </svg>
  );
}

export function SeiLogo({ compact = false, href = "/dashboard" }: { compact?: boolean; href?: string }) {
  return (
    <Link href={href} className={`brand ${compact ? "brand-compact" : ""}`} aria-label="SEI — Sialkot Export Intelligence">
      <SeiMark size={compact ? 34 : 40} />
      <span className="brand-copy"><strong>SEI</strong><small>Sialkot Export Intelligence</small></span>
    </Link>
  );
}
