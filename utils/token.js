const jwt = require('jsonwebtoken');
const AppError = require('../errors/AppError');

function signToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '1h' });
}

function verifyToken(token) {
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    return payload.id;
  } catch (err) {
    if (err instanceof jwt.JsonWebTokenError) {   // รวม TokenExpiredError ด้วย
      throw new AppError('UNAUTHORIZED', 'Invalid or expired token');
    }
    throw err;   // error อื่นที่ไม่คาดคิดปล่อยผ่านเหมือนเดิม
  }
}

module.exports = { signToken, verifyToken };