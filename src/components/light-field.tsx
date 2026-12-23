"use client";

import { useId, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { coloursOf, describeLight, placeLight, WORD_COUNT, WORDS, type Light as Place } from "@/lib/aura";

const CORNERS: [string, Place][] = [["calm crowd", { x: 0, y: 0 }], ["busy crowd", { x: 1, y: 0 }], ["calm alone", { x: 0, y: 1 }], ["busy alone", { x: 1, y: 1 }]];
const STEP = 0.06;
const KEYS: Record<string, [number, number]> = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] };

/** A place to stand between calm and rush, and between people and quiet. Drag it, tap it, or use the arrow keys. */
export function LightField({ light, onChange }: { light: Place; onChange: (light: Place) => void }) {
  const id = useId();
  const dragging = useRef(false);

  function follow(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    onChange(placeLight((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height));
  }

  function onKeyDown(event: KeyboardEvent) {
    const move = KEYS[event.key];
    if (!move) return;
    event.preventDefault();
    onChange(placeLight(light.x + move[0], light.y + move[1]));
  }

  return (
    <div
      className="light-field"
      style={{ "--x": light.x, "--y": light.y } as CSSProperties}
      tabIndex={0}
      role="slider"
      aria-label="Where you feel like yourself"
      aria-describedby={id}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(light.x * 100)}
      aria-valuetext={describeLight(light)}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => { dragging.current = true; event.currentTarget.setPointerCapture(event.pointerId); follow(event); }}
      onPointerMove={(event) => { if (dragging.current) follow(event); }}
      onPointerUp={() => { dragging.current = false; }}
      onPointerCancel={() => { dragging.current = false; }}
    >
      {CORNERS.map(([name, place]) => <i key={name} aria-hidden="true" className="wash" style={{ "--ring": coloursOf(place).ring, "--x": place.x, "--y": place.y } as CSSProperties} />)}
      <i aria-hidden="true" className="wash wash-mine" style={{ "--ring": coloursOf(light).ring } as CSSProperties} />
      <span>Full of people</span>
      <span>Calm</span>
      <span>Rush</span>
      <span>Heads down</span>
      <b aria-hidden="true" />
      <span id={id} hidden>Up is full of people, down is heads down. Left is calm, right is a rush. Use the arrow keys.</span>
    </div>
  );
}

/** Three words, no more. A fourth one replaces the oldest. */
export function WordPicker({ words, onChange }: { words: string[]; onChange: (words: string[]) => void }) {
  const toggle = (word: string) => onChange(words.includes(word) ? words.filter((other) => other !== word) : [...words, word].slice(-WORD_COUNT));
  return (
    <div className="words" role="group" aria-label="Words people use for you">
      {WORDS.map((word) => <button key={word} type="button" aria-pressed={words.includes(word)} onClick={() => toggle(word)}>{word}</button>)}
    </div>
  );
}
