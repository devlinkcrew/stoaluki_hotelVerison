import type { Metadata, Viewport } from "next";
import { Noto_Sans_JP } from "next/font/google";
import Script from "next/script";
import { SessionKeeper } from "@/components/auth/session-keeper";
import { shouldShowAds } from "@/lib/subscription/should-show-ads";
import "./globals.css";

const notoSansJP = Noto_Sans_JP({
  variable: "--font-noto-sans-jp",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export const viewport: Viewport = {
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "やどあるき",
  description:
    "月替わりで特定のテーマに基づいて厳選されたホテル・旅館を紹介する特集型マップアプリ",
  keywords: ["ホテル", "旅館", "温泉", "宿泊", "旅行", "特集", "おすすめ"],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const showAds = await shouldShowAds();

  return (
    <html lang="ja">
      <head>
        {showAds && (
          <Script
            async
            src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5063108935561137"
            crossOrigin="anonymous"
            strategy="afterInteractive"
          />
        )}
      </head>
      <body className={`${notoSansJP.variable} font-sans antialiased`}>
        <SessionKeeper />
        {children}
      </body>
    </html>
  );
}
