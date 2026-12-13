const { mockQuery, result } = require('../helpers/mockPool');
const PlaylistsService = require('../../src/services/postgres/PlaylistsService');
const NotFoundError = require('../../src/exceptions/NotFoundError');
const AuthorizationError = require('../../src/exceptions/AuthorizationError');
const InvariantError = require('../../src/exceptions/InvariantError');

describe('PlaylistsService', () => {
  let collaborations;
  let service;

  beforeEach(() => {
    mockQuery.mockReset();
    collaborations = { verifyCollaborator: jest.fn() };
    service = new PlaylistsService(collaborations);
  });

  describe('verifyPlaylistOwner', () => {
    it('passes for the owner', async () => {
      mockQuery.mockResolvedValue(result([{ id: 'p', owner: 'user-1' }]));
      await expect(service.verifyPlaylistOwner('p', 'user-1')).resolves.toBeUndefined();
    });

    it('throws AuthorizationError for someone else', async () => {
      mockQuery.mockResolvedValue(result([{ id: 'p', owner: 'user-1' }]));
      await expect(service.verifyPlaylistOwner('p', 'user-2')).rejects.toThrow(AuthorizationError);
    });

    it('throws NotFoundError for an unknown playlist', async () => {
      mockQuery.mockResolvedValue(result([]));
      await expect(service.verifyPlaylistOwner('p', 'user-1')).rejects.toThrow(NotFoundError);
    });
  });

  describe('verifyPlaylistAccess', () => {
    it('lets a collaborator in', async () => {
      mockQuery.mockResolvedValue(result([{ id: 'p', owner: 'user-1' }]));
      collaborations.verifyCollaborator.mockResolvedValue();

      await expect(service.verifyPlaylistAccess('p', 'user-2')).resolves.toBeUndefined();
      expect(collaborations.verifyCollaborator).toHaveBeenCalledWith('p', 'user-2');
    });

    it('keeps the AuthorizationError for a stranger', async () => {
      mockQuery.mockResolvedValue(result([{ id: 'p', owner: 'user-1' }]));
      collaborations.verifyCollaborator.mockRejectedValue(new InvariantError('no'));

      await expect(service.verifyPlaylistAccess('p', 'user-3')).rejects.toThrow(AuthorizationError);
    });

    it('does not check collaborators when the playlist is missing', async () => {
      mockQuery.mockResolvedValue(result([]));

      await expect(service.verifyPlaylistAccess('p', 'user-2')).rejects.toThrow(NotFoundError);
      expect(collaborations.verifyCollaborator).not.toHaveBeenCalled();
    });
  });

  describe('deletePlaylistSongById', () => {
    it('succeeds when the song was in the playlist', async () => {
      mockQuery.mockResolvedValue(result([{ id: 'ps-1' }]));
      await expect(service.deletePlaylistSongById('p', 'song-1')).resolves.toBeUndefined();
    });

    it('throws NotFoundError when the song was not in the playlist', async () => {
      mockQuery.mockResolvedValue(result([]));
      await expect(service.deletePlaylistSongById('p', 'song-1')).rejects.toThrow(NotFoundError);
    });
  });

  it('attaches songs to the playlist', async () => {
    mockQuery
      .mockResolvedValueOnce(result([{ id: 'p', name: 'Mix', username: 'ea' }]))
      .mockResolvedValueOnce(result([{ id: 'song-1', title: 't', performer: 'x' }]));

    await expect(service.getPlaylistSongsById('p')).resolves.toEqual({
      id: 'p',
      name: 'Mix',
      username: 'ea',
      songs: [{ id: 'song-1', title: 't', performer: 'x' }],
    });
  });
});
