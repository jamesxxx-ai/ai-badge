import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { HOME_SHARE_IMAGE } from "@/lib/home-copy";

export const runtime = "nodejs";
export const alt = HOME_SHARE_IMAGE.alt;
export const size = { width: HOME_SHARE_IMAGE.width, height: HOME_SHARE_IMAGE.height };
export const contentType = HOME_SHARE_IMAGE.type;

// Keep the original card URL working for clients that cached the previous metadata.
export default async function Image() {
  const file = join(process.cwd(), "public", HOME_SHARE_IMAGE.path);
  return new Response(new Uint8Array(await readFile(file)), {
    headers: { "Content-Type": contentType },
  });
}
