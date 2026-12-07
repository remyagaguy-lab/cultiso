// Environnement Jest pour onnxruntime-node : le bac à sable de Jest a ses propres Float32Array, etc.,
// que onnxruntime refuse (« A float32 tensor's data must be type of Float32Array »). On partage ceux du processus.
// eslint-disable-next-line @typescript-eslint/no-require-imports -- Jest charge les environnements en CommonJS
const { TestEnvironment } = require("jest-environment-node");

const TYPES = ["Float32Array", "Float64Array", "Int8Array", "Uint8Array", "Int16Array", "Uint16Array", "Int32Array", "Uint32Array", "BigInt64Array", "BigUint64Array", "ArrayBuffer"];

module.exports = class EnvironnementOnnx extends TestEnvironment {
  constructor(config, contexte) {
    super(config, contexte);
    for (const t of TYPES) this.global[t] = globalThis[t];
  }
};
