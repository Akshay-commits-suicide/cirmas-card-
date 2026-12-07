import { handleUpload } from "@vercel/blob/client";
import { json, readJson } from "../lib/api.js";

// Browser-direct upload to Vercel Blob (avoids the 4.5 MB serverless request body limit).
// The browser calls this route to get a short-lived token, then sends the file straight to Blob.
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return json(res, 405, { error: "method not allowed" });
  }
  try {
    const body = await readJson(req);
    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: ["image/jpeg", "image/png", "image/webp", "image/gif", "video/mp4", "video/webm"],
        maximumSizeInBytes: 20 * 1024 * 1024,
        addRandomSuffix: true,
      }),
      onUploadCompleted: async () => {},
    });
    return json(res, 200, result);
  } catch (e) {
    return json(res, 400, { error: e.message || "upload failed" });
  }
}
