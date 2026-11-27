import config from "../config.js";
import jwt from "jsonwebtoken";

function authenticate(req, res, next) {
  const authorization = req.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Bearer access token is required",
    });
  }

  try {
    req.user = jwt.verify(authorization.slice(7), config.jwtSecret, { algorithms: ["HS256"] });
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired access token",
    });
  }
}

export default authenticate;
