import { z } from "zod";

export const dealTypeSchema = z.enum(["jeonse", "monthly", "sale"]);
export const buildingTypeSchema = z.enum(["apt", "officetel", "villa", "house"]);

export const conditionsSchema = z.object({
  dealType: dealTypeSchema,
  anchors: z.array(z.string().min(1)).min(1).max(3),
  radiusKm: z.number().min(0.5).max(5),
  depositMax: z.number().min(0).max(200000),
  monthlyRentMax: z.number().min(0).max(2000),
  salePriceMax: z.number().min(0).max(500000),
  rooms: z.enum(["any", "1", "2", "3plus"]),
  areaMin: z.number().min(0).max(500).nullable(),
  areaMax: z.number().min(0).max(500).nullable(),
  buildingTypes: z.array(buildingTypeSchema),
  moveInBy: z.string().nullable(),
  priorities: z.array(z.string().max(30)).max(10),
});

export const profileSchema = z.object({
  birthYear: z.number().int().min(1930).max(2026).nullable(),
  householdType: z.enum(["single", "pre_married", "newlywed", "with_children", "other"]).nullable(),
  marriageStatus: z.enum(["single", "pre", "married"]).nullable(),
  marriageYear: z.number().int().min(1950).max(2035).nullable(),
  incomeBand: z.object({ self: z.string().nullable(), combined: z.string().nullable() }),
  assetBand: z.string().nullable(),
  carValueBand: z.string().nullable(),
  isHomeless: z.boolean().nullable(),
  homelessYears: z.number().int().min(0).max(80).nullable(),
  residenceRegion: z.enum(["서울", "경기", "인천", "부산", "대전", "대구", "광주", "기타"]).nullable(),
  workRegion: z.enum(["서울", "경기", "인천", "부산", "대전", "대구", "광주", "기타"]).nullable(),
  subscriptionAccount: z.enum(["yes", "no", "unknown"]),
  specialFlags: z.array(z.string().max(30)).max(10),
  applicationDate: z.string().min(8).max(10),
});

export const extractedSchema = z.object({
  dealType: dealTypeSchema.nullable(),
  deposit: z.number().min(0).max(200000).nullable(),
  monthlyRent: z.number().min(0).max(2000).nullable(),
  salePrice: z.number().min(0).max(500000).nullable(),
  areaM2: z.number().min(0).max(500).nullable(),
  floor: z.string().max(20).nullable(),
  buildingType: buildingTypeSchema.nullable(),
  maintenanceFee: z.number().min(0).max(500).nullable(),
  moveInDate: z.string().max(10).nullable(),
  address: z.string().max(80).nullable(),
  specialTerms: z.array(z.string().max(300)).max(20),
  userKnown: z.object({
    marketSalePrice: z.number().min(0).max(500000).optional(),
    seniorDebt: z.number().min(0).max(500000).optional(),
    violationBuilding: z.boolean().nullable().optional(),
  }),
});

export const analysisRequestSchema = z.object({
  source: z.object({
    url: z.string().max(2000).optional(),
    og: z
      .object({
        title: z.string().max(300).optional(),
        description: z.string().max(1000).optional(),
        siteName: z.string().max(200).optional(),
      })
      .optional(),
    rawText: z.string().max(4000).optional(),
  }),
  extracted: extractedSchema,
  conditions: conditionsSchema,
  profile: profileSchema,
});

export const briefingRequestSchema = z.object({
  today: z.string().min(8).max(10),
  personaLabel: z.string().max(40),
  conditionsSummary: z.string().max(200),
  candidates: z
    .array(
      z.object({
        candidateId: z.string().max(120),
        type: z.string().max(40),
        priority: z.number(),
        title: z.string().max(120),
        reason: z.string().max(300),
        cta: z.string().max(40),
        deepLink: z.string().max(300),
        facts: z.record(z.string(), z.union([z.string(), z.number()])),
      }),
    )
    .max(10),
  counts: z.object({
    newListings: z.number(),
    newPrograms: z.number(),
    hopeBoard: z.number(),
    savedListings: z.number(),
  }),
});

export const programBriefRequestSchema = z.object({
  programIds: z.array(z.string().max(80)).min(1).max(5),
  profile: profileSchema,
  conditions: conditionsSchema,
});

export const listingSchema = z.object({
  id: z.string(),
  isSample: z.literal(true),
  dealType: dealTypeSchema,
  buildingType: buildingTypeSchema,
  deposit: z.number().min(0),
  monthlyRent: z.number().min(0),
  salePrice: z.number().nullable(),
  areaM2: z.number().positive(),
  rooms: z.number().int().min(1).max(10),
  floor: z.number().int().min(0).max(100),
  totalFloors: z.number().int().min(0).max(100),
  builtYear: z.number().int().min(1900).max(2030),
  maintenanceFee: z.number().min(0),
  moveIn: z.object({ type: z.enum(["immediate", "date"]), date: z.string().optional() }),
  location: z.object({ lat: z.number(), lng: z.number(), dongName: z.string(), jitterM: z.number() }),
  anchorStationId: z.string(),
  nearestStation: z.object({ name: z.string(), distanceM: z.number() }),
  derivedFrom: z.object({ tradeStatId: z.string(), method: z.enum(["median_band", "range_sample"]) }),
  publishedOffsetDays: z.number().int().min(0).max(60),
  scenarioTags: z.array(z.string()),
  description: z.string(),
  specialTerms: z.array(z.string()),
  marketSalePriceRef: z.number().nullable(),
});

export type ConditionsInput = z.infer<typeof conditionsSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
