// Runs the model for js/photo-check.js, away from the page so nothing on screen stutters.
import * as ort from "../check/ort.mjs";

const file = async (name) => {
  const answer = await fetch(new URL("../check/" + name, import.meta.url));
  if (!answer.ok) throw new Error(`${name}: ${answer.status}`);
  return answer;
};
const bytes = async (name) => new Uint8Array(await (await file(name)).arrayBuffer());

async function start() {
  const [wasm, model, words] = await Promise.all([bytes("ort.wasm"), bytes("tinyclip-22m.onnx"), file("descriptions.json").then((r) => r.json())]);
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmBinary = wasm;
  return { session: await ort.InferenceSession.create(model, { executionProviders: ["wasm"] }), groups: words.groups };
}
const ready = start();
ready.catch(() => postMessage({ failed: true }));

const match = (photo, words) => words.reduce((sum, w, i) => sum + w * photo[i], 0);

onmessage = async ({ data: { turn, input, size } }) => {
  try {
    const { session, groups } = await ready;
    const photo = (await session.run({ image: new ort.Tensor("float32", input, [1, 3, size, size]) })).embedding.data;
    // Compares the photo with every description, then adds up each group's share.
    const scores = groups.map((g) => g.vectors.map((words) => 50 * match(photo, words)));
    const top = Math.max(...scores.flat());
    const sums = scores.map((list) => list.reduce((sum, s) => sum + Math.exp(s - top), 0));
    const all = sums.reduce((a, b) => a + b, 0);
    postMessage({ turn, groups: Object.fromEntries(groups.map((g, i) => [g.name, sums[i] / all])) });
  } catch { postMessage({ failed: true }); }
};
