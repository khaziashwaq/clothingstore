import { uploads } from "@/lib/storage";

/**
 * Serves uploaded images from the private bucket. Keys are unique per upload
 * (stores/<store>/products/<uuid>.<ext>), so responses can be cached forever.
 * Only image objects under stores/ are served.
 */
const KEY = /^stores\/[0-9a-f-]{36}\/(products|branding)\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

export async function GET(_request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  if (!KEY.test(key)) return new Response("Not found", { status: 404 });
  try {
    const file = await uploads().download(key);
    return new Response(file.stream(), {
      headers: {
        "content-type": file.type || "application/octet-stream",
        "cache-control": "public, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
