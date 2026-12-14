const authService = require("../services/authService");
const AppError = require("../errors/AppError");
const STATUS_BY_TYPE = require("../errors/statusByType");

async function register(req, res) {
  const { name, email, password } = req.body ?? {};
  try {
    const result = await authService.register(name, email, password);
    return res.status(201).json(result);
  } catch (err) {
   if(err instanceof AppError) {
      return res.status(STATUS_BY_TYPE[err.type] ?? 500).json({message: err.message});
    }
    else{
      console.error(err);
      return res.status(500).json({ message: 'Internal server error' });
    }
  }
}

async function login(req, res) {
  const { email, password } = req.body ?? {};
  try {
    const token = await authService.login(email, password);
    return res.status(200).json({token: token});
  } catch (err) {
   if(err instanceof AppError) {
      return res.status(STATUS_BY_TYPE[err.type] ?? 500).json({message: err.message});
    }
    else{
      console.error(err);
      return res.status(500).json({ message: 'Internal server error' });
    }
  }
}

module.exports = { register, login };
