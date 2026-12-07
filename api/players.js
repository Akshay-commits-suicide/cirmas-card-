import { getDb, json, readJson, getId } from "../../lib/api.js";

// Stores per-player state: name, card (prompt ids), tiles (who+photo url per square), completedAt
export default async function handler(req, res) {
  try {
    const db = await getDb();
    const col = db.collection("players");

    if (req.method === "GET") {
      const id = getId(req);
      if (id) {
        const doc = await col.findOne({ _id: id });
        return json(res, 200, doc || null);
      }
      const docs = await col.find({}).sort({ updatedAt: -1 }).toArray();
      return json(res, 200, docs);
    }

    if (req.method === "POST" || req.method === "PUT") {
      const body = await readJson(req);
      const id = body._id || getId(req);
      if (!id) return json(res, 400, { error: "missing id" });
      const now = new Date().toISOString();
      const doc = {
        _id: String(id),
        name: typeof body.name === "string" ? body.name.slice(0, 40) : "",
        card: Array.isArray(body.card) ? body.card.map(Number).slice(0, 9) : null,
        tiles: body.tiles && typeof body.tiles === "object" ? body.tiles : {},
        completedAt: body.completedAt || null,
        updatedAt: now,
        createdAt: body.createdAt || now,
      };
      await col.updateOne({ _id: doc._id }, { $set: doc }, { upsert: true });
      return json(res, 200, { ok: true, id: doc._id });
    }

    if (req.method === "DELETE") {
      const id = getId(req);
      if (!id) return json(res, 400, { error: "missing id" });
      await col.deleteOne({ _id: String(id) });
      return json(res, 200, { ok: true });
    }

    res.setHeader("Allow", "GET,POST,PUT,DELETE");
    return json(res, 405, { error: "method not allowed" });
  } catch (e) {
    return json(res, 500, { error: e.message || "server error" });
  }
}
