const AppError = require('../errors/AppError');

function validate(schema, data){
  const result = schema.safeParse(data);
  if(!result.success) {
    const issue = result.error.issues[0];
    const field = issue.path.join('.');
    throw new AppError('VALIDATION', field ? `${field}: ${issue.message}` : issue.message);
  }
  return result.data; // ข้อมูลที่ผ่านการ trim แล้ว
}

module.exports = validate;