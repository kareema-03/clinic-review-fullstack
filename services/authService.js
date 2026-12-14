const AppError = require('../errors/AppError');
const bcrypt = require('bcrypt');
const userRepository = require('../repositories/userRepository');
const DuplicateEntryError = require('../errors/DuplicateEntryError');
const { signToken } = require('../utils/token');

const INVALID_CREDENTIALS = 'Invalid email or password';

async function register(name, email, password) {
  if (!name || !email || !password) {
    throw new AppError('VALIDATION', 'name, email, password are required');
  }
  
  if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
    throw new AppError('VALIDATION', 'name, email, password must be strings');
  }

  if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
    throw new AppError('VALIDATION', 'password must contain an uppercase letter and length more than 8');
  }

  try{
    const hash = await bcrypt.hash(password, 10);
    const id = await userRepository.create(name, email, hash);
    return {id, name, email}
  }catch(err){
    console.log('Service:', err.constructor.name);
    if(err instanceof DuplicateEntryError) {
      throw new AppError('CONFLICT', 'Email is already registered');
    }
    throw err;
  }
}

async function login(email, password){
  if(!email || !password) {
    throw new AppError('VALIDATION', 'email, password are required');
  }
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new AppError('VALIDATION', 'email, password must be strings');
  }
  const rows = await userRepository.findByEmail(email);
  const user = rows[0];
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