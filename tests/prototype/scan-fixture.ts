import path from "node:path";

/** What the pretend camera sees: a reward code shown on somebody else's phone. */
export const CAMERA_FILE = path.join(__dirname, "../../test-results/camera.mjpeg");
export const PASS = { p: "moonlight-cafe", t: "Free Moonlight Signature", n: "Ana", e: Date.UTC(2100, 0, 1), k: "Bigbrew", c: 1 };
export const SCANNED = `libo://redeem/otherphone.${Buffer.from(JSON.stringify(PASS)).toString("base64url")}`;
