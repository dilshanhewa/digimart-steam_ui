"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function Footer() {
  const [currentYear, setCurrentYear] = useState(2025);

  useEffect(() => {
    setCurrentYear(new Date().getFullYear());
  }, []);

  return (
    <footer style={{ background: "var(--surface-1)", borderTop: "1px solid var(--border)", marginTop: 80, padding: "56px 32px 32px" }}>
      <div style={{ maxWidth: 1320, margin: "0 auto" }}>

        {/* Top grid: 2fr 1fr 1fr 1fr */}
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: 48, paddingBottom: 48, borderBottom: "1px solid var(--border)" }}>

          {/* Brand column */}
          <div>
            <div style={{ fontFamily: "var(--font-bc)", fontSize: 26, fontWeight: 700, letterSpacing: "0.06em", marginBottom: 12 }}>
              GAME<em style={{ fontStyle: "normal", color: "var(--red)" }}>VAULT</em>
              <span style={{ fontSize: 11, fontWeight: 500, color: "var(--muted)", marginLeft: 4, letterSpacing: "0.1em" }}>LK</span>
            </div>
            <p style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.7, maxWidth: 280 }}>
              Sri Lanka&apos;s most trusted gaming marketplace. Steam games, PS5 titles, wallet top-ups, and verified accounts — all priced and paid in LKR.
            </p>
          </div>

          {/* Shop */}
          <div>
            <h4 style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 16 }}>Shop</h4>
            <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
              {[
                { label: "Special Offers", href: "/search?sale=1" },
                { label: "Top Sellers", href: "/search?sort=topsellers" },
                { label: "Action Games", href: "/search?genre=action" },
                { label: "RPG", href: "/search?genre=rpg" },
                { label: "Strategy", href: "/search?genre=strategy" },
              ].map(link => (
                <li key={link.label}>
                  <Link href={link.href} style={{ fontSize: 13, color: "var(--muted)", textDecoration: "none", transition: "color 0.2s" }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "var(--text)"}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "var(--muted)"}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Marketplace */}
          <div>
            <h4 style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 16 }}>Marketplace</h4>
            <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
              {[
                { label: "Koko Payment Guide", href: "#" },
                { label: "Dynamic LKR Pricing", href: "#" },
                { label: "Refund Policy", href: "#" },
                { label: "Privacy Policy", href: "#" },
                { label: "Terms & Conditions", href: "#" },
              ].map(link => (
                <li key={link.label}>
                  <Link href={link.href} style={{ fontSize: 13, color: "var(--muted)", textDecoration: "none", transition: "color 0.2s" }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "var(--text)"}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "var(--muted)"}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 16 }}>Support</h4>
            <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
              {[
                { label: "How It Works", href: "#how-it-works" },
                { label: "Browse All Games", href: "/shop" },
                { label: "My Orders", href: "/orders" },
                { label: "Account", href: "/account" },
                { label: "Contact Us", href: "#" },
              ].map(link => (
                <li key={link.label}>
                  <Link href={link.href} style={{ fontSize: 13, color: "var(--muted)", textDecoration: "none", transition: "color 0.2s" }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "var(--text)"}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "var(--muted)"}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* Bottom bar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: 28, flexWrap: "wrap", gap: 16 }}>
          <p style={{ fontSize: 12, color: "rgba(255,255,255,0.2)" }}>
            © {currentYear} GameVault LK · Operated in Sri Lanka · Not affiliated with Valve Corporation
          </p>
          <div style={{ display: "flex", gap: 8 }}>
            {["Koko Pay", "Steam API", "Zero Scam Policy"].map(badge => (
              <span key={badge} style={{ fontSize: 11, fontWeight: 600, padding: "4px 10px", borderRadius: 4, background: "var(--surface-3)", color: "var(--muted)", border: "1px solid var(--border)" }}>
                {badge}
              </span>
            ))}
          </div>
        </div>

      </div>
    </footer>
  );
}
