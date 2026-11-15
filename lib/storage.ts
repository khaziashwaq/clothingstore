import "server-only";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";

/** The branch's private `uploads` bucket (declared in neon.ts). Credentials come from the AWS_* env vars. */
let files: Files | null = null;
export const uploads = () => (files ??= new Files({ adapter: neon({ bucket: "uploads" }) }));

export const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export { sniffImage } from "./storage-sniff";
