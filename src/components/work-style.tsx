"use client";

import { useId, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { describePlace, FIRST_PLACE, placeAt, WORD_COUNT, WORDS, type Place, type WorkStyle } from "@/lib/work-style";

const STEP = 0.06;
const KEYS: Record<string, [number, number]> = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] };

/** A place to stand between calm and rush, and between people and quiet. Drag it, tap it, or use the arrow keys. */
function PlaceField({ place, onChange }: { place: Place; onChange: (place: Place) => void }) {
  const id = useId();
  const dragging = useRef(false);

  function follow(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    onChange(placeAt((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height));
  }

  function onKeyDown(event: KeyboardEvent) {
    const move = KEYS[event.key];
    if (!move) return;
    event.preventDefault();
    onChange(placeAt(place.x + move[0], place.y + move[1]));
  }

  return (
    <div
      className="place-field"
      style={{ "--x": place.x, "--y": place.y } as CSSProperties}
      tabIndex={0}
      role="slider"
      aria-label="Where you feel like yourself"
      aria-describedby={id}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(place.x * 100)}
      aria-valuetext={describePlace(place)}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => { dragging.current = true; event.currentTarget.setPointerCapture(event.pointerId); follow(event); }}
      onPointerMove={(event) => { if (dragging.current) follow(event); }}
      onPointerUp={() => { dragging.current = false; }}
      onPointerCancel={() => { dragging.current = false; }}
    >
      {["Full of people", "Calm", "Rush", "Heads down"].map((word) => <span key={word} aria-hidden="true">{word}</span>)}
      <i aria-hidden="true" />
      <span id={id} hidden>Up is full of people, down is heads down. Left is calm, right is a rush. Use the arrow keys.</span>
    </div>
  );
}

/** How someone likes to work: what they said, and a place to change it. A fourth word replaces the oldest. */
export function WorkStyleEditor({ style, onChange }: { style: WorkStyle; onChange: (style: WorkStyle) => void }) {
  const { light: place, words } = style;
  const toggle = (word: string) => onChange({ light: place ?? FIRST_PLACE, words: words.includes(word) ? words.filter((other) => other !== word) : [...words, word].slice(-WORD_COUNT) });
  return (
    <div className="work-style">
      <p>{place ? <><strong>{describePlace(place)}</strong>{words.length > 0 && ` ${words.join(", ")}.`}</> : "You have not said yet. It is optional."}</p>
      <details>
        <summary>{place ? "Change it" : "Say how I like to work"}</summary>
        <PlaceField place={place ?? FIRST_PLACE} onChange={(next) => onChange({ light: next, words })} />
        <p className="hint">Three words people use for you{words.length < WORD_COUNT && `, ${WORD_COUNT - words.length} to go`}</p>
        <div className="chips" role="group" aria-label="Words people use for you">
          {WORDS.map((word) => <button key={word} type="button" aria-pressed={words.includes(word)} onClick={() => toggle(word)}>{word}</button>)}
        </div>
      </details>
    </div>
  );
}
