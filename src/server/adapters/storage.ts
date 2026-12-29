import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { randomToken } from "../crypto";
import { env } from "../env";

export interface StoredImage {
  url: string;
  thumbnailUrl: string;
  width: number;
  height: number;
}

export interface StorageDriver {
  putImage(input: Buffer, opts: { folder: string }): Promise<StoredImage>;
  read(key: string): Promise<{ body: Buffer; contentType: string } | null>;
}

const MAX_DIM = 1600;
const THUMB_DIM = 480;
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const SAFE_KEY = /^[a-z0-9-]+\/[A-Za-z0-9_-]+\.(webp)$/;

/** Re-encode every upload (strips EXIF/GPS metadata, normalises format) and make a thumbnail. */
async function processImage(input: Buffer) {
  const img = sharp(input, { failOn: "error" }).rotate();
  const meta = await img.metadata();
  if (!meta.width || !meta.height) throw new Error("Not an image");
  const full = await img.clone().resize({ width: MAX_DIM, height: MAX_DIM, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
  const thumb = await img.clone().resize({ width: THUMB_DIM, height: THUMB_DIM, fit: "inside", withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
  return { full: full.data, width: full.info.width, height: full.info.height, thumb };
}

const localDriver: StorageDriver = {
  async putImage(input, { folder }) {
    const { full, thumb, width, height } = await processImage(input);
    const id = randomToken(12);
    const dir = path.resolve(env.STORAGE_LOCAL_DIR, folder);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, `${id}.webp`), full);
    await writeFile(path.join(dir, `${id}_t.webp`), thumb);
    return { url: `/api/media/${folder}/${id}.webp`, thumbnailUrl: `/api/media/${folder}/${id}_t.webp`, width, height };
  },
  async read(key) {
    if (!SAFE_KEY.test(key)) return null;
    try {
      const body = await readFile(path.resolve(env.STORAGE_LOCAL_DIR, key));
      return { body, contentType: "image/webp" };
    } catch {
      return null;
    }
  },
};

/** INTEGRATION REQUIRED: S3-compatible driver (S3_* env vars). Not implemented. */
const s3Driver: StorageDriver = {
  async putImage() {
    throw new Error("INTEGRATION REQUIRED: S3 storage driver is not implemented. Set STORAGE_DRIVER=local.");
  },
  async read() {
    return null;
  },
};

export const storage: StorageDriver = env.STORAGE_DRIVER === "s3" ? s3Driver : localDriver;
