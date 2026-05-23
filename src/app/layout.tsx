import type { Metadata } from "next";
import { Righteous, Poppins } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";

// Righteous → --font-bc (display headings, prices, labels)
const bc = Righteous({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-bc",
  display: "swap",
});

// Poppins → --font-barlow (body, paragraphs, UI text)
const barlow = Poppins({
  weight: ["400", "600", "800"],
  subsets: ["latin"],
  variable: "--font-barlow",
  display: "swap",
});

export const metadata: Metadata = {
  title: "GAMEVAULT LK — Buy Steam Games",
  description: "Buy Steam games at the best prices in Sri Lanka",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${bc.variable} ${barlow.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
