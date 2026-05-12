// middleware/upload.middleware.js
const multer = require('multer');
const { StatusCodes } = require('http-status-codes');
const { MAX_FILE_SIZE } = require('../utils/constants');

const validateUploadFileSize = (err, req, res, next) => { 
  if (err) {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(StatusCodes.BAD_REQUEST).json({
          status: StatusCodes.BAD_REQUEST,
          message: `File size should not exceed ${MAX_FILE_SIZE / (1024 * 1024)} MB`,
        });
      }
      return res.status(StatusCodes.BAD_REQUEST).json({
        status: StatusCodes.BAD_REQUEST,
        message: `Multer error: ${err.message}`,
      });
    }

    return res.status(StatusCodes.BAD_REQUEST).json({
      status: StatusCodes.BAD_REQUEST,
      message: err.message || 'File upload error',
    });
  }
  next();
};


module.exports = { validateUploadFileSize };
