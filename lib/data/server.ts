import listingsJson from "@/public/data/listings/sample.json";
import stationsJson from "@/public/data/stations.json";
import programsJson from "@/public/data/programs/programs.json";
import docsJson from "@/public/data/docs.json";
import metaJson from "@/public/data/meta.json";
import statsJson from "@/public/data/trades/stats.json";
import type { Listing, MarketStat, Program, Station } from "@/lib/types";

type DocsFile = { asOf: string; note: string; docs: Array<{ docId: string; name: string; validDays?: number; note?: string }> };
type MetaFile = {
  serviceName: string;
  slogan: string;
  demo: boolean;
  dataAsOf: string;
  listingsAsOf: string;
  tradesAsOf: string;
  programsAsOf: string;
  loanRatesVerifiedAt: string;
  nextAssetRuleDate: string;
  sources: Array<{ name: string; usage: string; url: string }>;
  disclaimer: string;
};

export const LISTINGS = (listingsJson as { listings: Listing[] }).listings;
export const STATIONS = (stationsJson as { stations: Station[] }).stations;
export const PROGRAMS = (programsJson as { programs: Program[] }).programs;
export const DOCS = (docsJson as DocsFile).docs;
export const META = metaJson as MetaFile;
export const MARKET_STATS = (statsJson as { stats: MarketStat[] }).stats;
