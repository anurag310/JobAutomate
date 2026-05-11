import { Request, Response, NextFunction } from 'express';

/**
 * A wrapper to eliminate boilerplate try-catch blocks in Express controllers.
 * Automatically catches any rejected promise and passes it to the next (error) middleware.
 */
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
