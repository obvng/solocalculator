// argon2-browser's Emscripten module must be compiled at deployment on Workers.
// Keep these export names in sync with the pinned package's dist/argon2.js.
export function verifyArgon2id(module, hash, password) {
  if (!hash.startsWith('$argon2id$v=19$') || hash.includes('\0')) return false;
  const wasm = new WebAssembly.Instance(module, { a: {
    a(dest, src, length) {
      new Uint8Array(wasm.c.buffer).copyWithin(dest, src, src + length);
      return dest;
    },
    b(size) {
      if (size > 64 * 1024 * 1024) return 0;
      wasm.c.grow(Math.ceil((size - wasm.c.buffer.byteLength) / 65536));
      return 1;
    }
  }}).exports;
  wasm.d();
  const encoder = new TextEncoder();
  const encoded = encoder.encode(hash + '\0');
  const secret = encoder.encode(password);
  const h = wasm.f(encoded.length);
  const p = wasm.f(secret.length + 1);
  if (!h || !p) return false;
  new Uint8Array(wasm.c.buffer).set(encoded, h);
  new Uint8Array(wasm.c.buffer).set(secret, p);
  try { return wasm.h(h, p, secret.length, 2) === 0; }
  finally {
    secret.fill(0);
    new Uint8Array(wasm.c.buffer).fill(0, p, p + secret.length);
    wasm.g(p);
    wasm.g(h);
  }
}
