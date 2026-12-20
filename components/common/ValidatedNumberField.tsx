"use client";

import { useEffect, useState } from "react";
import { parseNumberInput } from "@/lib/validation";

/**
 * 숫자 입력 필드.
 * 유효한 값만 onCommit으로 저장하고, 비정상 값(음수·과대·범위 밖)은 인라인 오류를 보여 주며 저장하지 않는다.
 */
export function ValidatedNumberField({
  label,
  value,
  onCommit,
  validate,
  formatHint,
  placeholder,
  step,
  min,
  max,
  requiredHint,
}: {
  label: string;
  value: number | null;
  onCommit: (value: number | null) => void;
  validate: (value: number | null) => string | null;
  formatHint?: (value: number) => string;
  placeholder?: string;
  step?: number;
  min?: number;
  max?: number;
  requiredHint?: string;
}) {
  const toDraft = (next: number | null) => (next === null || next === 0 ? "" : String(next));
  const [draft, setDraft] = useState(() => toDraft(value));
  const [touched, setTouched] = useState(() => value !== null && value !== 0 && validate(value) !== null);

  useEffect(() => {
    setDraft((current) => {
      const parsed = parseNumberInput(current);
      const normalized = parsed === null ? null : parsed;
      const currentTarget = value === 0 ? null : value;
      if (normalized === currentTarget) return current;
      return toDraft(value);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const parsed = parseNumberInput(draft);
  const error = validate(parsed);
  const showError = touched && error !== null;
  const hint = parsed !== null && error === null && parsed > 0 && formatHint ? formatHint(parsed) : null;

  const onChange = (raw: string) => {
    setDraft(raw);
    setTouched(true);
    const next = parseNumberInput(raw);
    if (validate(next) === null) onCommit(next);
  };

  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <input
        type="number"
        className={`input ${showError ? "border-danger" : ""}`}
        value={draft}
        placeholder={placeholder}
        step={step}
        min={min}
        max={max}
        inputMode="numeric"
        aria-invalid={showError ? true : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {showError ? (
        <span role="alert" className="mt-1 block text-[11px] text-danger">
          {error}
        </span>
      ) : hint ? (
        <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>
      ) : requiredHint ? (
        <span className="mt-1 block text-[11px] text-slate-400">{requiredHint}</span>
      ) : null}
    </label>
  );
}
