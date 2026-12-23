"use client";

import { coloursOf, describeLight, FIRST_LIGHT, WORD_COUNT, type Aura } from "@/lib/aura";
import { Light } from "./light";
import { LightField, WordPicker } from "./light-field";

/** Shows a chosen light, and opens to change it or to choose one for the first time. */
export function AuraEditor({ aura, onChange }: { aura: Aura; onChange: (aura: Aura) => void }) {
  const { light, words } = aura;
  const { ring, core } = coloursOf(light);
  return (
    <div className="aura-editor">
      <div className="aura-now">
        <Light ring={ring} core={core} />
        <p>{light ? <><strong>{describeLight(light)}</strong>{words.length > 0 && ` ${words.join(", ")}.`}</> : "You have not chosen a light. It is optional."}</p>
      </div>
      <details>
        <summary>{light ? "Change my light" : "Choose my light"}</summary>
        <LightField light={light ?? FIRST_LIGHT} onChange={(next) => onChange({ light: next, words })} />
        <p className="hint">Three words people use for you{words.length < WORD_COUNT && `, ${WORD_COUNT - words.length} to go`}</p>
        <WordPicker words={words} onChange={(next) => onChange({ light: light ?? FIRST_LIGHT, words: next })} />
      </details>
    </div>
  );
}
