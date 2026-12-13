const ClientError = require('../src/exceptions/ClientError');
const InvariantError = require('../src/exceptions/InvariantError');
const NotFoundError = require('../src/exceptions/NotFoundError');
const AuthenticationError = require('../src/exceptions/AuthenticationError');
const AuthorizationError = require('../src/exceptions/AuthorizationError');

describe('custom exceptions', () => {
  it.each([
    [InvariantError, 400, 'InvariantError'],
    [NotFoundError, 404, 'NotFoundError'],
    [AuthenticationError, 401, 'AuthenticationError'],
    [AuthorizationError, 403, 'AuthorizationError'],
  ])('%p carries status %i and is a ClientError', (ErrorClass, statusCode, name) => {
    const error = new ErrorClass('boom');

    expect(error).toBeInstanceOf(ClientError);
    expect(error).toBeInstanceOf(Error);
    expect(error.statusCode).toBe(statusCode);
    expect(error.name).toBe(name);
    expect(error.message).toBe('boom');
  });

  it('defaults ClientError to 400', () => {
    expect(new ClientError('x').statusCode).toBe(400);
  });
});
