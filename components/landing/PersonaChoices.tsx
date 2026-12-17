"use client";

import { useRouter } from "next/navigation";
import { PERSONAS } from "@/lib/demo/personas";
import { useAppStore } from "@/lib/store/useAppStore";

export function PersonaChoices({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const applyPersona = useAppStore((s) => s.applyPersona);

  const start = (personaId: string) => {
    const persona = PERSONAS.find((p) => p.id === personaId);
    if (!persona) return;
    applyPersona(persona);
    router.push(`/app?demo=${persona.id}`);
  };

  return (
    <div className={compact ? "flex flex-wrap gap-2" : "grid gap-2 sm:grid-cols-3"}>
      {PERSONAS.map((persona) => (
        <button
          key={persona.id}
          type="button"
          onClick={() => start(persona.id)}
          className={
            compact
              ? "btn btn-secondary btn-sm"
              : "card flex flex-col items-start gap-1 px-4 py-3 text-left transition hover:border-navy-400 hover:shadow-sm"
          }
        >
          <span className={compact ? "" : "text-sm font-bold text-navy-800"}>{persona.label}</span>
          {compact ? null : <span className="text-[12px] leading-relaxed text-slate-500">{persona.summary}</span>}
        </button>
      ))}
    </div>
  );
}
