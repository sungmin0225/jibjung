export type DealType = "jeonse" | "monthly" | "sale";
export type BuildingType = "apt" | "officetel" | "villa" | "house";
export type RoomsFilter = "any" | "1" | "2" | "3plus";

export type StationRegion = "서울" | "경기" | "인천" | "부산" | "대구" | "대전" | "광주";

export type Station = {
  id: string;
  name: string;
  /** 검색 결과·칩에 보여 주는 구분 라벨. 예: 교대 (서울 2, 3호선) */
  label?: string;
  region?: StationRegion;
  lines: string;
  area?: string;
  isDemo?: boolean;
  lat: number;
  lng: number;
  dongs: string[];
  priceFactor: number;
};

export type Listing = {
  id: string;
  isSample: true;
  dealType: DealType;
  buildingType: BuildingType;
  deposit: number;
  monthlyRent: number;
  salePrice: number | null;
  areaM2: number;
  rooms: number;
  floor: number;
  totalFloors: number;
  builtYear: number;
  maintenanceFee: number;
  moveIn: { type: "immediate" | "date"; date?: string };
  location: { lat: number; lng: number; dongName: string; jitterM: number };
  anchorStationId: string;
  nearestStation: { name: string; distanceM: number };
  derivedFrom: { tradeStatId: string; method: "median_band" | "range_sample" };
  publishedOffsetDays: number;
  scenarioTags: string[];
  description: string;
  specialTerms: string[];
  marketSalePriceRef: number | null;
};

export type MarketStat = {
  id: string;
  stationId: string;
  buildingType: BuildingType;
  dealType: DealType;
  medianDeposit: number;
  medianMonthlyRent: number;
  sampleCount: number;
  asOf: string;
};

export type BuildingTypeFilter = BuildingType | "all";

export type Conditions = {
  dealType: DealType;
  anchors: string[];
  radiusKm: number;
  depositMax: number;
  monthlyRentMax: number;
  salePriceMax: number;
  rooms: RoomsFilter;
  areaMin: number | null;
  areaMax: number | null;
  buildingTypes: BuildingType[];
  moveInBy: string | null;
  priorities: string[];
};

export type HouseholdType = "single" | "pre_married" | "newlywed" | "with_children" | "other";
export type MarriageStatus = "single" | "pre" | "married";
export type Sido = "서울" | "경기" | "인천" | "부산" | "대전" | "대구" | "광주" | "기타";

export type Profile = {
  birthYear: number | null;
  householdType: HouseholdType | null;
  marriageStatus: MarriageStatus | null;
  marriageYear: number | null;
  incomeBand: { self: string | null; combined: string | null };
  assetBand: string | null;
  carValueBand: string | null;
  isHomeless: boolean | null;
  homelessYears: number | null;
  residenceRegion: Sido | null;
  workRegion: Sido | null;
  subscriptionAccount: "yes" | "no" | "unknown";
  specialFlags: string[];
  applicationDate: string;
};

export type PersonaId = "persona-a" | "persona-b" | "persona-c" | "custom";

export type Persona = {
  id: Exclude<PersonaId, "custom">;
  label: string;
  shortLabel: string;
  summary: string;
  goal: string;
  concerns: string[];
  conditions: Conditions;
  profile: Profile;
  sampleListingId: string;
};

export type Verdict = "eligible" | "likely" | "check_needed" | "ineligible";
export type CheckResult = "pass" | "fail" | "unknown";

export type RuleOp =
  | "between"
  | "eq"
  | "lte"
  | "gte"
  | "in"
  | "includes"
  | "lte_profile_band"
  | "asset_cap"
  | "region_match"
  | "marriage_within_years";

export type RuleCondition = {
  id: string;
  label: string;
  field:
    | "ageYears"
    | "isHomeless"
    | "householdType"
    | "marriageStatus"
    | "incomeCombined"
    | "incomeSelf"
    | "assetTotal"
    | "targetDeposit"
    | "targetMonthlyRent"
    | "targetPrice"
    | "residenceRegion"
    | "workRegion"
    | "subscriptionAccount"
    | "specialFlags"
    | "carValue"
    | "homelessYears"
    | "dealType";
  op: RuleOp;
  value: unknown;
  clauseId: string;
  required: boolean;
  howToCheck: string;
};

export type Clause = {
  clauseId: string;
  type: "eligibility" | "benefit" | "schedule" | "docs" | "etc";
  text: string;
};

export type LoanParams = {
  id: "youth-jeonse" | "newlywed-jeonse" | "general-jeonse" | "didimdol" | "monthly-loan" | "newborn-jeonse" | "newborn-didimdol" | "newlywed-purchase";
  assetCap: Array<{ applyFrom: string; assetMax: number }>;
  incomeMax: number;
  incomeMaxByHousehold?: { twoChild?: number; newlywed?: number; firstHome?: number; newborn?: number };
  ageRange?: [number, number];
  marriageYearsMax?: number;
  depositCapByRegion?: { metro: number; nonMetro: number };
  homePriceCapByHousehold?: { general: number; newlywed: number };
  areaCapM2: number;
  maxAmountByRegion?: { metro: number; nonMetro: number };
  maxAmountByHousehold?: { general: number; firstHome?: number; newlywed?: number; twoChild?: number; youngSingleUnder25?: number };
  ltv: { general: number; firstHome?: number; regulated?: number };
  dti?: number;
  rateTable: { version: string; verifiedAt: string; rows: Array<{ incomeMax: number; rate: number }> };
  rateRange: string;
  rateFloor: number;
  caveats: string[];
};

