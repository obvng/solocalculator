export async function verifyOwnerPassword(hash: string, password: string) {
  const runtime = globalThis as typeof globalThis & { soloVerify?: (hash: string, password: string) => boolean };
  return runtime.soloVerify?.(hash, password) === true;
}
