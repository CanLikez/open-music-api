const TokenManager = require('../src/tokenize/TokenManager');
const InvariantError = require('../src/exceptions/InvariantError');

describe('TokenManager', () => {
  beforeAll(() => {
    process.env.ACCESS_TOKEN_KEY = 'test-access-key';
    process.env.REFRESH_TOKEN_KEY = 'test-refresh-key';
  });

  it('round-trips the payload of a refresh token', () => {
    const token = TokenManager.generateRefreshToken({ id: 'user-1' });
    expect(TokenManager.verifyRefreshToken(token)).toMatchObject({ id: 'user-1' });
  });

  it('rejects an access token used as a refresh token', () => {
    const token = TokenManager.generateAccessToken({ id: 'user-1' });
    expect(() => TokenManager.verifyRefreshToken(token)).toThrow(InvariantError);
  });

  it('rejects garbage', () => {
    expect(() => TokenManager.verifyRefreshToken('not.a.token')).toThrow(InvariantError);
  });
});
