import type { Metadata, Viewport } from "next";
import "./globals.css";

function resolveSiteUrl(): URL {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return new URL(explicit);
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return new URL(`https://${vercel}`);
  return new URL("http://localhost:3000");
}

const TITLE = "집중 (JibJung) - 내 집 찾기에 집중";
const DESCRIPTION =
  "내 주거 조건을 한 번 입력하면 나를 중심으로 매물과 주택 지원사업이 모여, 반경 탐색, AI 브리핑, 매물 분석으로 다음 행동까지 안내하는 주거 탐색 웹앱";

export const metadata: Metadata = {
  metadataBase: resolveSiteUrl(),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "집중 (JibJung)",
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "집중 (JibJung)",
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0F172A",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
