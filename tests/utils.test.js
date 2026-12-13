const { mapDBToAlbums, mapDBToSongs, mapDBToUsers } = require('../src/utils');

describe('database row mappers', () => {
  it('exposes the album cover column as coverUrl', () => {
    const row = {
      id: 'album-1', name: 'Viva la Vida', year: 2008, cover: 'http://x/c.png', extra: 1,
    };

    expect(mapDBToAlbums(row)).toEqual({
      id: 'album-1', name: 'Viva la Vida', year: 2008, coverUrl: 'http://x/c.png',
    });
  });

  it('keeps only song fields', () => {
    const row = {
      id: 's', title: 't', year: 1, genre: 'g', performer: 'p', duration: 2, albumid: 'a', junk: true,
    };

    expect(mapDBToSongs(row)).not.toHaveProperty('junk');
    expect(mapDBToSongs(row)).toMatchObject({ id: 's', albumid: 'a' });
  });

  it('keeps only user fields', () => {
    expect(mapDBToUsers({
      id: 'u', username: 'n', password: 'h', fullname: 'f', other: 0,
    })).toEqual({
      id: 'u', username: 'n', password: 'h', fullname: 'f',
    });
  });
});
