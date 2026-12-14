const { verifyToken } = require("../utils/token");
const AppError = require("../errors/AppError");
const STATUS_BY_TYPE = require("../errors/statusByType");

function auth(req, res, next) {
  // 1. อ่าน token จาก header
  const authHeader = req.headers.authorization; // "Bearer xxxx"
  if (!authHeader) {
    return res.status(401).json({ message: "Missing token" });
  }
  const [schema, token] = authHeader.split(" ");
  if (schema !== "Bearer" || !token) {
    return res.status(401).json({ message: "Invalid authorization header" });
  }
  // 2. verify
  try {
    req.userId = verifyToken(token);
  } catch (err) {
    if (err instanceof AppError) {
      return res
        .status(STATUS_BY_TYPE[err.type] ?? 500)
        .json({ message: err.message });
    }
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  }
  next();
}

module.exports = auth;
