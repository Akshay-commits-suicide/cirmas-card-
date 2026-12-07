import { getDb, json, readJson } from "../../lib/api.js";

// Optional: shared prompt config (so master edits persist)
export default async function handler(req, res) {
  try {
    const db = await getDb();
    const col = db.collection("config");
    if (req.method === "GET") {
      const doc = await col.findOne({ _id: "prompts" });
      return json(res, 200, doc || { _id: "prompts", items: null });
    }
    if (req.method === "POST" || req.method === "PUT") {
      const body = await readJson(req);
      const items = Array.isArray(body.items) ? body.items : null;
      const doc = { _id: "prompts", items, next: body.next || null, updatedAt: new Date().toISOString() };
      await col.updateOne({ _id: "prompts" }, { $set: doc }, { upsert: true });
      return json(res, 200, { ok: true });
    }
    res.setHeader("Allow", "GET,POST,PUT");
    return json(res, 405, { error: "method not allowed" });
  } catch (e) {
    return json(res, 500, { error: e.message || "server error" });
  }
}
