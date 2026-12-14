const authService = require("../services/authService");

async function register(req, res) {
  const { name, email, password } = req.body ?? {};
  const result = await authService.register(name, email, password);
  return res.status(201).json(result);
}

async function login(req, res) {
  const { email, password } = req.body ?? {};
  const token = await authService.login(email, password);
  return res.status(200).json({token: token});
}

module.exports = { register, login };
