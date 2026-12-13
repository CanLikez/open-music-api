const InvariantError = require('../../src/exceptions/InvariantError');
const AlbumsValidator = require('../../src/validator/albums');
const SongsValidator = require('../../src/validator/songs');
const UsersValidator = require('../../src/validator/users');
const PlaylistsValidator = require('../../src/validator/playlists');
const CollaborationsValidator = require('../../src/validator/collaborations');
const AuthenticationsValidator = require('../../src/validator/authentications');
const ExportsValidator = require('../../src/validator/exports');
const UploadsValidator = require('../../src/validator/uploads');
const ActivitiesValidator = require('../../src/validator/activities');

describe('AlbumsValidator', () => {
  it('accepts a valid album', () => {
    expect(() => AlbumsValidator.validateAlbumPayload({ name: 'A', year: 2010 })).not.toThrow();
  });

  it('accepts an album from the current year', () => {
    const year = new Date().getFullYear();
    expect(() => AlbumsValidator.validateAlbumPayload({ name: 'A', year })).not.toThrow();
  });

  it.each([
    [{ year: 2010 }],
    [{ name: 'A' }],
    [{ name: 'A', year: 1800 }],
    [{ name: 'A', year: new Date().getFullYear() + 1 }],
    [{ name: 'A', year: 2010.5 }],
  ])('rejects %j', (payload) => {
    expect(() => AlbumsValidator.validateAlbumPayload(payload)).toThrow(InvariantError);
  });
});

describe('SongsValidator', () => {
  const song = {
    title: 'Fix You', year: 2005, genre: 'Rock', performer: 'Coldplay',
  };

  it('accepts required fields only', () => {
    expect(() => SongsValidator.validateSongPayload(song)).not.toThrow();
  });

  it('accepts optional duration and albumId', () => {
    expect(() => SongsValidator.validateSongPayload({ ...song, duration: 295, albumId: 'album-1' }))
      .not.toThrow();
  });

  it.each(['title', 'year', 'genre', 'performer'])('rejects a song without %s', (field) => {
    const payload = { ...song };
    delete payload[field];
    expect(() => SongsValidator.validateSongPayload(payload)).toThrow(InvariantError);
  });
});

describe('UsersValidator', () => {
  it('requires username, password and fullname', () => {
    expect(() => UsersValidator.validateUserPayload({ username: 'a', password: 'b', fullname: 'c' }))
      .not.toThrow();
    expect(() => UsersValidator.validateUserPayload({ username: 'a', password: 'b' }))
      .toThrow(InvariantError);
  });
});

describe('PlaylistsValidator', () => {
  it('validates playlist and playlist-song payloads', () => {
    expect(() => PlaylistsValidator.validatePlaylistsPayload({ name: 'Mix' })).not.toThrow();
    expect(() => PlaylistsValidator.validatePlaylistsPayload({})).toThrow(InvariantError);
    expect(() => PlaylistsValidator.validatePlaylistSongsPayload({ songId: 'song-1' }))
      .not.toThrow();
    expect(() => PlaylistsValidator.validatePlaylistSongsPayload({ songId: 1 }))
      .toThrow(InvariantError);
  });
});

describe('CollaborationsValidator', () => {
  it('requires playlistId and userId', () => {
    expect(() => CollaborationsValidator.validateCollaborationPayload({ playlistId: 'p', userId: 'u' }))
      .not.toThrow();
    expect(() => CollaborationsValidator.validateCollaborationPayload({ playlistId: 'p' }))
      .toThrow(InvariantError);
  });
});

describe('AuthenticationsValidator', () => {
  it('validates login and refresh token payloads', () => {
    expect(() => AuthenticationsValidator.validatePostAuthenticationPayload({ username: 'a', password: 'b' }))
      .not.toThrow();
    expect(() => AuthenticationsValidator.validatePostAuthenticationPayload({ username: 'a' }))
      .toThrow(InvariantError);
    expect(() => AuthenticationsValidator.validatePutAuthenticationPayload({ refreshToken: 't' }))
      .not.toThrow();
    expect(() => AuthenticationsValidator.validateDeleteAuthenticationPayload({}))
      .toThrow(InvariantError);
  });
});

describe('ExportsValidator', () => {
  it('requires a valid target email', () => {
    expect(() => ExportsValidator.validateExportPlaylistsPayload({ targetEmail: 'ea@example.com' }))
      .not.toThrow();
    expect(() => ExportsValidator.validateExportPlaylistsPayload({ targetEmail: 'not-an-email' }))
      .toThrow(InvariantError);
  });
});

describe('UploadsValidator', () => {
  it('accepts image content types and ignores other headers', () => {
    expect(() => UploadsValidator.validateAlbumCovers({
      'content-type': 'image/png',
      'content-disposition': 'form-data',
    })).not.toThrow();
  });

  it('rejects non-image uploads', () => {
    expect(() => UploadsValidator.validateAlbumCovers({ 'content-type': 'text/plain' }))
      .toThrow(InvariantError);
  });
});

describe('ActivitiesValidator', () => {
  it('can be called', () => {
    expect(() => ActivitiesValidator.validateActivityPayload({})).not.toThrow();
  });
});
