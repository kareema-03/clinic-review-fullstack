const jwt = require('jsonwebtoken');
require('dotenv').config();


function auth(req, res, next) {
  // 1. อ่าน token จาก header
  const authHeader = req.headers.authorization; // "Bearer xxxx"
  if (!authHeader) {
    return res.status(401).json({ message: 'Missing token' });
  }
  const [schema, token] = authHeader.split(' ');
  if (schema !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Invalid authorization header' });
  }
  // 2. verify
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch(err) {
    console.error(err);
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
  req.userId = payload.id; // user_id มาจาก token เท่านั้น
  next();
}

module.exports = auth;