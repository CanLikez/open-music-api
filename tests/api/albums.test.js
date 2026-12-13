const { setup, authHeader } = require('../helpers/testServer');
const NotFoundError = require('../../src/exceptions/NotFoundError');
const InvariantError = require('../../src/exceptions/InvariantError');

describe('/albums', () => {
  let server;
  let services;

  beforeEach(async () => {
    ({ server, services } = await setup());
  });

  it('creates an album', async () => {
    services.albumsService.addAlbum.mockResolvedValue('album-1');

    const res = await server.inject({
      method: 'POST', url: '/albums', payload: { name: 'Parachutes', year: 2000 },
    });

    expect(res.statusCode).toBe(201);
    expect(res.result).toEqual({
      status: 'success',
      message: 'Album berhasil ditambahkan',
      data: { albumId: 'album-1' },
    });
  });

  it('returns 400 for an invalid album', async () => {
    const res = await server.inject({ method: 'POST', url: '/albums', payload: { name: 'x' } });

    expect(res.statusCode).toBe(400);
    expect(res.result.status).toBe('fail');
    expect(services.albumsService.addAlbum).not.toHaveBeenCalled();
  });

  it('returns an album together with its songs', async () => {
    services.albumsService.getAlbumById.mockResolvedValue({ id: 'album-1', name: 'A' });
    services.songsService.getSongByAlbumId.mockResolvedValue([{ id: 'song-1' }]);

    const res = await server.inject({ method: 'GET', url: '/albums/album-1' });

    expect(res.statusCode).toBe(200);
    expect(res.result.data.album).toEqual({ id: 'album-1', name: 'A', songs: [{ id: 'song-1' }] });
  });

  it('returns 404 for an unknown album', async () => {
    services.albumsService.getAlbumById.mockRejectedValue(new NotFoundError('Album tidak ditemukan'));

    const res = await server.inject({ method: 'GET', url: '/albums/nope' });

    expect(res.statusCode).toBe(404);
    expect(res.result).toEqual({ status: 'fail', message: 'Album tidak ditemukan' });
  });

  describe('likes', () => {
    it('needs a token to like', async () => {
      const res = await server.inject({ method: 'POST', url: '/albums/album-1/likes' });
      expect(res.statusCode).toBe(401);
    });

    it('likes an album as the logged-in user', async () => {
      const res = await server.inject({
        method: 'POST', url: '/albums/album-1/likes', headers: authHeader('user-7'),
      });

      expect(res.statusCode).toBe(201);
      expect(services.albumsService.verifyAlbumNotLiked).toHaveBeenCalledWith('album-1', 'user-7');
      expect(services.albumsService.addAlbumLike).toHaveBeenCalledWith('album-1', 'user-7');
    });

    it('returns 400 when liking twice', async () => {
      services.albumsService.verifyAlbumNotLiked.mockRejectedValue(new InvariantError('sudah'));

      const res = await server.inject({
        method: 'POST', url: '/albums/album-1/likes', headers: authHeader(),
      });

      expect(res.statusCode).toBe(400);
      expect(services.albumsService.addAlbumLike).not.toHaveBeenCalled();
    });

    it('marks cached like counts with X-Data-Source', async () => {
      services.albumsService.getAlbumLikesById.mockResolvedValue({ likes: 3, cache: true });

      const res = await server.inject({ method: 'GET', url: '/albums/album-1/likes' });

      expect(res.statusCode).toBe(200);
      expect(res.result.data.likes).toBe(3);
      expect(res.headers['x-data-source']).toBe('cache');
    });

    it('omits X-Data-Source when the count came from the database', async () => {
      services.albumsService.getAlbumLikesById.mockResolvedValue({ likes: 3, cache: false });

      const res = await server.inject({ method: 'GET', url: '/albums/album-1/likes' });

      expect(res.headers['x-data-source']).toBeUndefined();
    });
  });
});
