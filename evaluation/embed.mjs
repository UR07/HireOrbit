// Turns every line in texts.json into numbers with gte-small, the free model built into Supabase Edge Functions.
// The model runs on this computer. Only needed after cases.ts changes: see README.md.
import { readFileSync, writeFileSync } from "node:fs";
import { pipeline } from "@huggingface/transformers";

const texts = JSON.parse(readFileSync(new URL("./texts.json", import.meta.url), "utf8"));
const model = await pipeline("feature-extraction", "Supabase/gte-small", { dtype: "q8" });

const vectors = {};
for (const text of texts) {
  const { data } = await model(text, { pooling: "mean", normalize: true });
  // One byte per number keeps the file small. The largest value in a vector becomes 127.
  const scale = 127 / Math.max(...data.map(Math.abs));
  vectors[text] = Buffer.from(Int8Array.from(data, (value) => Math.round(value * scale)).buffer).toString("base64");
}
writeFileSync(new URL("./vectors.json", import.meta.url), `${JSON.stringify(vectors, null, 1)}\n`);
console.log(`Saved ${texts.length} lines.`);
