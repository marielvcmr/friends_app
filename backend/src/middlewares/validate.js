function validatePart(part, schema) {
  return (request, response, next) => {
    const result = schema.safeParse(request[part]);

    if (!result.success) {
      return response.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: `Invalid request ${part}`,
          details: result.error.issues.map(issue => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        },
      });
    }

    request.validated ??= {};
    request.validated[part] = result.data;

    if (part === 'body') {
      request.validatedBody = result.data;
    }

    next();
  };
}

export const validateBody = schema => validatePart('body', schema);
export const validateParams = schema => validatePart('params', schema);
export const validateQuery = schema => validatePart('query', schema);