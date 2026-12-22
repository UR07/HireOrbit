import { useEffect, useMemo, useState } from "react";
import { SAMPLE_CANDIDATES } from "@/data/sample-candidates";
import { compareMeaning, jobLines, personLines } from "@/lib/matching/meaning";
import { toScorable } from "@/lib/matching/rank";
import type { Candidate } from "@/lib/matching/types";
import type { Reply } from "./worker";

/** A mixed group that never changes, so everyone's score is measured the same way. */
const usual = SAMPLE_CANDIDATES.map(toScorable);

/** What has been read stays in this tab's memory. It is not saved or sent anywhere. */
const vectors = new Map<string, Float32Array>();
const asked = new Set<string>();
const listeners = new Set<() => void>();
let worker: Worker | undefined;
let failed = false;

function stop() {
  failed = true;
  worker?.terminate();
  worker = undefined;
  asked.clear();
  listeners.forEach((listener) => listener());
}

function ask(lines: string[]) {
  const fresh = lines.filter((line) => !vectors.has(line) && !asked.has(line));
  if (failed || !fresh.length) return;
  try {
    worker ??= new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  } catch {
    return stop();
  }
  worker.onerror = stop;
  worker.onmessage = ({ data }: MessageEvent<Reply>) => {
    if ("failed" in data) return stop();
    vectors.set(data.line, data.vector);
    asked.delete(data.line);
    // Telling the page about every line would redraw it hundreds of times.
    if (asked.size % 25 === 0) listeners.forEach((listener) => listener());
  };
  fresh.forEach((line) => asked.add(line));
  worker.postMessage(fresh);
}

export type MeaningState = {
  status: "off" | "reading" | "ready" | "failed";
  /** From 0 to 1. It stays at 0 while the model downloads. */
  progress: number;
  read?: ReturnType<typeof compareMeaning>;
};

/** Reads the job and these people with the AI model, in this browser. */
export function useMeaning(description: string, people: Candidate[], on: boolean): MeaningState {
  const [, redraw] = useState(0);
  const lines = useMemo(() => [...new Set([...jobLines(description), ...[...usual, ...people].flatMap(personLines)])], [description, people]);

  useEffect(() => {
    if (!on) return;
    const listener = () => redraw((count) => count + 1);
    listeners.add(listener);
    ask(lines);
    return () => { listeners.delete(listener); };
  }, [lines, on]);

  const done = on ? lines.filter((line) => vectors.has(line)).length : 0;
  const ready = on && done === lines.length;
  // Nobody is scored by meaning until everybody can be, so the list never mixes two ways of scoring.
  const read = useMemo(() => (ready ? compareMeaning(description, usual, vectors) : undefined), [ready, description]);
  if (!on) return { status: "off", progress: 0 };
  if (ready) return { status: "ready", progress: 1, read };
  return { status: failed ? "failed" : "reading", progress: done / lines.length };
}
