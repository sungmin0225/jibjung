"use client";

import { useDerived } from "@/lib/hooks/useDerived";
import { useAppStore, useHydrated } from "@/lib/store/useAppStore";

export default function DocsPage() {
  const hydrated = useHydrated();
  const { derived } = useDerived();
  const vault = useAppStore((s) => s.vault);
  const setVaultEntry = useAppStore((s) => s.setVaultEntry);

  if (!hydrated || !derived) return <div className="p-6 text-sm text-slate-500">서류 보관함을 불러오는 중입니다.</div>;

  return (
    <div className="px-4 py-4 lg:px-0">
      <h1 className="text-lg font-extrabold text-navy-900">서류 보관함</h1>
      <p className="mt-1 text-[12px] text-slate-500">
        서류 이름과 발급일만 저장합니다. 파일 업로드는 받지 않으며, 체크리스트의 보유 서류는 자동으로 체크됩니다.
      </p>

      <ul className="mt-3 space-y-2">
        {derived.data.docs.map((doc) => {
          const entry = vault[doc.docId];
          return (
            <li key={doc.docId} className="card p-3">
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 accent-[#1a3766]"
                  checked={Boolean(entry?.has)}
                  onChange={(e) => setVaultEntry(doc.docId, { has: e.target.checked, issuedAt: entry?.issuedAt })}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-navy-900">
                    {doc.name}
                    {doc.validDays ? <span className="ml-1 text-[11px] text-slate-400">유효 {doc.validDays}일</span> : null}
                  </p>
                  {doc.note ? <p className="mt-0.5 text-[11px] text-slate-500">{doc.note}</p> : null}
                  {entry?.has ? (
                    <div className="mt-1.5 flex items-center gap-2">
                      <label className="text-[11px] text-slate-500" htmlFor={`issued-${doc.docId}`}>
                        발급일
                      </label>
                      <input
                        id={`issued-${doc.docId}`}
                        type="date"
                        className="rounded-lg border border-line px-2 py-1 text-[11px]"
                        value={entry.issuedAt ?? ""}
                        onChange={(e) => setVaultEntry(doc.docId, { has: true, issuedAt: e.target.value })}
                      />
                      {doc.validDays && entry.issuedAt ? (
                        <span className="text-[10px] text-slate-500">
                          발급 후 {doc.validDays}일 이내 사용 권장
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </label>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
        발급일은 유효기간이 지난 서류를 알려드리기 위한 정보입니다. 공고마다 요구하는 서류와 유효기간이 다를 수 있으니
        신청 전 공고 원문을 확인하세요.
      </p>
    </div>
  );
}