export type Program = {
  id: string;
  kind: "product" | "notice";
  category: "loan" | "public_rental" | "subscription" | "subsidy";
  title: string;
  agency: string;
  region: { sido: Sido | "ALL"; sigungu?: string[] };
  targetTags: string[];
  dealTypes: DealType[];
  isSample: boolean;
  period?: { announcedAt: string; applyStart?: string; applyEnd?: string; resultAt?: string };
  clauses: Clause[];
  rules: { programId: string; rulesVersion: string; verifiedAt: string; conditions: RuleCondition[] };
  benefit: { type: "loan" | "rent" | "cash" | "supply" | "guarantee"; maxAmount?: number; rateText?: string; normalized: number };
  loanParams?: LoanParams;
  requiredDocs: Array<{ docId: string; name: string; validDays?: number; note?: string }>;
  source: { url: string; name: string; fetchedAt: string; verifiedAt?: string; method: "api" | "manual" };
};

export type ProgramCheck = {
  conditionId: string;
  label: string;
  result: CheckResult;
  clauseId: string;
  myValue: string;
  required: string;
  isRequired: boolean;
  howToCheck: string;
};

export type ProgramMatch = {
  program: Program;
  verdict: Verdict;
  score: number;
  checks: ProgramCheck[];
  unknownCount: number;
  dDay: number | null;
  reasons: string[];
};

export type FitResult = {
  score: number;
  chips: string[];
  breakdown: { budget: number; distance: number; space: number; moveIn: number; priority: number; penalty: number };
};

export type FilteredListing = {
  listing: Listing;
  distanceM: number;
  fit: FitResult;
  isNew: boolean;
};

export type RiskFlag = {
  id: string;
  level: "high" | "medium" | "low";
  status: "confirmed" | "inferred" | "unknown";
  title: string;
  why: string;
  howToCheck: string;
  evidence: Array<{ ref: string; quote: string }>;
};

export type LoanEstimate = {
  productId: string;
  title: string;
  estMin: number;
  estMax: number;
  ownFundsMin: number;
  ownFundsMax: number;
  formula: string;
  caveat: string;
  rateText: string;
};

export type ExtractedListing = {
  dealType: DealType | null;
  deposit: number | null;
  monthlyRent: number | null;
  salePrice: number | null;
  areaM2: number | null;
  floor: string | null;
  buildingType: BuildingType | null;
  maintenanceFee: number | null;
  moveInDate: string | null;
  address: string | null;
  specialTerms: string[];
  userKnown: {
    marketSalePrice?: number;
    seniorDebt?: number;
    violationBuilding?: boolean | null;
  };
};

export type AnalysisResult = {
  oneLine: string;
  mode: "llm" | "rules";
  fit: { score: number; chips: string[]; explanation: string };
  loan: LoanEstimate[];
  loanExplanations: Array<{ productId: string; explanation: string; caveat: string }>;
  risks: RiskFlag[];
  checklist: { beforeContract: string[]; atContract: string[]; beforeBalance: string[] };
  questions: Array<{ q: string; why: string }>;
  unknowns: string[];
  evidence: Array<{ ref: string; quote: string; label: string }>;
  extracted: ExtractedListing;
};

export type ProgramStatus = "interest" | "hope" | "applied" | "pass";

export type BoardEntry = {
  programId: string;
  status: ProgramStatus;
  updatedAt: string;
  reason?: string;
  memo?: string;
};

export type DocVaultEntry = { has: boolean; issuedAt?: string };

export type ActionCandidateType =
  | "deadline_docs"
  | "new_program"
  | "risk_unchecked"
  | "deadline"
  | "new_listing"
  | "doc_expiry"
  | "profile_unknown"
  | "widen_radius";

export type ActionCandidate = {
  candidateId: string;
  type: ActionCandidateType;
  priority: number;
  title: string;
  reason: string;
  cta: string;
  deepLink: string;
  facts: Record<string, string | number>;
};

export type BriefingAction = {
  candidateId: string;
  title: string;
  reason: string;
  cta: string;
  deepLink: string;
  type: ActionCandidateType;
};

export type BriefingResult = {
  greeting: string;
  actions: BriefingAction[];
  mode: "llm" | "rules";
  consideredCount: number;
};

export type OgPreview = {
  ok: boolean;
  reason?: string;
  url?: string;
  title?: string;
  description?: string;
  siteName?: string;
};

export type BandDef = { code: string; label: string; ceiling: number };
