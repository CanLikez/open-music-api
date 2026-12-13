const { mockQuery, result } = require('../helpers/mockPool');
const SongsService = require('../../src/services/postgres/SongsService');
const NotFoundError = require('../../src/exceptions/NotFoundError');

describe('SongsService', () => {
  let service;

  beforeEach(() => {
    mockQuery.mockReset();
    mockQuery.mockResolvedValue(result([]));
    service = new SongsService();
  });

  describe('getSongs', () => {
    it('selects every song when no filter is given', async () => {
      await service.getSongs({});

      const [query] = mockQuery.mock.calls[0];
      expect(query.text).toBe('SELECT id, title, performer FROM songs');
      expect(query.values).toEqual([]);
    });

    it('filters by title with a parameterized ILIKE', async () => {
      await service.getSongs({ title: 'fix' });

      const [query] = mockQuery.mock.calls[0];
      expect(query.text).toContain('WHERE title ILIKE $1');
      expect(query.values).toEqual(['%fix%']);
    });

    it('combines title and performer filters', async () => {
      await service.getSongs({ title: 'fix', performer: 'cold' });

      const [query] = mockQuery.mock.calls[0];
      expect(query.text).toContain('title ILIKE $1 AND performer ILIKE $2');
      expect(query.values).toEqual(['%fix%', '%cold%']);
    });

    it('never puts user input in the SQL text', async () => {
      await service.getSongs({ title: "'; DROP TABLE songs; --" });

      expect(mockQuery.mock.calls[0][0].text).not.toContain('DROP');
    });

    it('works when called without arguments', async () => {
      await expect(service.getSongs()).resolves.toEqual([]);
    });
  });

  it('throws NotFoundError for an unknown song', async () => {
    await expect(service.getSongById('song-x')).rejects.toThrow(NotFoundError);
  });

  it('throws NotFoundError when deleting an unknown song', async () => {
    await expect(service.deleteSongById('song-x')).rejects.toThrow(NotFoundError);
  });
});
