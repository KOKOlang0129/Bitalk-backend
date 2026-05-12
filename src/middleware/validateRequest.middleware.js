require('dotenv').config();
const { StatusCodes } = require('http-status-codes');

function validateRequest(schema) {
  return async (req, res, next) => {
    try {
      await schema.validateAsync(req.body, { abortEarly: false });
      next();
    } catch (error) {
      console.log(error);
      const errors = error.details.map((err) => ({
        message: err.context?.message || err.message,
        path: err.path,
      }));
      return res.status(StatusCodes.BAD_REQUEST).json({
        status: StatusCodes.BAD_REQUEST,
        message: error.details.map((err) => err.message),
        errors,
      });
    }
  };
}

function validateQuery(schema) {
  return (req, res, next) => {
    const { error } = schema.validate(req.query, {
      abortEarly: false,
    });
    if (error) {
      const errors = error.details.map((err) => ({
        message: err.message,
        path: err.path,
      }));

      return res.status(StatusCodes.BAD_REQUEST).json({
        status: StatusCodes.BAD_REQUEST,
        message: error.details.map((err) => err.message),
        errors,
      });
    }
    next();
  };
}

module.exports = {
  validateRequest,
  validateQuery,
};
