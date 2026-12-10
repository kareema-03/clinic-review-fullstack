const bcrypt = require('bcrypt');
const password = '1234sfa'
const a = bcrypt.hash(password, 10);
console.log('ไม่มี await:', a);          // ได้อะไร

const b = await bcrypt.hash(password, 10);
console.log('มี await:', b);              // ได้อะไร