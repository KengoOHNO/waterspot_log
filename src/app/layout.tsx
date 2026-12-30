import type { Metadata } from "next";
import { Shippori_Mincho, Noto_Sans_JP, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const shipporiMincho = Shippori_Mincho({
  weight: ["500", "700", "800"],
  subsets: ["latin"],
  variable: "--font-shippori",
});

const notoSansJp = Noto_Sans_JP({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  variable: "--font-noto-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "みをづくし — SUIMYAKU | 日本全国・水と地形のフィールドマップ",
  description:
    "名水百選200選をはじめ、日本全国の湧水・沢・滝・川辺・用水路を陰影起伏図と地質図とともに記録する和モダン水辺マップ",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body
        className={`${shipporiMincho.variable} ${notoSansJp.variable} ${jetbrainsMono.variable} font-[family-name:var(--font-noto-sans)] antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
