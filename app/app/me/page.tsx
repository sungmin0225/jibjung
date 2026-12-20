"use client";

import { useState } from "react";
import Link from "next/link";
import { StationMultiSelect } from "@/components/explore/StationMultiSelect";
import { ValidatedNumberField } from "@/components/common/ValidatedNumberField";
import { ASSET_BANDS, CAR_BANDS, HOUSEHOLD_LABELS, INCOME_BANDS, MARRIAGE_LABELS, SPECIAL_FLAGS } from "@/lib/data/bands";
import { useDerived, conditionsSummary } from "@/lib/hooks/useDerived";
import { useAppStore, useHydrated } from "@/lib/store/useAppStore";
import { PERSONAS } from "@/lib/demo/personas";
import { fmtMoney } from "@/lib/format";
import {
  BIRTH_YEAR_MIN,
  MARRIAGE_YEAR_MIN,
  MONEY_LIMITS,
  maxBirthYear,
  maxMarriageYear,
  validateBirthYear,
  validateMarriageYear,
  validateMoney,
} from "@/lib/validation";
import type { Profile, Sido } from "@/lib/types";

const SIDOS: Sido[] = ["서울", "경기", "인천", "부산", "대전", "대구", "광주", "기타"];

export default function MePage() {
  const hydrated = useHydrated();
  const { derived } = useDerived();
  const conditions = useAppStore((s) => s.conditions);
  const profile = useAppStore((s) => s.profile);
  const personaId = useAppStore((s) => s.personaId);
  const setConditions = useAppStore((s) => s.setConditions);
  const setProfile = useAppStore((s) => s.setProfile);
  const applyPersona = useAppStore((s) => s.applyPersona);
  const resetAll = useAppStore((s) => s.resetAll);
  const savedListings = useAppStore((s) => s.savedListings);
  const board = useAppStore((s) => s.board);
  const analyses = useAppStore((s) => s.analyses);
  const vault = useAppStore((s) => s.vault);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!hydrated || !derived) return <div className="p-6 text-sm text-slate-500">내 정보 불러오는 중입니다.</div>;

  const updateProfile = (patch: Partial<Profile>) => setProfile(patch);
  const unknownFields: string[] = [];
  if (!profile.birthYear) unknownFields.push("출생연도");
  if (!profile.householdType) unknownFields.push("가구 유형");
  if (!profile.incomeBand.self && !profile.incomeBand.combined) unknownFields.push("소득 구간");
  if (!profile.assetBand) unknownFields.push("총자산");
  if (profile.isHomeless === null) unknownFields.push("무주택 여부");

  const exportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      conditions,
      profile,
      savedListings,
      board,
      analyses,
      vault,
      note: "집중 데모에서 내 브라우저에 저장된 데이터입니다. 서류 파일은 저장하지 않습니다.",
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "jibjung-my-data.json";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="px-4 py-4 lg:px-0">
      <h1 className="text-lg font-extrabold text-navy-900">내 정보</h1>
      <p className="mt-1 text-[12px] text-slate-500">
        입력 정보는 이 브라우저(localStorage)에만 저장됩니다. 서버로 보내지 않고, AI에는 구간 값만 씁니다.
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="card p-3">
          <p className="text-[11px] text-slate-500">찜한 매물</p>
          <p className="text-lg font-extrabold text-navy-800">{savedListings.length}</p>
        </div>
        <div className="card p-3">
          <p className="text-[11px] text-slate-500">보드 공고</p>
          <p className="text-lg font-extrabold text-navy-800">{Object.keys(board).length}</p>
        </div>
        <div className="card p-3">
          <p className="text-[11px] text-slate-500">저장한 분석</p>
          <p className="text-lg font-extrabold text-navy-800">{analyses.length}</p>
        </div>
        <div className="card p-3">
          <p className="text-[11px] text-slate-500">보관 서류</p>
          <p className="text-lg font-extrabold text-navy-800">{Object.values(vault).filter((v) => v.has).length}</p>
        </div>
      </div>

      <section className="mt-3 card card-pad">
        <div className="flex items-center justify-between gap-2">
          <h2 className="section-title">주거 조건</h2>
          <span className="badge badge-neutral">{PERSONAS.find((p) => p.id === personaId)?.label ?? "직접 입력"}</span>
        </div>
        <p className="mt-1 text-[12px] text-slate-600">{conditionsSummary(conditions, derived.data.stations)}</p>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="field-label">거래 유형</span>
            <select
              className="input"
              value={conditions.dealType}
              onChange={(e) => setConditions({ dealType: e.target.value as typeof conditions.dealType })}
            >
              <option value="jeonse">전세</option>
              <option value="monthly">월세</option>
              <option value="sale">매매</option>
            </select>
          </label>
          {conditions.dealType === "sale" ? (
            <ValidatedNumberField
              key="salePrice"
              label="매매가 상한 (만 원)"
              value={conditions.salePriceMax}
              min={1}
              max={MONEY_LIMITS.salePrice}
              step={1000}
              placeholder="예: 50000"
              validate={(value) => validateMoney("salePrice", value)}
              formatHint={(value) => fmtMoney(value)}
              onCommit={(value) => {
                if (value !== null) setConditions({ salePriceMax: value });
              }}
            />
          ) : (
            <ValidatedNumberField
              key="deposit"
              label="보증금 상한 (만 원)"
              value={conditions.depositMax}
              min={1}
              max={MONEY_LIMITS.deposit}
              step={500}
              placeholder="예: 15000"
              validate={(value) => validateMoney("deposit", value)}
              formatHint={(value) => fmtMoney(value)}
              onCommit={(value) => {
                if (value !== null) setConditions({ depositMax: value });
              }}
            />
          )}
          <ValidatedNumberField
            key={`rent-${conditions.dealType === "monthly" ? "required" : "optional"}`}
            label="월세 상한 (만 원)"
            value={conditions.monthlyRentMax}
            min={1}
            max={MONEY_LIMITS.monthlyRent}
            step={5}
            placeholder="예: 70"
            validate={(value) => validateMoney("monthlyRent", value, { required: conditions.dealType === "monthly" })}
            onCommit={(value) => setConditions({ monthlyRentMax: value ?? 0 })}
          />
          <label className="block">
            <span className="field-label">입주 희망 시기</span>
            <input
              type="date"
              className="input"
              value={conditions.moveInBy ?? ""}
              onChange={(e) => setConditions({ moveInBy: e.target.value || null })}
            />
          </label>
        </div>

        <div className="mt-3">
          <span className="field-label">기준역 (최대 3곳)</span>
          <StationMultiSelect
            anchors={conditions.anchors}
            onChange={(anchors) => setConditions({ anchors })}
            searchTestId="me-station-search"
            searchPlaceholder="역 이름 검색해서 추가 (예: 교대)"
          />
        </div>

        <div className="mt-3">
          <label className="field-label" htmlFor="me-radius">
            반경 {conditions.radiusKm}km
          </label>
          <input
            id="me-radius"
            type="range"
            min={0.5}
            max={5}
            step={0.5}
            value={conditions.radiusKm}
            onChange={(e) => setConditions({ radiusKm: Number(e.target.value) })}
            className="w-full accent-amber-500"
          />
        </div>
      </section>

      <section className="mt-3 card card-pad">
        <div className="flex items-center justify-between gap-2">
          <h2 className="section-title">자격 프로필</h2>
          {unknownFields.length > 0 ? <span className="badge badge-warn">모름 {unknownFields.length}개</span> : <span className="badge badge-ok">모두 입력됨</span>}
        </div>
        {unknownFields.length > 0 ? (
          <p className="mt-1 text-[12px] text-warn">
            {unknownFields.join(", ")}을(를) 채우면 판정이 정확해집니다. 모르면 확인 필요로 남습니다.
          </p>
        ) : null}

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <ValidatedNumberField
            key="birthYear"
            label="출생연도"
            value={profile.birthYear}
            min={BIRTH_YEAR_MIN}
            max={maxBirthYear()}
            placeholder="예: 1995"
            validate={(value) => validateBirthYear(value)}
            onCommit={(value) => updateProfile({ birthYear: value })}
          />
          <label className="block">
            <span className="field-label">가구 유형</span>
            <select
              className="input"
              value={profile.householdType ?? ""}
              onChange={(e) => updateProfile({ householdType: (e.target.value || null) as Profile["householdType"] })}
            >
              <option value="">모름</option>
              {Object.entries(HOUSEHOLD_LABELS).map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="field-label">혼인 상태</span>
            <select
              className="input"
              value={profile.marriageStatus ?? ""}
              onChange={(e) => updateProfile({ marriageStatus: (e.target.value || null) as Profile["marriageStatus"] })}
            >
              <option value="">모름</option>
              {Object.entries(MARRIAGE_LABELS).map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <ValidatedNumberField
            key="marriageYear"
            label="혼인 연도"
            value={profile.marriageYear}
            min={MARRIAGE_YEAR_MIN}
            max={maxMarriageYear()}
            placeholder="예: 2027"
            validate={(value) => validateMarriageYear(value)}
            onCommit={(value) => updateProfile({ marriageYear: value })}
          />
          <label className="block">
            <span className="field-label">본인 연소득 구간</span>
            <select
              className="input"
              value={profile.incomeBand.self ?? ""}
              onChange={(e) => updateProfile({ incomeBand: { ...profile.incomeBand, self: e.target.value || null } })}
            >
              <option value="">모름</option>
              {INCOME_BANDS.map((b) => (
                <option key={b.code} value={b.code}>
                  {b.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="field-label">부부합산 연소득 구간</span>
            <select
              className="input"
              value={profile.incomeBand.combined ?? ""}
              onChange={(e) => updateProfile({ incomeBand: { ...profile.incomeBand, combined: e.target.value || null } })}
            >
              <option value="">모름 또는 1인 가구</option>
              {INCOME_BANDS.map((b) => (
                <option key={b.code} value={b.code}>
                  {b.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="field-label">총자산 구간</span>
            <select
              className="input"
              value={profile.assetBand ?? ""}
              onChange={(e) => updateProfile({ assetBand: e.target.value || null })}
            >
              <option value="">모름</option>
              {ASSET_BANDS.map((b) => (
                <option key={b.code} value={b.code}>
                  {b.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="field-label">차량 가액</span>
            <select
              className="input"
              value={profile.carValueBand ?? ""}
              onChange={(e) => updateProfile({ carValueBand: e.target.value || null })}
            >
              <option value="">모름</option>
              {CAR_BANDS.map((b) => (
                <option key={b.code} value={b.code}>
                  {b.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="field-label">무주택 여부</span>
            <select
              className="input"
              value={profile.isHomeless === null ? "" : profile.isHomeless ? "yes" : "no"}
              onChange={(e) => updateProfile({ isHomeless: e.target.value === "" ? null : e.target.value === "yes" })}
            >
              <option value="">모름</option>
              <option value="yes">무주택</option>
              <option value="no">주택 보유</option>
            </select>
          </label>
          <label className="block">
            <span className="field-label">거주 지역</span>
            <select
              className="input"
              value={profile.residenceRegion ?? ""}
              onChange={(e) => updateProfile({ residenceRegion: (e.target.value || null) as Sido | null })}
            >
              <option value="">모름</option>
              {SIDOS.map((sido) => (
                <option key={sido} value={sido}>
                  {sido}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="field-label">근무 지역</span>
            <select
              className="input"
              value={profile.workRegion ?? ""}
              onChange={(e) => updateProfile({ workRegion: (e.target.value || null) as Sido | null })}
            >
              <option value="">모름</option>
              {SIDOS.map((sido) => (
                <option key={sido} value={sido}>
                  {sido}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="field-label">청약통장</span>
            <select
              className="input"
              value={profile.subscriptionAccount}
              onChange={(e) => updateProfile({ subscriptionAccount: e.target.value as Profile["subscriptionAccount"] })}
            >
              <option value="unknown">모름</option>
              <option value="yes">가입</option>
              <option value="no">미가입</option>
            </select>
          </label>
        </div>

        <fieldset className="mt-3">
          <legend className="field-label">해당 항목</legend>
          <div className="flex flex-wrap gap-1.5">
            {SPECIAL_FLAGS.map((flag) => {
              const active = profile.specialFlags.includes(flag.code);
              return (
                <button
                  key={flag.code}
                  type="button"
                  aria-pressed={active}
                  className={`btn btn-sm ${active ? "btn-selected" : "btn-secondary"}`}
                  onClick={() =>
                    updateProfile({
                      specialFlags: active
                        ? profile.specialFlags.filter((f) => f !== flag.code)
                        : [...profile.specialFlags, flag.code],
                    })
                  }
                >
                  {flag.label}
                </button>
              );
            })}
          </div>
        </fieldset>
      </section>

      <section className="mt-3 grid gap-2 sm:grid-cols-3">
        <Link href="/app/me/docs" className="card card-pad block">
          <p className="text-[13px] font-bold text-navy-800">서류 보관함</p>
          <p className="mt-1 text-[11px] text-slate-500">보유 서류를 표시하면 체크리스트가 자동으로 채워집니다. 파일은 저장하지 않습니다.</p>
        </Link>
        <Link href="/app/notifications" className="card card-pad block">
          <p className="text-[13px] font-bold text-navy-800">알림 센터</p>
          <p className="mt-1 text-[11px] text-slate-500">신규 매물, 마감 임박 공고, 서류 만료를 한곳에서.</p>
        </Link>
        <Link href="/about" className="card card-pad block">
          <p className="text-[13px] font-bold text-navy-800">데이터 출처와 면책</p>
          <p className="mt-1 text-[11px] text-slate-500">어떤 데이터를 언제 기준으로 쓰는지 봅니다.</p>
        </Link>
      </section>

      <section className="mt-3 card card-pad">
        <h2 className="section-title">샘플 페르소나</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {PERSONAS.map((persona) => (
            <button key={persona.id} type="button" className="btn btn-secondary btn-sm" onClick={() => applyPersona(persona)}>
              {persona.label}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-3 card card-pad">
        <h2 className="section-title">데이터 관리</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportData}>
            내 데이터 내보내기 (JSON)
          </button>
          {confirmReset ? (
            <>
              <button
                type="button"
                className="btn btn-sm bg-danger text-white"
                onClick={() => {
                  resetAll();
                  setConfirmReset(false);
                }}
              >
                정말 삭제
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setConfirmReset(false)}>
                취소
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-secondary btn-sm text-danger" onClick={() => setConfirmReset(true)}>
              저장된 데이터 모두 삭제
            </button>
          )}
        </div>
        <p className="mt-2 text-[11px] text-slate-500">
          찜, 보드, 체크리스트, 분석 기록, 입력 조건이 이 브라우저에서 모두 사라집니다.
        </p>
      </section>
    </div>
  );
}
