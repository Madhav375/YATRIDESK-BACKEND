const ApiError = require('../utils/ApiError');

const validateId = (req, res, next, value) => {
  if (!/^[a-f\d]{24}$/i.test(value)) return next(new ApiError(404, 'Record not found'));
  return next();
};

module.exports = validateId;
