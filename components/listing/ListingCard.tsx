"use client";

import Link from "next/link";
import { DemoBadge, FitBadge, NewBadge } from "@/components/common/Badges";
import { BUILDING_LABELS, DEAL_LABELS, fmtArea, fmtDistance, fmtMoney } from "@/lib/format";
import type { FilteredListing } from "@/lib/types";

export function ListingCard({
  item,
  saved,
  onToggleSave,
  compact = false,
}: {
  item: FilteredListing;
  saved: boolean;
  onToggleSave: (id: string) => void;
  compact?: boolean;
}) {
  const { listing, fit } = item;
  const price =
    listing.dealType === "sale"
      ? `매매 ${fmtMoney(listing.salePrice ?? 0)}`
      : listing.dealType === "monthly"
        ? `보증금 ${fmtMoney(listing.deposit)} / 월세 ${listing.monthlyRent}만 원`
        : `전세 ${fmtMoney(listing.deposit)}`;

  return (
    <article className="card p-3.5">
      <div className="flex items-center gap-1.5">
        {item.isNew ? <NewBadge /> : null}
        <DemoBadge />
        <span className="chip">{BUILDING_LABELS[listing.buildingType]}</span>
        <span className="chip">{DEAL_LABELS[listing.dealType]}</span>
        <div className="ml-auto">
          <FitBadge score={fit.score} />
        </div>
      </div>

      <Link href={`/app/explore/${listing.id}`} className="mt-2 block">
        <p className="text-[15px] font-bold text-navy-900">{price}</p>
        <p className="mt-0.5 text-[12px] text-slate-600">
          {fmtArea(listing.areaM2)}, {listing.floor}층, {listing.location.dongName}
        </p>
        <p className="text-[12px] text-slate-500">
          {listing.nearestStation.name} {fmtDistance(listing.nearestStation.distanceM)}, 입주{" "}
          {listing.moveIn.type === "immediate" ? "즉시" : listing.moveIn.date}
        </p>
      </Link>

      {compact ? null : (
        <div className="mt-2 flex flex-wrap gap-1">
          {fit.chips.map((chip, index) => (
            <span key={`${chip}-${index}`} className="chip">
              {chip}
            </span>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center gap-2">
        <Link href={`/app/analyze?listing=${listing.id}`} className="btn btn-secondary btn-sm">
          AI 분석
        </Link>
        <Link href={`/app/explore/${listing.id}`} className="btn btn-ghost btn-sm">
          자세히
        </Link>
        <button
          type="button"
          onClick={() => onToggleSave(listing.id)}
          aria-pressed={saved}
          className={`btn btn-sm ml-auto ${saved ? "btn-selected" : "btn-secondary"}`}
        >
          {saved ? "찜함" : "찜"}
        </button>
      </div>
    </article>
  );
}
