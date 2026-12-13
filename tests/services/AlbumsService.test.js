const { mockQuery, result } = require('../helpers/mockPool');
const AlbumsService = require('../../src/services/postgres/AlbumsService');
const InvariantError = require('../../src/exceptions/InvariantError');
const NotFoundError = require('../../src/exceptions/NotFoundError');

const createCache = () => ({
  get: jest.fn(),
  set: jest.fn(),
  delete: jest.fn(),
});

describe('AlbumsService', () => {
  let cache;
  let service;

  beforeEach(() => {
    mockQuery.mockReset();
    cache = createCache();
    service = new AlbumsService(cache);
  });

  describe('addAlbum', () => {
    it('returns the new id', async () => {
      mockQuery.mockResolvedValue(result([{ id: 'album-xyz' }]));

      await expect(service.addAlbum({ name: 'A', year: 2020 })).resolves.toBe('album-xyz');
      expect(mockQuery.mock.calls[0][0].values.slice(1)).toEqual(['A', 2020]);
      expect(mockQuery.mock.calls[0][0].values[0]).toMatch(/^album-/);
    });
  });

  describe('getAlbumById', () => {
    it('maps the cover column to coverUrl', async () => {
      mockQuery.mockResolvedValue(result([{
        id: 'album-1', name: 'A', year: 2020, cover: null,
      }]));

      await expect(service.getAlbumById('album-1')).resolves.toEqual({
        id: 'album-1', name: 'A', year: 2020, coverUrl: null,
      });
    });

    it('throws NotFoundError for an unknown id', async () => {
      mockQuery.mockResolvedValue(result([]));
      await expect(service.getAlbumById('nope')).rejects.toThrow(NotFoundError);
    });
  });

  describe('likes', () => {
    it('rejects a second like from the same user', async () => {
      mockQuery.mockResolvedValue(result([{ id: 'like-1' }]));
      await expect(service.verifyAlbumNotLiked('album-1', 'user-1')).rejects.toThrow(InvariantError);
    });

    it('allows a first like', async () => {
      mockQuery.mockResolvedValue(result([]));
      await expect(service.verifyAlbumNotLiked('album-1', 'user-1')).resolves.toBeUndefined();
    });

    it('clears the same cache key that getAlbumLikesById reads', async () => {
      mockQuery.mockResolvedValue(result([{ id: 'like-1' }]));
      cache.get.mockRejectedValue(new Error('miss'));

      await service.addAlbumLike('album-1', 'user-1');
      mockQuery.mockResolvedValue(result([{ count: '1' }]));
      await service.getAlbumLikesById('album-1');

      expect(cache.delete).toHaveBeenCalledWith('likes:album-1');
      expect(cache.get).toHaveBeenCalledWith('likes:album-1');
    });

    it('clears the likes cache when a like is removed', async () => {
      mockQuery.mockResolvedValue(result([{ id: 'like-1' }]));

      await service.deleteAlbumLike('album-1', 'user-1');

      expect(cache.delete).toHaveBeenCalledWith('likes:album-1');
    });

    it('throws NotFoundError when removing a like that does not exist', async () => {
      mockQuery.mockResolvedValue(result([]));

      await expect(service.deleteAlbumLike('album-1', 'user-1')).rejects.toThrow(NotFoundError);
      expect(cache.delete).not.toHaveBeenCalled();
    });

    it('serves the like count from cache when present', async () => {
      cache.get.mockResolvedValue('7');

      await expect(service.getAlbumLikesById('album-1')).resolves.toEqual({ likes: 7, cache: true });
      expect(mockQuery).not.toHaveBeenCalled();
    });

    it('counts in the database on a cache miss and caches the result', async () => {
      cache.get.mockRejectedValue(new Error('Cache tidak ditemukan'));
      mockQuery.mockResolvedValue(result([{ count: '3' }]));

      await expect(service.getAlbumLikesById('album-1')).resolves.toEqual({ likes: 3, cache: false });
      expect(cache.set).toHaveBeenCalledWith('likes:album-1', '3');
    });

    it('returns 0 likes for an album nobody liked', async () => {
      cache.get.mockRejectedValue(new Error('miss'));
      mockQuery.mockResolvedValue(result([{ count: '0' }]));

      await expect(service.getAlbumLikesById('album-1')).resolves.toEqual({ likes: 0, cache: false });
    });
  });
});
