import { describe, expect, it } from "vitest";
import {
  ALL_STATIONS,
  PRESET_STATION_IDS,
  PRESET_STATIONS,
  searchStations,
  stationById,
  stationLabel,
} from "@/lib/data/koreanStations";
import { passesHardFilters } from "@/lib/rules/filter";
import { PERSONAS } from "@/lib/demo/personas";
import listingsJson from "@/public/data/listings/sample.json";
import type { Listing } from "@/lib/types";

const listings = (listingsJson as { listings: Listing[] }).listings;
const labels = (query: string, limit = 15) => searchStations(query, limit).map((station) => stationLabel(station));

describe("전국 도시철도 역 데이터셋", () => {
  it("전국 주요 지역의 역을 800곳 이상 담고 있다", () => {
    expect(ALL_STATIONS.length).toBeGreaterThanOrEqual(800);
    const regions = new Set(ALL_STATIONS.map((station) => station.region));
    for (const region of ["서울", "경기", "인천", "부산", "대구", "대전", "광주"]) {
      expect(regions.has(region as never)).toBe(true);
    }
  });

  it("기존 데모 기준역 5곳은 같은 id와 좌표를 유지한다", () => {
    expect(PRESET_STATIONS.map((station) => station.id)).toEqual([...PRESET_STATION_IDS]);
    expect(stationById("st-sindorim")).toMatchObject({ name: "신도림", lat: 37.5088, lng: 126.8912 });
    expect(stationById("st-sadang")).toMatchObject({ name: "사당", lat: 37.4765, lng: 126.9816 });
    expect(stationById("st-sindorim")?.dongs.length).toBeGreaterThan(0);
  });

  it("라벨에 가운뎃점을 쓰지 않고 모든 라벨이 겹치지 않는다", () => {
    const labelsAll = ALL_STATIONS.map((station) => stationLabel(station));
    expect(new Set(labelsAll).size).toBe(labelsAll.length);
    expect(labelsAll.some((label) => label.includes("·"))).toBe(false);
  });
});

describe("역 검색과 도시 구분", () => {
  it("교대를 검색하면 서울·부산·대구 역을 라벨로 구분해 보여 준다", () => {
    const results = labels("교대");
    expect(results.slice(0, 3)).toEqual([
      "교대 (서울 2, 3호선)",
      "교대 (부산 1호선, 동해선)",
      "교대 (대구 1호선)",
    ]);
  });

  it("역 붙여 검색하거나 지역을 함께 써도 같은 역을 찾는다", () => {
    expect(labels("교대역")[0]).toBe("교대 (서울 2, 3호선)");
    expect(labels("부산 교대")).toEqual(["교대 (부산 1호선, 동해선)"]);
    expect(labels("서울역")[0]).toBe("서울 (서울 1, 4호선, 공항철도)");
  });

  it("시청·종합운동장·중앙처럼 여러 도시에 같은 이름이 있는 역을 구분한다", () => {
    expect(labels("시청")).toEqual(expect.arrayContaining([
      "시청 (서울 1, 2호선)",
      "시청 (부산 1호선)",
      "시청 (대전 1호선)",
    ]));
    expect(labels("종합운동장")).toEqual(expect.arrayContaining([
      "종합운동장 (서울 2, 9호선)",
      "종합운동장 (부산 2호선)",
    ]));
    expect(labels("중앙")).toEqual(expect.arrayContaining([
      "중앙 (경기 4호선, 수인분당선)",
      "중앙 (부산 1호선)",
    ]));
  });

  it("같은 도시 안에서도 떨어진 동명 역은 구만 붙여 구분한다", () => {
    expect(labels("좌천")).toEqual([
      "좌천 (부산 동구 1호선)",
      "좌천 (부산 기장군 동해선)",
    ]);
  });

  it("빈 검색어는 결과를 돌려주지 않는다", () => {
    expect(searchStations("   ")).toEqual([]);
  });
});

describe("검색한 기준역 선택", () => {
  it("선택한 역의 정확한 좌표로 반경 필터가 계산된다", () => {
    const busanGyodae = stationById("kr-busan-교대")!;
    expect(busanGyodae.lat).toBeCloseTo(35.1956, 3);
    expect(busanGyodae.lng).toBeCloseTo(129.08, 3);

    const persona = PERSONAS[0]!;
    const conditions = { ...persona.conditions, anchors: [busanGyodae.id], radiusKm: 5 };
    const passed = listings.filter((listing) => passesHardFilters(listing, conditions, ALL_STATIONS).pass);
    expect(passed).toHaveLength(0);

    const seoulConditions = { ...persona.conditions, anchors: ["st-sindorim"], radiusKm: 2 };
    const seoulPassed = listings.filter((listing) => passesHardFilters(listing, seoulConditions, ALL_STATIONS).pass);
    expect(seoulPassed.length).toBeGreaterThan(0);
  });
});
