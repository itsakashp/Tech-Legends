import mongoose from "mongoose";

const globalForMongoose = globalThis as unknown as { mongooseConn?: Promise<typeof mongoose> };

/** Connects once per process and reuses the connection (also across dev hot reloads). */
export function dbConnect(url = process.env.MONGO_URL || "mongodb://localhost:27017/techLegends") {
  if (!globalForMongoose.mongooseConn) {
    globalForMongoose.mongooseConn = mongoose
      .connect(url, { serverSelectionTimeoutMS: 8000 })
      .catch((err) => {
        globalForMongoose.mongooseConn = undefined;
        throw err;
      });
  }
  return globalForMongoose.mongooseConn;
}

export const isObjectId = (value: string) => /^[a-f0-9]{24}$/i.test(value);
