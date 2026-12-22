import { drizzle } from "drizzle-orm/d1";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export function getDb() {
  const { env } = getCloudflareContext();
  const { DB } = env as unknown as { DB: Parameters<typeof drizzle>[0] };
  if (!DB) throw new Error("SoloCalculator D1 binding missing");
  return drizzle(DB);
}
