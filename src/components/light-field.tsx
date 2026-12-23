"use client";

import { useId, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { coloursOf, describeLight, placeLight, WORD_COUNT, WORDS, type Light as Place } from "@/lib/aura";

const CORNERS: [string, Place][] = [["calm crowd", { x: 0, y: 0 }], ["busy crowd", { x: 1, y: 0 }], ["calm alone", { x: 0, y: 1 }], ["busy alone", { x: 1, y: 1 }]];
/** Each word and about where its middle is. The long ones take two lines, so a whole one fits in the glass. */
const PLACES: [string, Place][] = [["Full of\npeople", { x: 0.5, y: 0.08 }], ["Calm", { x: 0.1, y: 0.5 }], ["Rush", { x: 0.9, y: 0.5 }], ["Heads\ndown", { x: 0.5, y: 0.92 }]];
const STEP = 0.06;
const KEYS: Record<string, [number, number]> = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] };

const Places = () => PLACES.map(([word]) => <span key={word}>{word}</span>);

/** 1 on a word and 0 away from all of them. The glass grows and zooms by it. */
function nearness({ x, y }: Place) {
  const distance = Math.min(...PLACES.map(([, place]) => Math.hypot(x - place.x, y - place.y)));
  const share = Math.max(0, Math.min(1, (0.24 - distance) / 0.16));
  return share * share * (3 - 2 * share);
}

/** How long the mouse has to stay still for a place to count as chosen. */
const PAUSE = 250;

/**
 * A place to stand between calm and rush, and between people and quiet. Drag it, tap it, or use the arrow keys.
 * With `followsMouse` the glass also moves without a click. The way to the next button leads over the edge, so when
 * the mouse leaves, the glass goes back to where it last paused.
 */
export function LightField({ light, onChange, followsMouse = false }: { light: Place; onChange: (light: Place) => void; followsMouse?: boolean }) {
  const id = useId();
  const dragging = useRef(false);
  const chosen = useRef(light);
  const pause = useRef<ReturnType<typeof setTimeout>>(undefined);

  function choose(place: Place) {
    clearTimeout(pause.current);
    chosen.current = place;
  }

  function follow(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const place = placeLight((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
    clearTimeout(pause.current);
    pause.current = setTimeout(() => { chosen.current = place; }, PAUSE);
    onChange(place);
  }

  function onPointerEnd() {
    dragging.current = false;
    choose(light);
  }

  function onPointerLeave() {
    if (!followsMouse || dragging.current) return;
    clearTimeout(pause.current);
    onChange(chosen.current);
  }

  function onKeyDown(event: KeyboardEvent) {
    const move = KEYS[event.key];
    if (!move) return;
    event.preventDefault();
    const place = placeLight(light.x + move[0], light.y + move[1]);
    choose(place);
    onChange(place);
  }

  return (
    <div
      className={followsMouse ? "light-field follows-mouse" : "light-field"}
      style={{ "--x": light.x, "--y": light.y, "--over": nearness(light) } as CSSProperties}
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
      onPointerMove={(event) => { if (dragging.current || (followsMouse && event.pointerType === "mouse")) follow(event); }}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onPointerLeave={onPointerLeave}
    >
      <div aria-hidden="true" className="washes">
        {CORNERS.map(([name, place]) => <i key={name} className="wash" style={{ "--ring": coloursOf(place).ring, "--x": place.x, "--y": place.y } as CSSProperties} />)}
        <i className="wash wash-mine" style={{ "--ring": coloursOf(light).ring } as CSSProperties} />
      </div>
      {/* The words leave a round gap under the glass, and the glass draws them again, slightly larger. */}
      <div aria-hidden="true" className="places places-around"><Places /></div>
      <div aria-hidden="true" className="glass-field"><div className="glass"><div className="places"><Places /></div></div></div>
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
