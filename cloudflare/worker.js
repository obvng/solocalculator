import argon from "../node_modules/argon2-browser/dist/argon2.wasm";
import { verifyArgon2id } from "./verify.mjs";
import app from "../.open-next/worker.js";
export * from "../.open-next/worker.js";
globalThis.soloVerify = (hash, password) => verifyArgon2id(argon, hash, password);

const worker = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.hostname === "solocalculator.com" ||
        (url.hostname === "www.solocalculator.com" && url.protocol === "http:")) {
      url.protocol = "https:";
      url.hostname = "www.solocalculator.com";
      return Response.redirect(url.href, ["GET", "HEAD"].includes(request.method) ? 301 : 308);
    }
    const response = await app.fetch(request, env, ctx);
    if (url.hostname.endsWith(".workers.dev")) {
      const result = new Response(response.body, response);
      result.headers.set("X-Robots-Tag", "noindex");
      return result;
    }
    return response;
  }
};
export default worker;
