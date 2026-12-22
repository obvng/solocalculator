import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  globalIgnores([".open-next/**", ".solo-cloud/**", ".wrangler/**", ".next/**", "node_modules/**", "coverage/**", "next-env.d.ts"]),
]);
