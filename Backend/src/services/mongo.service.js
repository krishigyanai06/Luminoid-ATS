import { MongoClient } from "mongodb";
import config from "../config.js";

let client;
let database;

export function isMongoConfigured() {
  return Boolean(config.mongoUri);
}

async function getDatabase() {
  if (!isMongoConfigured()) return null;
  if (!database) {
    client = new MongoClient(config.mongoUri, { maxPoolSize: 20, serverSelectionTimeoutMS: 3000 });
    await client.connect();
    database = client.db(config.mongoDbName);
  }
  return database;
}

export async function getResumeCollection() {
  const db = await getDatabase();
  if (!db) return null;
  const collection = db.collection("resumes");
  await Promise.all([
    collection.createIndex({ filename: 1 }, { unique: true }),
    collection.createIndex({ status: 1, extension: 1 }),
    collection.createIndex({ skills: 1 }),
    collection.createIndex({ "contact.email": 1 }),
    collection.createIndex({ "contact.phone": 1 }),
    collection.createIndex({ normalizedText: "text" }),
  ]);
  return collection;
}

export async function getUserCollection() {
  const db = await getDatabase();
  if (!db) return null;
  const collection = db.collection("users");
  await Promise.all([
    collection.createIndex({ username: 1 }, { unique: true }),
    collection.createIndex({ email: 1 }, { unique: true }),
  ]);
  return collection;
}

export async function closeMongo() {
  if (client) await client.close();
  client = undefined;
  database = undefined;
}
