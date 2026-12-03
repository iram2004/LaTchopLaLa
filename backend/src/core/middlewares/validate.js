import { badRequest } from '../errors.js';

// Usage : validate({ body: zodSchema, query: zodSchema, params: zodSchema })
export const validate = (schemas) => (req, _res, next) => {
  for (const part of ['body', 'query', 'params']) {
    if (!schemas[part]) continue;
    const result = schemas[part].safeParse(req[part]);
    if (!result.success) {
      return next(badRequest('Donnees invalides', result.error.flatten().fieldErrors));
    }
    req[part] = result.data;
  }
  return next();
};
