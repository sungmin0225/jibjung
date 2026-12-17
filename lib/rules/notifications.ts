import { dDay } from "@/lib/demo/clock";
import { fmtMoney } from "@/lib/format";
import type { BoardEntry, DocVaultEntry, FilteredListing, ProgramMatch } from "@/lib/types";

export type Notice = {
  id: string;
  kind: "listing" | "program" | "doc";
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  href?: string;
};

export function buildNotifications(input: {
  today: string;
  newListings: FilteredListing[];
  matches: ProgramMatch[];
  board: Record<string, BoardEntry>;
  vault: Record<string, DocVaultEntry>;
  docs: Array<{ docId: string; name: string; validDays?: number }>;
  readIds: string[];
}): Notice[] {
  const notices: Notice[] = [];
  const read = new Set(input.readIds);

  if (input.newListings.length > 0) {
    const first = input.newListings[0];
    notices.push({
      id: `new-listings-${input.today}`,
      kind: "listing",
      title: `새 매물 ${input.newListings.length}건`,
      body: first
        ? `${first.listing.nearestStation.name} 근처 ${fmtMoney(first.listing.deposit)} 매물부터 확인해 보세요.`
        : "조건에 맞는 새 매물이 올라왔습니다.",
      createdAt: input.today,
      read: read.has(`new-listings-${input.today}`),
      href: "/app/explore",
    });
  }

  for (const match of input.matches) {
    const entry = input.board[match.program.id];
    if (!entry) continue;
    if (entry.status !== "hope" && entry.status !== "interest") continue;
    const d = dDay(match.program.period?.applyEnd, new Date(`${input.today}T00:00:00+09:00`));
    if (d === null || d > 7 || d < 0) continue;
    notices.push({
      id: `deadline-${match.program.id}-${d}`,
      kind: "program",
      title: `${match.program.title} 마감 D-${d}`,
      body: entry.status === "hope" ? "희망으로 표시한 공고입니다. 서류 진행률을 확인하세요." : "관심으로 표시한 공고의 마감이 가까워졌습니다.",
      createdAt: input.today,
      read: read.has(`deadline-${match.program.id}-${d}`),
      href: `/app/programs/${match.program.id}`,
    });
  }

  for (const doc of input.docs) {
    const entry = input.vault[doc.docId];
    if (!entry?.has || !entry.issuedAt || !doc.validDays) continue;
    const age = dDay(entry.issuedAt, new Date(`${input.today}T00:00:00+09:00`));
    if (age === null) continue;
    const remaining = doc.validDays + age;
    if (remaining > 7) continue;
    notices.push({
      id: `doc-${doc.docId}`,
      kind: "doc",
      title: `${doc.name} 재발급이 필요할 수 있습니다`,
      body: `발급일 ${entry.issuedAt} 기준 유효기간이 ${Math.max(0, remaining)}일 남았습니다.`,
      createdAt: input.today,
      read: read.has(`doc-${doc.docId}`),
      href: "/app/me/docs",
    });
  }

  return notices;
}
