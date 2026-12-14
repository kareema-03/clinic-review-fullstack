const authService = require("../services/authService");

async function register(req, res) {
  const result = await authService.register(req.body ?? {});
  return res.status(201).json(result);
}

async function login(req, res) {
  const token = await authService.login(req.body ?? {});
  return res.status(200).json({token: token});
}

module.exports = { register, login };
