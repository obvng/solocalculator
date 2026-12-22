import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createHash } from "node:crypto";
import { imageSize } from "image-size";
import { eq } from "drizzle-orm";
import { mediaChunks } from "@/cloudflare/schema";
import { getDb } from "@/lib/db/client";
import { ImageSecurityError, MEDIA_MAX_BYTES, type SanitizedImage } from "./contracts";

export async function sanitizeImage(input: Uint8Array): Promise<SanitizedImage> {
  if (!input.length) throw new ImageSecurityError("empty");
  if (input.length > MEDIA_MAX_BYTES) throw new ImageSecurityError("too_large");
  const { RASTER } = getCloudflareContext().env as unknown as { RASTER: {fetch(req: Request): Promise<Response>} };
  const response = await RASTER.fetch(new Request("https://internal/rebuild", {method:"POST",body:Uint8Array.from(input)}));
  if (!response.ok) {
    const code = await response.text();
    throw new ImageSecurityError(code === "animated" || code === "dimensions" || code === "too_large" ? code : "corrupt");
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  const { width, height, type } = imageSize(bytes);
  if (!width || !height || (type !== "jpg" && type !== "png") || bytes.length > MEDIA_MAX_BYTES)
    throw new ImageSecurityError("corrupt");
  return {bytes,width,height,extension:type,mimeType:type === "jpg" ? "image/jpeg":"image/png",
    byteSize:bytes.length,processingVersion:1,sha256:createHash("sha256").update(bytes).digest("hex")};
}

export async function putMediaBlob(image: SanitizedImage) {
  const pathname = "media/" + crypto.randomUUID() + "." + image.extension;
  const db = getDb();
  const data = Buffer.from(image.bytes).toString("base64");
  const insert = (part: number) => db.insert(mediaChunks).values({
    path:pathname,part,data:data.slice(part*524288,(part+1)*524288)
  });
  await db.batch([insert(0), ...Array.from({length:Math.ceil(data.length/524288)-1},(_,i)=>insert(i+1))]);
  return {pathname,url:"https://www.solocalculator.com/"+pathname};
}

export async function removeMediaBlob(pathname: string) {
  await getDb().delete(mediaChunks).where(eq(mediaChunks.path, pathname));
}
