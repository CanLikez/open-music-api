const { setup } = require('../helpers/testServer');

describe('/songs', () => {
  let server;
  let services;

  beforeEach(async () => {
    ({ server, services } = await setup());
  });

  it('passes the search query to the service', async () => {
    services.songsService.getSongs.mockResolvedValue([{ id: 'song-1', title: 'Fix You', performer: 'Coldplay' }]);

    const res = await server.inject({ method: 'GET', url: '/songs?title=fix&performer=cold' });

    expect(res.statusCode).toBe(200);
    expect(services.songsService.getSongs).toHaveBeenCalledWith({ title: 'fix', performer: 'cold' });
    expect(res.result.data.songs).toHaveLength(1);
  });

  it('creates a song', async () => {
    services.songsService.addSong.mockResolvedValue('song-1');

    const res = await server.inject({
      method: 'POST',
      url: '/songs',
      payload: {
        title: 'Yellow', year: 2000, genre: 'Rock', performer: 'Coldplay',
      },
    });

    expect(res.statusCode).toBe(201);
    expect(res.result.data).toEqual({ songId: 'song-1' });
  });

  it('turns unexpected errors into a 500', async () => {
    const spy = jest.spyOn(console, 'log').mockImplementation(() => {});
    services.songsService.getSongs.mockRejectedValue(new Error('db down'));

    const res = await server.inject({ method: 'GET', url: '/songs' });

    expect(res.statusCode).toBe(500);
    expect(res.result.status).toBe('error');
    spy.mockRestore();
  });
});
