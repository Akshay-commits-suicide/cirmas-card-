import { put, del } from "@vercel/blob";
import { json, readJson } from "../../lib/api.js";

// Uploads an image/video to Vercel Blob and returns its public URL.
// Body: { filename, contentType, data } where data is a base64 data URL or raw base64.
export default async function handler(req, res) {
  try {
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return json(res, 405, { error: "method not allowed" });
    }
    const body = await readJson(req);
    const { filename, contentType, data, playerId, squareId } = body || {};
    if (!data || !contentType) return json(res, 400, { error: "missing data or contentType" });

    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif", "video/mp4", "video/webm"];
    if (!allowed.includes(contentType)) return json(res, 400, { error: "unsupported_type" });

    const base64 = String(data).includes(",") ? String(data).split(",").pop() : String(data);
    const buf = Buffer.from(base64, "base64");
    const max = contentType.startsWith("video/") ? 15 * 1024 * 1024 : 20 * 1024 * 1024;
    if (buf.length > max) return json(res, 400, { error: "too_large" });

    const safeName = (filename || "upload").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
    const key = `bingo/${playerId || "anon"}/${squareId || "sq"}-${Date.now()}-${safeName}`;

    const blob = await put(key, buf, {
      access: "public",
      contentType,
      addRandomSuffix: true,
    });

    return json(res, 200, { url: blob.url, pathname: blob.pathname, contentType, size: buf.length });
  } catch (e) {
    return json(res, 500, { error: e.message || "upload failed" });
  }
}
