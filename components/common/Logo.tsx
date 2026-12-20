import Image from "next/image";
import Link from "next/link";

/**
 * 집중 마크: 딥 네이비 라운드 타일 위에 앰버 골드 집 모양 핀을 중심으로
 * 민트·스카이 블루 핀이 뒤로 겹쳐 있는 3D 맵 핀 클러스터.
 * 최종 로고 시안 1(downloads/jibjung-logo-multi-1.png)을 규격별로 만든
 * /brand/jibjung-logo.png를 쓴다.
 */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <Image
      src="/brand/jibjung-logo.png"
      alt=""
      width={128}
      height={128}
      className={`${className} shrink-0 select-none`}
      aria-hidden="true"
    />
  );
}

export function Logo({
  href = "/app",
  tone = "light",
  size = "md",
  showEnglish = true,
}: {
  href?: string;
  tone?: "light" | "dark";
  size?: "sm" | "md";
  showEnglish?: boolean;
}) {
  const markClass = size === "sm" ? "h-7 w-7" : "h-8 w-8";
  const wordClass = size === "sm" ? "text-[17px]" : "text-lg";
  return (
    <Link href={href} className="-my-2 flex min-h-11 items-center gap-2 py-2" aria-label="집중 홈으로">
      <LogoMark className={markClass} />
      <span className="flex items-baseline gap-1.5">
        <span className={`${wordClass} font-extrabold tracking-tight ${tone === "dark" ? "text-white" : "text-navy-900"}`}>
          집<span className={tone === "dark" ? "text-amber-300" : "text-amber-700"}>중</span>
        </span>
        {showEnglish ? (
          <span
            className={`text-[10px] font-semibold uppercase tracking-[0.16em] ${
              tone === "dark" ? "text-navy-200" : "text-slate-400"
            }`}
          >
            Zip-ing
          </span>
        ) : null}
      </span>
    </Link>
  );
}
