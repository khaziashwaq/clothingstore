import { requireStaff } from "@/lib/admin/access";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, sniffImage, uploads } from "@/lib/storage";

/**
 * Stores one product photo for this store and returns its key. The browser
 * shrinks photos before sending, so they fit well under the request limit.
 */
export async function POST(request: Request) {
  const staff = await requireStaff();
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Choose a photo to upload." }, { status: 400 });
  if (file.size > MAX_IMAGE_BYTES) return Response.json({ error: "That photo is over 4 MB. Try a smaller one." }, { status: 413 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffImage(bytes);
  if (!type) return Response.json({ error: "Upload a JPEG, PNG or WebP photo." }, { status: 415 });

  const folder = new URL(request.url).searchParams.get("folder") === "branding" ? "branding" : "products";
  const path = `stores/${staff.store.id}/${folder}/${crypto.randomUUID()}.${IMAGE_TYPES[type]}`;
  await uploads().upload(path, bytes, { contentType: type });
  return Response.json({ path });
}
