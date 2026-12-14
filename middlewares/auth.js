const { verifyToken } = require("../utils/token");
const AppError = require("../errors/AppError");

function auth(req, res, next) {
  // 1. อ่าน token จาก header
  const authHeader = req.headers.authorization; // "Bearer xxxx"
  if (!authHeader) {
    throw new AppError('UNAUTHORIZED', 'Missing token');
  }

  const [schema, token] = authHeader.split(" ");
  if (schema !== "Bearer" || !token) {
    throw new AppError('UNAUTHORIZED', 'Invalid authorization header');
  }
  // 2. verify
  req.userId = verifyToken(token);
  next();
}

module.exports = auth;
