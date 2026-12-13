const { setup, authHeader } = require('../helpers/testServer');
const AuthorizationError = require('../../src/exceptions/AuthorizationError');
const NotFoundError = require('../../src/exceptions/NotFoundError');

describe('/playlists', () => {
  let server;
  let services;

  beforeEach(async () => {
    ({ server, services } = await setup());
  });

  it('creates a playlist owned by the caller', async () => {
    services.playlistsService.addPlaylist.mockResolvedValue('playlist-1');

    const res = await server.inject({
      method: 'POST', url: '/playlists', payload: { name: 'Mix' }, headers: authHeader('user-3'),
    });

    expect(res.statusCode).toBe(201);
    expect(services.playlistsService.addPlaylist).toHaveBeenCalledWith({ name: 'Mix', owner: 'user-3' });
  });

  it('adds a song and records an "add" activity', async () => {
    const res = await server.inject({
      method: 'POST',
      url: '/playlists/playlist-1/songs',
      payload: { songId: 'song-1' },
      headers: authHeader('user-3'),
    });

    expect(res.statusCode).toBe(201);
    expect(services.songsService.getSongById).toHaveBeenCalledWith('song-1');
    expect(services.playlistsService.addPlaylistSongActivities).toHaveBeenCalledWith(
      'playlist-1',
      expect.objectContaining({ songId: 'song-1', userId: 'user-3', action: 'add' }),
    );
  });

  it('returns 403 for a user without access', async () => {
    services.playlistsService.verifyPlaylistAccess.mockRejectedValue(new AuthorizationError('no'));

    const res = await server.inject({
      method: 'GET', url: '/playlists/playlist-1/songs', headers: authHeader(),
    });

    expect(res.statusCode).toBe(403);
    expect(services.playlistsService.getPlaylistSongsById).not.toHaveBeenCalled();
  });

  it('does not log a delete activity when the song was not in the playlist', async () => {
    services.playlistsService.deletePlaylistSongById.mockRejectedValue(new NotFoundError('tidak ada'));

    const res = await server.inject({
      method: 'DELETE',
      url: '/playlists/playlist-1/songs',
      payload: { songId: 'song-1' },
      headers: authHeader(),
    });

    expect(res.statusCode).toBe(404);
    expect(services.playlistsService.addPlaylistSongActivities).not.toHaveBeenCalled();
  });

  it('reports a failed playlist delete instead of answering success', async () => {
    services.playlistsService.deletePlaylistById.mockRejectedValue(new NotFoundError('gagal'));

    const res = await server.inject({
      method: 'DELETE', url: '/playlists/playlist-1', headers: authHeader(),
    });

    expect(res.statusCode).toBe(404);
  });
});

describe('/export/playlists/{playlistId}', () => {
  let server;
  let services;

  beforeEach(async () => {
    ({ server, services } = await setup());
  });

  it('queues the export for the playlist owner', async () => {
    const res = await server.inject({
      method: 'POST',
      url: '/export/playlists/playlist-1',
      payload: { targetEmail: 'ea@example.com' },
      headers: authHeader('user-1'),
    });

    expect(res.statusCode).toBe(201);
    expect(services.playlistsService.verifyPlaylistOwner).toHaveBeenCalledWith('playlist-1', 'user-1');
    expect(services.producerService.sendMessage).toHaveBeenCalledWith(
      'export:playlists',
      JSON.stringify({ playlistId: 'playlist-1', targetEmail: 'ea@example.com' }),
    );
  });

  it('rejects an invalid email before queueing anything', async () => {
    const res = await server.inject({
      method: 'POST',
      url: '/export/playlists/playlist-1',
      payload: { targetEmail: 'nope' },
      headers: authHeader(),
    });

    expect(res.statusCode).toBe(400);
    expect(services.producerService.sendMessage).not.toHaveBeenCalled();
  });
});
