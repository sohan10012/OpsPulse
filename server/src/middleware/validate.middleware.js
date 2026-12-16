import { AppError } from '../utils/errors.js';

export function validate({ body, query, params } = {}) {
  return (req, _res, next) => {
    try {
      if (params) {
        const result = params.safeParse(req.params);
        if (!result.success) {
          throw new AppError('Invalid path parameters', 400, 'VALIDATION_ERROR', result.error.flatten().fieldErrors);
        }
        req.params = result.data;
      }

      if (query) {
        const result = query.safeParse(req.query);
        if (!result.success) {
          throw new AppError('Invalid query parameters', 400, 'VALIDATION_ERROR', result.error.flatten().fieldErrors);
        }
        req.validatedQuery = result.data;
      }

      if (body) {
        const result = body.safeParse(req.body);
        if (!result.success) {
          throw new AppError('Validation failed', 400, 'VALIDATION_ERROR', result.error.flatten().fieldErrors);
        }
        req.body = result.data;
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}
