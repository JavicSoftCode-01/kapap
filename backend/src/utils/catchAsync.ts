import { Request, Response, NextFunction } from 'express';
import { handleApiError } from './errorHandler';

export const catchAsync = (fn: (req: Request | any, res: Response, next: NextFunction) => Promise<any>) => {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch((err) => handleApiError(err, req, res));
  };
};
