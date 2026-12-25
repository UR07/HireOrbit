import { loadModel } from "./gte-small";

export type Reply = { line: string; vector: Float32Array } | { failed: true };

/** Reads lines away from the page, so typing and scrolling stay smooth. */
const scope = self as unknown as { onmessage: (event: MessageEvent<string[]>) => void; postMessage: (reply: Reply) => void };

async function get(name: string): Promise<Response> {
  const response = await fetch(`/ai/gte-small/${name}`);
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return response;
}

const model = Promise.all([get("model.onnx"), get("tokenizer.json"), get("tokenizer_config.json")]).then(async ([file, tokenizer, tokenizerConfig]) =>
  loadModel({ model: new Uint8Array(await file.arrayBuffer()), tokenizer: await tokenizer.json(), tokenizerConfig: await tokenizerConfig.json() }),
);

let queue: Promise<void> = Promise.resolve();
scope.onmessage = ({ data: lines }) => {
  queue = queue
    .then(async () => {
      const read = await model;
      for (const line of lines) scope.postMessage({ line, vector: await read(line) });
    })
    .catch((error) => {
      console.error("AI matching stopped", error);
      scope.postMessage({ failed: true });
    });
};
