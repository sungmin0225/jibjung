import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "집중 (JibJung) - 내 집 찾기에 집중",
  description:
    "내 주거 조건을 한 번 입력하면 나를 중심으로 매물과 주택 지원사업이 모여, 반경 탐색, AI 브리핑, 매물 분석으로 다음 행동까지 안내하는 주거 탐색 웹앱",
  applicationName: "집중 (JibJung)",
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
