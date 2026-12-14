const AppError = require('../errors/AppError');
const STATUS_BY_TYPE = require('../errors/statusByType');

function errorHandler(err, req, res, next) {
  // กรณีตอบ response ไปแล้วครึ่งทาง
  if(res.headersSent) return next(err);

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({message: 'Invalid JSON body'});
  }
  
  if(err instanceof AppError){
    return res.status(STATUS_BY_TYPE[err.type] ?? 500).json({message: err.message});
  }
  else{
    console.error(err);
      return res.status(500).json({ message: 'Internal server error' });
  }
}

module.exports = errorHandler;