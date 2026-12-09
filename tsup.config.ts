import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  dts: true,
  clean: true,
  target: "node18",
  sourcemap: false,
  // require("toutye") gives the client itself; its named exports stay on it.
  footer: ({ format }) => (format === "cjs" ? { js: "module.exports = Object.assign(module.exports.default, module.exports);" } : {}),
});
