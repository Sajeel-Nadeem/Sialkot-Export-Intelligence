import type { ReactNode } from "react";
import { CraftReveal } from "@/components/craft-reveal";
import { SeiLogo } from "@/components/sei-logo";

type AuthShellProps = {
  eyebrow: string;
  headline: string;
  pitch: string;
  footnote: string;
  title: string;
  subtitle: string;
  children: ReactNode;
};

/** Split-screen layout shared by the sign-in and registration pages. */
export function AuthShell({ eyebrow, headline, pitch, footnote, title, subtitle, children }: AuthShellProps) {
  return (
    <main className="auth-page">
      <section className="auth-aside">
        <SeiLogo href="/" />
        <div className="auth-copy"><span className="eyebrow">{eyebrow}</span><h1>{headline}</h1><p>{pitch}</p></div>
        <div className="auth-ball">
          <CraftReveal
            baseSrc="/hero/ball-raw-sm.webp"
            revealSrc="/hero/ball-finished-sm.webp"
            width={1300}
            height={1064}
            alt="A hand-stitched football in progress."
            radius={0.15}
          />
        </div>
        <small>{footnote}</small>
      </section>
      <section className="auth-content">
        <div className="auth-box">
          <SeiLogo href="/" compact />
          <h2>{title}</h2>
          <p>{subtitle}</p>
          {children}
        </div>
      </section>
    </main>
  );
}
