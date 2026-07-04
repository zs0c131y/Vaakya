import { MongoClient, type Db } from "mongodb"

const uri = process.env.MONGO_URI || process.env.MONGODB_URI
const dbName = process.env.MONGODB_DB || "vaakya"

declare global {
  // eslint-disable-next-line no-var
  var vaakyaMongoClientPromise: Promise<MongoClient> | undefined
}

export function isMongoConfigured() {
  return Boolean(uri)
}

export async function getVaakyaDb(): Promise<Db> {
  if (!uri) throw new Error("MONGO_URI is not configured.")

  if (!global.vaakyaMongoClientPromise) {
    const client = new MongoClient(uri)
    global.vaakyaMongoClientPromise = client.connect()
  }

  const client = await global.vaakyaMongoClientPromise
  return client.db(dbName)
}
