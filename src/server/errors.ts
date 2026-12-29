/** Errors with a stable code and a friendly, LIBO-voiced message safe to show users. */
export class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status = 400,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const Errors = {
  unauthorized: () => new AppError("UNAUTHORIZED", "Please sign in to continue your adventure.", 401),
  forbidden: () => new AppError("FORBIDDEN", "You don't have access to that.", 403),
  notFound: (what = "That") => new AppError("NOT_FOUND", `${what} couldn't be found. It may have wandered off.`, 404),
  rateLimited: () => new AppError("RATE_LIMITED", "Whoa, slow down explorer! Try again in a moment.", 429),
  conflict: (msg: string) => new AppError("CONFLICT", msg, 409),
  invalid: (msg: string, details?: Record<string, unknown>) => new AppError("INVALID", msg, 422, details),
};
