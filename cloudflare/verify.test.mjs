// @vitest-environment node
import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { hash } from "@node-rs/argon2";
import { verifyArgon2id } from "./verify.mjs";
it("checks existing owner hashes inside the Worker WASM module",async()=>{
  const wasm = new WebAssembly.Module(readFileSync("node_modules/argon2-browser/dist/argon2.wasm"));
  const digest = await hash("Tést-pass", {algorithm:2,memoryCost:19456,timeCost:2,parallelism:1});
  expect(verifyArgon2id(wasm,digest,"Tést-pass")).toBe(true);
  expect(verifyArgon2id(wasm,digest,"different")).toBe(false);
});
