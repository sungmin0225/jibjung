"use client";

import Link from "next/link";
import { useAppStore, useHydrated } from "@/lib/store/useAppStore";

const KIND_LABELS = { listing: "매물", program: "공고", doc: "서류" } as const;

export default function NotificationsPage() {
  const hydrated = useHydrated();
  const notifications = useAppStore((s) => s.notifications);
  const markNotificationsRead = useAppStore((s) => s.markNotificationsRead);

  if (!hydrated) return <div className="p-6 text-sm text-slate-500">알림을 불러오는 중입니다.</div>;

  return (
    <div className="px-4 py-4 lg:px-0">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-extrabold text-navy-900">알림 센터</h1>
        {notifications.length > 0 ? (
          <button type="button" className="btn btn-secondary btn-sm" onClick={markNotificationsRead}>
            모두 읽음
          </button>
        ) : null}
      </div>
      <p className="mt-1 text-[12px] text-slate-500">
        로그인과 서버 저장이 없는 데모라서, 알림은 앱에 들어올 때마다 다시 계산됩니다. 홈 화면을 한 번 열면 최신 알림이 채워집니다.
      </p>

      <ul className="mt-3 space-y-2">
        {notifications.map((notice) => (
          <li key={notice.id} className={`card p-3 ${notice.read ? "opacity-70" : ""}`}>
            <div className="flex items-center gap-2">
              <span className={notice.read ? "badge badge-neutral" : "badge badge-info"}>{KIND_LABELS[notice.kind]}</span>
              <p className="text-[13px] font-semibold text-navy-900">{notice.title}</p>
              {!notice.read ? <span className="ml-auto h-2 w-2 rounded-full bg-danger" aria-label="읽지 않음" /> : null}
            </div>
            <p className="mt-1 text-[12px] leading-relaxed text-slate-600">{notice.body}</p>
            {notice.href ? (
              <Link href={notice.href} className="btn btn-ghost btn-sm mt-1">
                열기
              </Link>
            ) : null}
          </li>
        ))}
        {notifications.length === 0 ? (
          <li className="card card-pad text-[13px] text-slate-600">
            아직 알림이 없습니다. 홈 화면을 열면 신규 매물과 마감 공고를 모아 보여드립니다.
          </li>
        ) : null}
      </ul>
    </div>
  );
}
