import { Resolver } from "node:dns/promises"
import { MongoClient, type Db, type MongoClientOptions } from "mongodb"

const uri = process.env.MONGO_URI || process.env.MONGODB_URI
const dbName = process.env.MONGODB_DB || "vaakya"
const fallbackDnsServers = (process.env.MONGODB_DNS_SERVERS || "1.1.1.1,8.8.8.8")
  .split(",")
  .map((server) => server.trim())
  .filter(Boolean)

declare global {
  var vaakyaMongoClientPromise: Promise<MongoClient> | undefined
  var vaakyaMongoResolvedUriPromise: Promise<string> | undefined
  var vaakyaMongoSecurityIndexesPromise: Promise<void> | undefined
}

export function isMongoConfigured() {
  return Boolean(uri)
}

function mongoOptions(connectionUri: string): MongoClientOptions {
  const isAtlas = connectionUri.startsWith("mongodb+srv://") || connectionUri.includes(".mongodb.net")
  return {
    appName: "vaakya-web",
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000,
    socketTimeoutMS: 15000,
    tls: isAtlas ? true : undefined,
  }
}

async function resolveMongoSrvUri(connectionUri: string): Promise<string> {
  if (!connectionUri.startsWith("mongodb+srv://")) return connectionUri
  const parsed = new URL(connectionUri)
  const resolver = new Resolver()
  resolver.setServers(fallbackDnsServers)
  const records = await resolver.resolveSrv(`_mongodb._tcp.${parsed.hostname}`)
  const hosts = records.map((record) => `${record.name}:${record.port}`).join(",")

  parsed.protocol = "mongodb:"
  parsed.searchParams.set("tls", parsed.searchParams.get("tls") || "true")
  parsed.searchParams.set("retryWrites", parsed.searchParams.get("retryWrites") || "true")
  parsed.searchParams.set("w", parsed.searchParams.get("w") || "majority")

  const auth = parsed.username ? `${parsed.username}${parsed.password ? `:${parsed.password}` : ""}@` : ""
  const path = parsed.pathname || "/"
  return `mongodb://${auth}${hosts}${path}${parsed.search}`
}

async function getMongoConnectionUri(connectionUri: string) {
  if (!connectionUri.startsWith("mongodb+srv://")) return connectionUri

  if (!global.vaakyaMongoResolvedUriPromise) {
    global.vaakyaMongoResolvedUriPromise = resolveMongoSrvUri(connectionUri).catch((error) => {
      global.vaakyaMongoResolvedUriPromise = undefined
      throw error
    })
  }

  return global.vaakyaMongoResolvedUriPromise
}

export function formatMongoError(error: unknown) {
  if (!(error instanceof Error)) return "Unknown MongoDB connection error."
  const cause = error.cause instanceof Error ? ` Cause: ${error.cause.message}` : ""
  return `${error.name}: ${error.message}${cause}`
}

export async function getVaakyaDb(): Promise<Db> {
  if (!uri) throw new Error("MONGO_URI is not configured.")

  if (!global.vaakyaMongoClientPromise) {
    const connectionUri = await getMongoConnectionUri(uri)
    const client = new MongoClient(connectionUri, mongoOptions(connectionUri))
    global.vaakyaMongoClientPromise = client.connect().catch((error) => {
      global.vaakyaMongoClientPromise = undefined
      throw error
    })
  }

  const client = await global.vaakyaMongoClientPromise
  const db = client.db(dbName)
  if (!global.vaakyaMongoSecurityIndexesPromise) {
    global.vaakyaMongoSecurityIndexesPromise = Promise.all([
      db.collection("auth_sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db.collection("password_reset_tokens").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db.collection("password_reset_requests").createIndex({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 }),
      db.collection("chat_shares").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db.collection("chat_consents").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db.collection("chat_deletions").createIndex({ deletedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 180 }),
      db.collection("chat_transcripts").createIndex({ updatedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 365 }),
      db.collection("case_audit_events").createIndex({ caseId: 1, createdAt: -1 }),
      db.collection("chat_shares").createIndex({ tokenHash: 1 }, { unique: true, sparse: true }),
      db.collection("chat_consents").createIndex({ ownerSessionHash: 1 }, { unique: true }),
      db.collection("chat_shares").updateMany(
        { tokenHash: { $exists: false }, token: { $exists: true }, revokedAt: null },
        { $set: { revokedAt: new Date(), revokedReason: "revoked", expiresAt: new Date() } },
      ),
    ])
      .then(() => undefined)
      .catch((error) => {
        global.vaakyaMongoSecurityIndexesPromise = undefined
        throw error
      })
  }
  await global.vaakyaMongoSecurityIndexesPromise
  return db
}
