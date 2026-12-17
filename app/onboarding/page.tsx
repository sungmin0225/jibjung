"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ASSET_BANDS, CAR_BANDS, HOUSEHOLD_LABELS, INCOME_BANDS, SPECIAL_FLAGS } from "@/lib/data/bands";
import { useAppData } from "@/lib/hooks/useAppData";
import { PERSONAS } from "@/lib/demo/personas";
import { useAppStore } from "@/lib/store/useAppStore";
import { passesHardFilters } from "@/lib/rules/filter";
import { matchProgram, sortMatches } from "@/lib/rules/eligibility";
import { todayISO } from "@/lib/demo/clock";
import { fmtMoney } from "@/lib/format";
import type { BuildingType, Conditions, DealType, Profile, Sido } from "@/lib/types";

const SIDOS: Sido[] = ["서울", "경기", "인천", "부산", "대전", "대구", "광주", "기타"];

export default function OnboardingPage() {
  const router = useRouter();
  const { data } = useAppData();
  const storedConditions = useAppStore((s) => s.conditions);
  const storedProfile = useAppStore((s) => s.profile);
  const setConditions = useAppStore((s) => s.setConditions);
  const setProfile = useAppStore((s) => s.setProfile);
  const applyPersona = useAppStore((s) => s.applyPersona);

  const [step, setStep] = useState(1);
  const [conditions, setLocalConditions] = useState<Conditions>(storedConditions);
  const [profile, setLocalProfile] = useState<Profile>(storedProfile);

  const preview = useMemo(() => {
    if (!data) return null;
    const today = todayISO();
    const listings = data.listings.filter((l) => passesHardFilters(l, conditions, data.stations).pass);
    const ctx = {
      targetDeposit: conditions.dealType === "sale" ? null : conditions.depositMax,
      targetMonthlyRent: conditions.dealType === "monthly" ? conditions.monthlyRentMax : null,
      targetPrice: conditions.dealType === "sale" ? conditions.salePriceMax : null,
      dealType: conditions.dealType,
      today,
    };
    const matches = sortMatches(data.programs.map((p) => matchProgram(p, profile, ctx)));
    const good = matches.filter((m) => m.verdict === "eligible" || m.verdict === "likely");
    return { listings: listings.length, programs: good.length, total: matches.filter((m) => m.verdict !== "ineligible").length };
  }, [data, conditions, profile]);

  const finish = () => {
    setConditions(conditions);
    setProfile(profile);
    router.push("/app");
  };

  const updateConditions = (patch: Partial<Conditions>) => setLocalConditions((c) => ({ ...c, ...patch }));
  const updateProfile = (patch: Partial<Profile>) => setLocalProfile((p) => ({ ...p, ...patch }));

  const stationList = data?.stations ?? [];

  return (
    <div className="min-h-dvh bg-surface">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
          <Link href="/" className="text-base font-extrabold text-navy-800">
            집중
          </Link>
          <span className="text-[12px] text-slate-500">내 조건으로 시작</span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-5">
        <div className="mb-4 flex items-center gap-2" aria-label={`진행 단계 ${step} / 3`}>
          {[1, 2, 3].map((n) => (
            <div key={n} className="flex flex-1 items-center gap-2">
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${
                  step >= n ? "bg-navy-700 text-white" : "bg-white text-slate-400 border border-line"
                }`}
              >
                {n}
              </div>
              {n < 3 ? <div className={`h-0.5 flex-1 ${step > n ? "bg-navy-700" : "bg-line"}`} /> : null}
            </div>
          ))}
        </div>

        {step === 1 ? (
          <section className="card card-pad">
            <h1 className="text-lg font-bold text-navy-900">어디서, 어떤 집을 찾나요?</h1>
            <p className="mt-1 text-[12px] text-slate-500">기준역은 최대 3개까지 고를 수 있습니다.</p>

            <div className="mt-4">
              <span className="field-label">기준역</span>
              <div className="flex flex-wrap gap-2">
                {stationList.map((station) => {
                  const active = conditions.anchors.includes(station.id);
                  return (
                    <button
                      key={station.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        updateConditions({
                          anchors: active
                            ? conditions.anchors.filter((id) => id !== station.id)
                            : [...conditions.anchors, station.id].slice(0, 3),
                        })
                      }
                      className={`btn btn-sm ${active ? "btn-primary" : "btn-secondary"}`}
                    >
                      {station.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4">
              <label className="field-label" htmlFor="radius">
                반경 {conditions.radiusKm}km
              </label>
              <input
                id="radius"
                type="range"
                min={0.5}
                max={5}
                step={0.5}
                value={conditions.radiusKm}
                onChange={(e) => updateConditions({ radiusKm: Number(e.target.value) })}
                className="w-full accent-[#1a3766]"
              />
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>0.5km</span>
                <span>5km</span>
              </div>
            </div>

            <div className="mt-4">
              <span className="field-label">거래 유형</span>
              <div className="flex gap-2">
                {(["jeonse", "monthly", "sale"] as DealType[]).map((deal) => (
                  <button
                    key={deal}
                    type="button"
                    aria-pressed={conditions.dealType === deal}
                    onClick={() => updateConditions({ dealType: deal })}
                    className={`btn btn-sm ${conditions.dealType === deal ? "btn-primary" : "btn-secondary"}`}
                  >
                    {{ jeonse: "전세", monthly: "월세", sale: "매매" }[deal]}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {conditions.dealType !== "sale" ? (
                <label className="block">
                  <span className="field-label">보증금 상한 (만 원)</span>
                  <input
                    type="number"
                    className="input"
                    value={conditions.depositMax}
                    min={0}
                    step={500}
                    onChange={(e) => updateConditions({ depositMax: Number(e.target.value) })}
                  />
                  <span className="mt-1 block text-[11px] text-slate-400">{fmtMoney(conditions.depositMax)}</span>
                </label>
              ) : (
                <label className="block">
                  <span className="field-label">매매가 상한 (만 원)</span>
                  <input
                    type="number"
                    className="input"
                    value={conditions.salePriceMax}
                    min={0}
                    step={1000}
                    onChange={(e) => updateConditions({ salePriceMax: Number(e.target.value) })}
                  />
                  <span className="mt-1 block text-[11px] text-slate-400">{fmtMoney(conditions.salePriceMax)}</span>
                </label>
              )}

              {conditions.dealType === "monthly" ? (
                <label className="block">
                  <span className="field-label">월세 상한 (만 원)</span>
                  <input
                    type="number"
                    className="input"
                    value={conditions.monthlyRentMax}
                    min={0}
                    step={5}
                    onChange={(e) => updateConditions({ monthlyRentMax: Number(e.target.value) })}
                  />
                </label>
              ) : (
                <div>
                  <span className="field-label">방 수</span>
                  <div className="flex gap-2">
                    {[
                      { code: "any", label: "무관" },
                      { code: "1", label: "1개" },
                      { code: "2", label: "2개" },
                      { code: "3plus", label: "3개 이상" },
                    ].map((item) => (
                      <button
                        key={item.code}
                        type="button"
                        aria-pressed={conditions.rooms === item.code}
                        onClick={() => updateConditions({ rooms: item.code as Conditions["rooms"] })}
                        className={`btn btn-sm ${conditions.rooms === item.code ? "btn-primary" : "btn-secondary"}`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4">
              <span className="field-label">건물 유형 (선택하지 않으면 전체)</span>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { code: "officetel", label: "오피스텔" },
                    { code: "villa", label: "연립다세대" },
                    { code: "apt", label: "아파트" },
                    { code: "house", label: "단독다가구" },
                  ] as Array<{ code: BuildingType; label: string }>
                ).map((item) => {
                  const active = conditions.buildingTypes.includes(item.code);
                  return (
                    <button
                      key={item.code}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        updateConditions({
                          buildingTypes: active
                            ? conditions.buildingTypes.filter((t) => t !== item.code)
                            : [...conditions.buildingTypes, item.code],
                        })
                      }
                      className={`btn btn-sm ${active ? "btn-primary" : "btn-secondary"}`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4">
              <label className="field-label" htmlFor="moveInBy">
                입주 희망 시기
              </label>
              <input
                id="moveInBy"
                type="date"
                className="input"
                value={conditions.moveInBy ?? ""}
                onChange={(e) => updateConditions({ moveInBy: e.target.value || null })}
              />
            </div>
          </section>
        ) : null}

        {step === 2 ? (
          <section className="card card-pad">
            <h1 className="text-lg font-bold text-navy-900">나는 누구인가요?</h1>
            <p className="mt-1 text-[12px] text-slate-500">
              모르는 항목은 비워 두셔도 됩니다. 비운 항목은 판정에서 확인 필요로 표시됩니다.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="field-label">출생연도</span>
                <input
                  type="number"
                  className="input"
                  placeholder="예: 1999"
                  min={1930}
                  max={2026}
                  value={profile.birthYear ?? ""}
                  onChange={(e) => updateProfile({ birthYear: e.target.value ? Number(e.target.value) : null })}
                />
              </label>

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
                  <option value="single">미혼</option>
                  <option value="pre">결혼 예정</option>
                  <option value="married">기혼</option>
                </select>
              </label>

              <label className="block">
                <span className="field-label">혼인 연도(예정 포함)</span>
                <input
                  type="number"
                  className="input"
                  placeholder="예: 2027"
                  min={1950}
                  max={2035}
                  value={profile.marriageYear ?? ""}
                  onChange={(e) => updateProfile({ marriageYear: e.target.value ? Number(e.target.value) : null })}
                />
              </label>

              <label className="block">
                <span className="field-label">본인 연소득 구간</span>
                <select
                  className="input"
                  value={profile.incomeBand.self ?? ""}
                  onChange={(e) =>
                    updateProfile({ incomeBand: { ...profile.incomeBand, self: e.target.value || null } })
                  }
                >
                  <option value="">모름</option>
                  {INCOME_BANDS.map((band) => (
                    <option key={band.code} value={band.code}>
                      {band.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="field-label">부부합산 연소득 구간</span>
                <select
                  className="input"
                  value={profile.incomeBand.combined ?? ""}
                  onChange={(e) =>
                    updateProfile({ incomeBand: { ...profile.incomeBand, combined: e.target.value || null } })
                  }
                >
                  <option value="">모름 또는 1인 가구</option>
                  {INCOME_BANDS.map((band) => (
                    <option key={band.code} value={band.code}>
                      {band.label}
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
                  {ASSET_BANDS.map((band) => (
                    <option key={band.code} value={band.code}>
                      {band.label}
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
                  {CAR_BANDS.map((band) => (
                    <option key={band.code} value={band.code}>
                      {band.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="field-label">무주택 여부</span>
                <select
                  className="input"
                  value={profile.isHomeless === null ? "" : profile.isHomeless ? "yes" : "no"}
                  onChange={(e) =>
                    updateProfile({ isHomeless: e.target.value === "" ? null : e.target.value === "yes" })
                  }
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

            <fieldset className="mt-4">
              <legend className="field-label">해당하는 항목 (선택)</legend>
              <div className="flex flex-wrap gap-2">
                {SPECIAL_FLAGS.map((flag) => {
                  const active = profile.specialFlags.includes(flag.code);
                  return (
                    <button
                      key={flag.code}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        updateProfile({
                          specialFlags: active
                            ? profile.specialFlags.filter((f) => f !== flag.code)
                            : [...profile.specialFlags, flag.code],
                        })
                      }
                      className={`btn btn-sm ${active ? "btn-primary" : "btn-secondary"}`}
                    >
                      {flag.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </section>
        ) : null}

        {step === 3 ? (
          <section className="card card-pad">
            <h1 className="text-lg font-bold text-navy-900">이렇게 찾아볼게요</h1>
            <p className="mt-1 text-[12px] text-slate-500">입력한 정보는 이 브라우저에만 저장됩니다.</p>

            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              <div className="rounded-xl bg-navy-50 p-3">
                <p className="text-[11px] text-slate-500">내 조건 매물</p>
                <p className="text-xl font-extrabold text-navy-800">{preview ? `${preview.listings}건` : "..."}</p>
              </div>
              <div className="rounded-xl bg-ok-soft p-3">
                <p className="text-[11px] text-slate-500">자격 충족 또는 가능성 높음</p>
                <p className="text-xl font-extrabold text-ok">{preview ? `${preview.programs}건` : "..."}</p>
              </div>
              <div className="rounded-xl bg-[#f4f6fa] p-3">
                <p className="text-[11px] text-slate-500">검토할 지원사업</p>
                <p className="text-xl font-extrabold text-slate-700">{preview ? `${preview.total}건` : "..."}</p>
              </div>
            </div>

            <dl className="mt-4 space-y-2 text-[13px]">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">기준</dt>
                <dd className="text-right font-semibold text-navy-800">
                  {conditions.anchors
                    .map((id) => stationList.find((s) => s.id === id)?.name ?? id)
                    .join(", ")}{" "}
                  반경 {conditions.radiusKm}km
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">예산</dt>
                <dd className="text-right font-semibold text-navy-800">
                  {conditions.dealType === "sale"
                    ? fmtMoney(conditions.salePriceMax)
                    : conditions.dealType === "monthly"
                      ? `보증금 ${fmtMoney(conditions.depositMax)}, 월세 ${conditions.monthlyRentMax}만 원`
                      : fmtMoney(conditions.depositMax)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">입주 희망</dt>
                <dd className="text-right font-semibold text-navy-800">{conditions.moveInBy ?? "무관"}</dd>
              </div>
            </dl>

            <div className="mt-4 rounded-xl border border-line p-3">
              <p className="text-[12px] font-semibold text-slate-600">샘플로 먼저 볼까요?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {PERSONAS.map((persona) => (
                  <button
                    key={persona.id}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      applyPersona(persona);
                      router.push("/app");
                    }}
                  >
                    {persona.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => (step === 1 ? router.push("/") : setStep(step - 1))}
          >
            이전
          </button>
          {step < 3 ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={conditions.anchors.length === 0}
              onClick={() => setStep(step + 1)}
            >
              다음
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={finish}>
              내 조건으로 시작
            </button>
          )}
        </div>

        <p className="mt-4 text-center text-[11px] text-slate-400">입력 정보는 이 브라우저에만 저장됩니다.</p>
      </main>
    </div>
  );
}
