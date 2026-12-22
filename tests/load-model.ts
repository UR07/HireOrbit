import { readFile } from "node:fs/promises";
import { loadModel, type ReadLine } from "@/lib/ai/gte-small";

/** Loads the same model files the website serves. Only for tests and for npm run evaluate. */
export async function loadFromDisk(): Promise<ReadLine> {
  const file = (name: string) => readFile(new URL(`../public/ai/gte-small/${name}`, import.meta.url));
  const [model, tokenizer, tokenizerConfig] = await Promise.all([file("model.onnx"), file("tokenizer.json"), file("tokenizer_config.json")]);
  return loadModel({ model, tokenizer: JSON.parse(tokenizer.toString()), tokenizerConfig: JSON.parse(tokenizerConfig.toString()) });
}
