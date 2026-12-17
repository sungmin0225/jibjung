"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { useDerived } from "@/lib/hooks/useDerived";
import { useAppStore, useHydrated } from "@/lib/store/useAppStore";
import { buildNotifications } from "@/lib/rules/notifications";

const KIND_LABELS = { listing: "매물", program: "공고", doc: "서류" } as const;

export default function NotificationsPage() {
  const hydrated = useHydrated();
  const derivedResult = useDerived();
  const derived = derivedResult.derived;
  const savedNotifications = useAppStore((s) => s.notifications);
  const syncNotifications = useAppStore((s) => s.syncNotifications);
  const markNotificationsRead = useAppStore((s) => s.markNotificationsRead);
  const board = useAppStore((s) => s.board);
  const vault = useAppStore((s) => s.vault);

  const computed = useMemo(() => {
    if (!derived) return null;
    return buildNotifications({
      today: derived.today,
      newListings: derived.newListings,
      matches: derived.matches,
      board,
      vault,
      docs: derived.data.docs,
      readIds: savedNotifications.filter((n) => n.read).map((n) => n.id),
    });
  }, [derived, board, vault, savedNotifications]);

  useEffect(() => {
    if (computed) syncNotifications(computed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [computed]);

  if (!hydrated) return <div className="p-6 text-sm text-slate-500">알림을 불러오는 중입니다.</div>;

  const notifications = computed ?? savedNotifications;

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
        로그인과 서버 저장이 없는 데모라서 알림은 화면을 열 때마다 내 조건으로 다시 계산됩니다.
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
            지금은 새 알림이 없습니다. 신규 매물이 생기거나 희망 공고 마감이 다가오면 여기에 표시됩니다.
          </li>
        ) : null}
      </ul>
    </div>
  );
}
