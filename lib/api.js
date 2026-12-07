import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "bingo";

let cached = global._mongo;
if (!cached) cached = global._mongo = { client: null, promise: null };

export async function getDb() {
  if (!uri) throw new Error("MONGODB_URI is not set");
  if (cached.client) return cached.client.db(dbName);
  if (!cached.promise) {
    cached.promise = MongoClient.connect(uri, { serverSelectionTimeoutMS: 8000, maxPoolSize: 5 }).then((client) => {
      cached.client = client;
      return client;
    });
  }
  const client = await cached.promise;
  return client.db(dbName);
}

export function json(res, status, body) {
  res.status(status).setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

export async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return {};
  return JSON.parse(raw);
}

export function getId(req) {
  // supports /api/players?id=... or /api/players/<id>
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const q = url.searchParams.get("id");
  if (q) return q;
  const parts = url.pathname.split("/").filter(Boolean);
  return parts[parts.length - 1] !== "players" && parts[parts.length - 1] !== "upload" && parts[parts.length - 1] !== "config"
    ? parts[parts.length - 1]
    : null;
}
