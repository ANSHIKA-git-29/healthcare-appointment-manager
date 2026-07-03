const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

// Centralised error handler. Every controller uses asyncHandler so thrown
// errors (including ApiError and raw Mongoose errors) land here.
const errorHandler = (err, req, res, next) => {
  let error = err;

  if (!(error instanceof ApiError)) {
    let statusCode = error.statusCode || 500;
    let message = error.message || 'Internal Server Error';

    // Mongoose validation error
    if (error.name === 'ValidationError') {
      statusCode = 400;
      message = Object.values(error.errors).map((e) => e.message).join(', ');
    }
    // Mongoose duplicate key error (also used for our slot double-booking guard)
    if (error.code === 11000) {
      statusCode = 409;
      const field = Object.keys(error.keyPattern || {}).join(', ');
      message = field.includes('slotStart')
        ? 'This slot was just booked by someone else. Please choose another slot.'
        : `Duplicate value for field: ${field}`;
    }
    // Mongoose bad ObjectId
    if (error.name === 'CastError') {
      statusCode = 400;
      message = `Invalid value for field: ${error.path}`;
    }
    // JWT errors
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      statusCode = 401;
      message = 'Invalid or expired authentication token';
    }

    error = new ApiError(statusCode, message, error.errors || []);
  }

  if (error.statusCode >= 500) {
    logger.error(err);
  }

  res.status(error.statusCode).json({
    success: false,
    message: error.message,
    errors: error.errors,
    ...(process.env.NODE_ENV === 'development' ? { stack: err.stack } : {}),
  });
};

const notFound = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.originalUrl}`));
};

module.exports = { errorHandler, notFound };
