import type { Metadata, Viewport } from "next";
import { Baloo_2, Geist_Mono } from "next/font/google";
import "./globals.css";

// Typo « bubble » de la DA Gartic Phone ; Geist Mono reste sur les chiffres
// denses (code, grille, dernier numéro) pour leur chasse fixe.
const baloo = Baloo_2({
  variable: "--font-baloo",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Bingo",
  description: "Suivi partagé des numéros sortis au bingo.",
  // Outil privé entre amis : on ne veut pas être indexé.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  // Haut du dégradé violet (--bg-from, cf. globals.css).
  themeColor: "#341a62",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${baloo.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
