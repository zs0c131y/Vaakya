import { MongoClient, type Db, type MongoClientOptions } from "mongodb"

const uri = process.env.MONGO_URI || process.env.MONGODB_URI
const dbName = process.env.MONGODB_DB || "vaakya"

declare global {
  // eslint-disable-next-line no-var
  var vaakyaMongoClientPromise: Promise<MongoClient> | undefined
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

export function formatMongoError(error: unknown) {
  if (!(error instanceof Error)) return "Unknown MongoDB connection error."
  const cause = error.cause instanceof Error ? ` Cause: ${error.cause.message}` : ""
  return `${error.name}: ${error.message}${cause}`
}

export async function getVaakyaDb(): Promise<Db> {
  if (!uri) throw new Error("MONGO_URI is not configured.")

  if (!global.vaakyaMongoClientPromise) {
    const client = new MongoClient(uri, mongoOptions(uri))
    global.vaakyaMongoClientPromise = client.connect().catch((error) => {
      global.vaakyaMongoClientPromise = undefined
      throw error
    })
  }

  const client = await global.vaakyaMongoClientPromise
  return client.db(dbName)
}
