import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import QRCode from "qrcode";
import sharp from "sharp";
import { CAMERA_FILE, SCANNED } from "./scan-fixture";

/** Films a slightly tilted phone showing a code, so the scanner is tested on a picture like a real one. */
export default async function globalSetup() {
  const code = await sharp(await QRCode.toBuffer(SCANNED, { width: 330, margin: 2 })).rotate(7, { background: "#ffffff" }).toBuffer();
  const frame = await sharp({ create: { width: 640, height: 480, channels: 3, background: "#6b5a50" } }).composite([{ input: code, gravity: "centre" }]).blur(0.6).jpeg({ quality: 88 }).toBuffer();
  mkdirSync(path.dirname(CAMERA_FILE), { recursive: true });
  writeFileSync(CAMERA_FILE, Buffer.concat(Array.from({ length: 12 }, () => frame)));
}
