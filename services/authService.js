const AppError = require('../errors/AppError');
const bcrypt = require('bcrypt');
const userRepository = require('../repositories/userRepository');
const DuplicateEntryError = require('../errors/DuplicateEntryError');
const { signToken } = require('../utils/token');
const validate = require('../validators/validate');
const { registerSchema, loginSchema } = require('../validators/authSchemas');

const INVALID_CREDENTIALS = 'Invalid email or password';

async function register(input) {
  const { name, email, password } = validate(registerSchema, input)

  try{
    const hash = await bcrypt.hash(password, 10);
    const id = await userRepository.create(name, email, hash);
    return {id, name, email}
  }catch(err){
    if(err instanceof DuplicateEntryError) {
      throw new AppError('CONFLICT', 'Email is already registered');
    }
    throw err;
  }
}

async function login(input){
  const {email, password} = validate(loginSchema, input)
  const rows = await userRepository.findByEmail(email);
  const user = rows[0] ?? null;
  if(!user){
    throw new AppError('UNAUTHORIZED', INVALID_CREDENTIALS);
  }
  const ok = await bcrypt.compare(password, user.password);
  if(!ok) {
    throw new AppError('UNAUTHORIZED', INVALID_CREDENTIALS);
  }
  const token = signToken(user.id);
  return token;
}

module.exports = { register, login }