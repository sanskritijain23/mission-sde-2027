import { ApiError } from '../utils/ApiError.js';

/**
 * Factory: validate(schema, 'body' | 'query' | 'params') returns Express
 * middleware that parses req[target] against the given Zod schema.
 *
 * On success, req[target] is replaced with the *parsed* (and
 * type-coerced/defaulted) value, so controllers can trust it completely.
 * On failure, throws a 400 ApiError carrying Zod's field-level issues in
 * `details`, formatted the same way for every endpoint in the app.
 *
 * Usage:
 *   router.post('/tasks', validate(createTaskSchema, 'body'), controller.create);
 */
export function validate(schema, target = 'body') {
  return function validationMiddleware(req, res, next) {
    const result = schema.safeParse(req[target]);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || target,
        message: issue.message,
      }));
      return next(ApiError.badRequest('Request validation failed', details));
    }

    req[target] = result.data;
    next();
  };
}
