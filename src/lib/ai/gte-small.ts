import { Tokenizer } from "@huggingface/tokenizers";
import * as ort from "onnxruntime-web/wasm";

type Files = { model: Uint8Array; tokenizer: object; tokenizerConfig: object };

/** Turns a line of text into a vector of length 1. Similar meanings point the same way. */
export type ReadLine = (line: string) => Promise<Float32Array>;

export async function loadModel({ model, tokenizer, tokenizerConfig }: Files): Promise<ReadLine> {
  // More threads need special page headers, which would break sign in windows.
  ort.env.wasm.numThreads = 1;
  const session = await ort.InferenceSession.create(model, { executionProviders: ["wasm"] });
  const words = new Tokenizer(tokenizer, tokenizerConfig);

  return async (line) => {
    const { ids } = words.encode(line);
    const shape = [1, ids.length];
    const numbers = (values: number[]) => new ort.Tensor("int64", BigInt64Array.from(values, BigInt), shape);
    const { last_hidden_state } = await session.run({
      input_ids: numbers(ids),
      attention_mask: numbers(ids.map(() => 1)),
      token_type_ids: numbers(ids.map(() => 0)),
    });

    // The meaning of the line is the average over its tokens.
    const values = last_hidden_state.data as Float32Array;
    const size = values.length / ids.length;
    const total = new Float32Array(size);
    values.forEach((value, index) => { total[index % size] += value; });
    const length = Math.hypot(...total);
    return total.map((value) => value / length);
  };
}
