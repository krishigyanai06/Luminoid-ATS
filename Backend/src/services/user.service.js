import crypto from "crypto";
import { promisify } from "util";
import { getUserCollection } from "./mongo.service.js";

const scrypt = promisify(crypto.scrypt);
const PASSWORD_KEY_LENGTH = 64;
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1, maxmem: 32 * 1024 * 1024 };

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function normalizeUsername(username) {
  return String(username || "").trim().toLowerCase();
}

export function validateSignupInput({ username, email, password }) {
  const normalizedUsername = normalizeUsername(username);
  const normalizedEmail = normalizeEmail(email);
  const errors = [];

  if (!/^[a-z0-9_.-]{3,32}$/.test(normalizedUsername)) {
    errors.push("Username must be 3-32 characters and use only letters, numbers, dot, underscore, or hyphen");
  }
  if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
    errors.push("A valid email address is required");
  }
  if (typeof password !== "string" || password.length < 8 || password.length > 128) {
    errors.push("Password must be 8-128 characters");
  }

  return { errors, username: normalizedUsername, email: normalizedEmail };
}

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const derivedKey = await scrypt(password, salt, PASSWORD_KEY_LENGTH, SCRYPT_OPTIONS);
  return `scrypt:${salt.toString("hex")}:${Buffer.from(derivedKey).toString("hex")}`;
}

export async function verifyPassword(password, storedHash) {
  const [algorithm, saltHex, hashHex] = String(storedHash || "").split(":");
  if (algorithm !== "scrypt" || !saltHex || !hashHex) return false;

  try {
    const derivedKey = await scrypt(password, Buffer.from(saltHex, "hex"), PASSWORD_KEY_LENGTH, SCRYPT_OPTIONS);
    const expected = Buffer.from(hashHex, "hex");
    const actual = Buffer.from(derivedKey);
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

export async function createUser({ username, email, password }) {
  const collection = await getUserCollection();
  const now = new Date();
  const user = {
    username: String(username).trim().toLowerCase(),
    email: String(email).trim().toLowerCase(),
    passwordHash: await hashPassword(password),
    role: "recruiter",
    createdAt: now,
    updatedAt: now,
  };
  const result = await collection.insertOne(user);
  return { ...user, _id: result.insertedId };
}

export async function findUserByLogin(identifier) {
  const collection = await getUserCollection();
  const normalizedIdentifier = String(identifier || "").trim().toLowerCase();
  return collection.findOne({ $or: [{ username: normalizedIdentifier }, { email: normalizedIdentifier }] });
}
