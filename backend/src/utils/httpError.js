/* An error that already knows which HTTP status it should become. */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const badRequest = message => new HttpError(400, message);
export const unauthorized = (message = "Log in first.") => new HttpError(401, message);
export const forbidden = (message = "You can't do that.") => new HttpError(403, message);
export const notFound = (message = "We couldn't find that.") => new HttpError(404, message);
