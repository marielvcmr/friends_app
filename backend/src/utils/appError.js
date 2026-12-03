export class AppError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function rethrowUserWriteError(error) {
  if (error.code === 11000) {
    throw new AppError(409, 'CONFLICT', 'Username or email is already in use');
  }

  throw error;
}