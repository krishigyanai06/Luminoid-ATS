import jwt from "jsonwebtoken";
import config from "../config.js";
import {
  createUser,
  findUserByLogin,
  validateSignupInput,
  verifyPassword,
} from "../services/user.service.js";

function publicUser(user) {
  return { id: user._id.toString(), username: user.username, email: user.email, role: user.role };
}

function issueToken(user) {
  return jwt.sign({ sub: user._id.toString(), username: user.username, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

export async function signup(req, res, next) {
  try {
    const { username, email, password } = req.body || {};
    const validation = validateSignupInput({ username, email, password });
    if (validation.errors.length) return res.status(400).json({ success: false, message: validation.errors[0], errors: validation.errors });

    const user = await createUser({ username: validation.username, email: validation.email, password });
    const token = issueToken(user);
    return res.status(201).json({ success: true, token, tokenType: "Bearer", expiresIn: config.jwtExpiresIn, user: publicUser(user) });
  } catch (error) {
    if (error?.code === 11000) {
      const duplicateField = Object.keys(error.keyPattern || {})[0];
      return res.status(409).json({ success: false, message: `A user with this ${duplicateField || "username or email"} already exists` });
    }
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { identifier, username, email, password } = req.body || {};
    const user = await findUserByLogin(identifier || username || email);
    const validPassword = user ? await verifyPassword(password, user.passwordHash) : false;
    if (!user || !validPassword) return res.status(401).json({ success: false, message: "Invalid username/email or password" });

    const token = issueToken(user);
    return res.json({ success: true, token, tokenType: "Bearer", expiresIn: config.jwtExpiresIn, user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
}
