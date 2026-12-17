"use client";

import { useEffect, useState } from "react";
import type { Listing, MarketStat, Program, Station } from "@/lib/types";

export type DocDef = { docId: string; name: string; validDays?: number; note?: string };

export type AppData = {
  listings: Listing[];
  stations: Station[];
  programs: Program[];
  docs: DocDef[];
  stats: MarketStat[];
  meta: {
    serviceName: string;
    slogan: string;
    dataAsOf: string;
    listingsAsOf: string;
    tradesAsOf: string;
    programsAsOf: string;
    loanRatesVerifiedAt: string;
    nextAssetRuleDate: string;
    sources: Array<{ name: string; usage: string; url: string }>;
    disclaimer: string;
  };
};

let cache: Promise<AppData> | null = null;

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(path, { cache: "force-cache" });
  if (!response.ok) throw new Error(`${path} ${response.status}`);
  return (await response.json()) as T;
}

function loadData(): Promise<AppData> {
  if (cache) return cache;
  cache = (async () => {
    const [listings, stations, programs, docs, stats, meta] = await Promise.all([
      fetchJson<{ listings: Listing[] }>("/data/listings/sample.json"),
      fetchJson<{ stations: Station[] }>("/data/stations.json"),
      fetchJson<{ programs: Program[] }>("/data/programs/programs.json"),
      fetchJson<{ docs: DocDef[] }>("/data/docs.json"),
      fetchJson<{ stats: MarketStat[] }>("/data/trades/stats.json"),
      fetchJson<AppData["meta"]>("/data/meta.json"),
    ]);
    return {
      listings: listings.listings,
      stations: stations.stations,
      programs: programs.programs,
      docs: docs.docs,
      stats: stats.stats,
      meta,
    };
  })();
  return cache;
}

export function useAppData(): { data: AppData | null; error: string | null } {
  const [data, setData] = useState<AppData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    loadData()
      .then((value) => {
        if (alive) setData(value);
      })
      .catch((err: unknown) => {
        if (alive) setError(err instanceof Error ? err.message : "데이터를 불러오지 못했습니다.");
      });
    return () => {
      alive = false;
    };
  }, []);

  return { data, error };
}
