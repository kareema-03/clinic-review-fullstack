const db = require('../db');
const DuplicateEntryError = require('../errors/DuplicateEntryError');

async function create(name, email, password) {
  try {
    const [result] = await db.query(
      'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
      [name, email, password]
    );
    return result.insertId;
  } catch(err){
    console.log('Repository:', err.code);

    if (err.code === 'ER_DUP_ENTRY') throw new DuplicateEntryError();
    throw err; // error อื่นปล่อยผ่านให้ชั้นที่เกี่ยวข้องจัดการ
  }
}

async function findByEmail(email) {
  const [result] = await db.query(
    'SELECT id, name, email, password FROM users WHERE email = ?',
    [email]
  );
  return result;
}



module.exports = { create, findByEmail }