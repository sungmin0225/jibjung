import Link from "next/link";

/**
 * 집중 마크: 딥 네이비 바탕 위 집 실루엣 안에 앰버 빛(과녁)이 맺힌 모양.
 * 지붕은 앰버 골드, 집 몸체는 짙은 네이비, 안쪽 원은 따뜻한 불빛을 뜻한다.
 */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="jibjung-glow" cx="50%" cy="58%" r="55%">
          <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.55" />
          <stop offset="70%" stopColor="#FBBF24" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="#0F172A" />
      <circle cx="20" cy="24" r="11" fill="url(#jibjung-glow)" />
      <path d="M20 8.4 7.9 19.4l2.4 2.2L20 12.6l9.7 9 2.4-2.2z" fill="#FBBF24" />
      <path d="M12.4 17.6 20 10.6l7.6 7v13.2h-2.9v-9.4h-9.4v9.4h-2.9z" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1.1" strokeLinejoin="round" />
      <circle cx="20" cy="25" r="5" fill="none" stroke="#F59E0B" strokeWidth="1.8" />
      <circle cx="20" cy="25" r="1.9" fill="#FBBF24" />
    </svg>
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
    <Link href={href} className="flex items-center gap-2" aria-label="집중 홈으로">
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
            JibJung
          </span>
        ) : null}
      </span>
    </Link>
  );
}
