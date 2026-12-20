import type { Metadata, Viewport } from "next";
import { resolveSiteUrl } from "@/lib/site";
import "./globals.css";

const TITLE = "집중 (Zip-ing) - 내 집 찾기에 집중";
const DESCRIPTION =
  "조건을 한 번 입력하면 나를 중심으로 매물과 주택 지원사업이 모이는 주거 탐색 웹앱. 반경 탐색, AI 브리핑, 매물 분석으로 다음 행동까지 안내합니다.";

export const metadata: Metadata = {
  metadataBase: resolveSiteUrl(),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "집중 (Zip-ing)",
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "집중 (Zip-ing)",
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
