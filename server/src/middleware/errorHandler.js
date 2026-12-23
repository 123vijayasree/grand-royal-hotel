export class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function errorHandler(err, _req, res, _next) {
  if (err?.code === 'P2002') {
    const target = err.meta?.target ? ` (${err.meta.target})` : '';
    return res.status(409).json({ error: `A record with that unique value already exists${target}.` });
  }
  if (err?.code === 'P2025') {
    return res.status(404).json({ error: 'The requested record was not found.' });
  }
  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error('[Server Error]', err);
  }
  res.status(statusCode).json({
    error: statusCode >= 500 ? 'An unexpected server error occurred.' : err.message,
  });
}
