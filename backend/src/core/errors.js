// Format d'erreur unique : { code, message, details }
export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (message = 'Requete invalide', details) =>
  new AppError(400, 'BAD_REQUEST', message, details);
export const unauthorized = (message = 'Non authentifie') =>
  new AppError(401, 'UNAUTHORIZED', message);
export const forbidden = (message = 'Acces refuse') => new AppError(403, 'FORBIDDEN', message);
export const notFound = (message = 'Ressource introuvable') =>
  new AppError(404, 'NOT_FOUND', message);
export const conflict = (message = 'Conflit', details) =>
  new AppError(409, 'CONFLICT', message, details);
