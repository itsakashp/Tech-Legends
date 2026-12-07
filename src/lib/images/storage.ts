import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { v2 as cloudinary } from "cloudinary";
import { CLOUDINARY_FOLDER, IMAGE_TYPES, LIMITS } from "@/lib/constants";
import { cloudinaryConfigured, env } from "@/lib/env";

export type StoredImage = { url: string; filename: string };

export const LOCAL_UPLOAD_DIR = path.join(process.cwd(), ".uploads");
const LOCAL_PREFIX = "local/";
const LOCAL_NAME = /^[a-f0-9-]{36}\.(jpg|png|webp)$/;

type ImageKind = { mime: (typeof IMAGE_TYPES)[number]; ext: "jpg" | "png" | "webp" };

/** Identifies the file from its first bytes, never from the client-supplied name or type. */
export function sniffImage(bytes: Uint8Array): ImageKind | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => bytes[i] === b)) {
    return { mime: "image/png", ext: "png" };
  }
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { mime: "image/webp", ext: "webp" };
  return null;
}

export class UploadError extends Error {}

export async function storeImage(file: File): Promise<StoredImage> {
  if (file.size > LIMITS.imageBytes) throw new UploadError("Images must be 5 MB or smaller.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) throw new UploadError("Only JPG, PNG and WebP images are supported.");

  if (cloudinaryConfigured()) {
    configureCloudinary();
    const result = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder: CLOUDINARY_FOLDER, resource_type: "image" }, (err, res) =>
          err || !res ? reject(err ?? new Error("Upload failed")) : resolve(res),
        )
        .end(Buffer.from(bytes));
    });
    return { url: result.secure_url, filename: result.public_id };
  }

  const name = `${randomUUID()}.${kind.ext}`;
  await mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(LOCAL_UPLOAD_DIR, name), bytes);
  return { url: `/media/${name}`, filename: `${LOCAL_PREFIX}${name}` };
}

/**
 * Deletes stored images. Only names this app created are ever touched: Cloudinary public_ids inside
 * the app folder, or local uploads. Seed data and anything else is ignored.
 */
export async function deleteStoredImages(filenames: string[]): Promise<void> {
  await Promise.all(
    filenames.map(async (filename) => {
      try {
        if (filename.startsWith(`${CLOUDINARY_FOLDER}/`) && cloudinaryConfigured()) {
          configureCloudinary();
          await cloudinary.uploader.destroy(filename);
        } else if (filename.startsWith(LOCAL_PREFIX)) {
          const name = filename.slice(LOCAL_PREFIX.length);
          if (LOCAL_NAME.test(name)) await unlink(path.join(LOCAL_UPLOAD_DIR, name));
        }
      } catch (err) {
        console.error("Failed to delete image", filename, err instanceof Error ? err.message : err);
      }
    }),
  );
}

export const isLocalMediaName = (name: string) => LOCAL_NAME.test(name);

function configureCloudinary() {
  const e = env();
  cloudinary.config({
    cloud_name: e.CLOUDINARY_CLOUD_NAME,
    api_key: e.CLOUDINARY_API_KEY,
    api_secret: e.CLOUDINARY_API_SECRET,
    secure: true,
  });
}
