const { z } = require('zod');

const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(100),
  password: z.string()
    .min(8, 'password must be at least 8 characters')
    .max(72, 'password must be at most 72 characters')
    .refine((v) => Buffer.byteLength(v, 'utf8') <= 72, 'password is too long')
    .regex(/[A-Z]/, 'password must contain an uppercase letter')
    .regex(/[a-z]/, 'password must contain an lowercase letter')
    .regex(/[0-9]/, 'password must contain a number')
    .regex(/[^A-Za-z0-9]/, 'password must contain a special character')
})

const loginSchema = z.object({
  email: z.string().trim().email(),
  // login ไม่ต้องตรวจความแข็งแรงของ password เพราะหน้าที่คือเทียบกับที่เก็บไว้
  password: z.string().min(1).max(72),
});

module.exports = { registerSchema, loginSchema };