import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "InstaGrade AI — Instagram Profile Auditor",
  description: "Goal-aware Instagram profile audits for public profiles.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <footer className="footer">
          <div className="home-shell footer-inner">
            <div>
              <div className="footer-brand">InstaGrade AI</div>
              <div className="footer-sub">Made to help people build cleaner, clearer Instagram profiles.</div>
            </div>
            <div className="footer-links">
              <a href="/analyze">Analyze</a>
              <a href="/tools">Free tools</a>
              <a href="https://www.instagram.com/mr_anurag_dash/" target="_blank" rel="noreferrer">Founder · @mr_anurag_dash</a>
            </div>
          </div>
          <div className="home-shell footer-copy">© 2026 InstaGrade AI · Built by Anurag Dash</div>
        </footer>
      </body>
    </html>
  );
}
