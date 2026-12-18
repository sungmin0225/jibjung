"use client";

import Link from "next/link";
import { DDayBadge } from "@/components/common/Badges";
import type { BoardEntry, ProgramMatch } from "@/lib/types";

const COLUMNS = [
  { code: "interest", label: "관심", dot: "bg-amber-400" },
  { code: "hope", label: "희망", dot: "bg-mint-400" },
  { code: "applied", label: "신청완료", dot: "bg-azure-400" },
  { code: "pass", label: "패스", dot: "bg-slate-300" },
] as const;

export function ProgramBoard({
  matches,
  board,
  checklists,
}: {
  matches: ProgramMatch[];
  board: Record<string, BoardEntry>;
  checklists: Record<string, Record<string, boolean>>;
}) {
  const byId = new Map(matches.map((m) => [m.program.id, m]));

  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
      {COLUMNS.map((column) => {
        const entries = Object.values(board).filter((entry) => entry.status === column.code);
        return (
          <section key={column.code} className="rounded-2xl bg-panel-strong p-2">
            <h2 className="flex items-center gap-1.5 px-1 py-1 text-[12px] font-bold text-slate-600">
              <span className={`h-2 w-2 rounded-full ${column.dot}`} aria-hidden />
              {column.label} <span className="text-slate-400">{entries.length}</span>
            </h2>
            <div className="space-y-2">
              {entries.length === 0 ? (
                <p className="rounded-xl bg-white/70 px-2 py-3 text-center text-[11px] text-slate-400">비어 있음</p>
              ) : (
                entries.map((entry) => {
                  const match = byId.get(entry.programId);
                  if (!match) return null;
                  const docIds = match.program.requiredDocs.map((d) => d.docId);
                  const done = checklists[match.program.id] ?? {};
                  const completed = docIds.filter((id) => done[id]).length;
                  const percent = docIds.length > 0 ? Math.round((completed / docIds.length) * 100) : 0;
                  return (
                    <div key={entry.programId} className="rounded-xl bg-white p-2.5">
                      <Link href={`/app/programs/${match.program.id}`} className="block">
                        <p className="text-[13px] font-semibold leading-snug text-navy-900">{match.program.title}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">{match.program.agency}</p>
                      </Link>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <DDayBadge dDay={match.dDay} />
                        {entry.reason ? <span className="chip">{entry.reason}</span> : null}
                      </div>
                      {column.code === "hope" || column.code === "applied" ? (
                        <div className="mt-2">
                          <div className="h-1.5 w-full rounded-full bg-panel-strong">
                            <div className="h-1.5 rounded-full bg-gradient-to-r from-mint-400 to-azure-400" style={{ width: `${percent}%` }} />
                          </div>
                          <p className="mt-1 text-[10px] text-slate-500">
                            서류 {completed} / {docIds.length}
                          </p>
                        </div>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
