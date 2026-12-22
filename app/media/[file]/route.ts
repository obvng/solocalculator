import { asc, eq } from "drizzle-orm";
import { media, mediaChunks } from "@/cloudflare/schema";
import { getDb } from "@/lib/db/client";

export async function GET(_:Request, {params}:{params:Promise<{file:string}>}) {
  const {file} = await params;
  if (!/^[a-f0-9-]{36}\.(jpg|png)$/.test(file)) return new Response(null,{status:404});
  const path = "media/"+file;
  const rows = await getDb().select({data:mediaChunks.data,size:media.byteSize}).from(mediaChunks)
    .innerJoin(media,eq(media.storagePath,mediaChunks.path)).where(eq(mediaChunks.path,path)).orderBy(asc(mediaChunks.part));
  if (!rows.length) return new Response(null,{status:404});
  const bytes = Buffer.from(rows.map(row=>row.data).join(""),"base64");
  if (bytes.length !== rows[0].size) return new Response(null,{status:500});
  return new Response(bytes,{headers:{"Content-Type":file.endsWith(".jpg")?"image/jpeg":"image/png",
    "X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'","Cache-Control":"public, max-age=3600"}});
}
