const createServer = require('../../src/createServer');
const TokenManager = require('../../src/tokenize/TokenManager');

process.env.ACCESS_TOKEN_KEY = 'test-access-key';
process.env.REFRESH_TOKEN_KEY = 'test-refresh-key';
process.env.ACCESS_TOKEN_AGE = '1800';

const fakeServices = () => ({
  collaborationsService: {
    addCollaboration: jest.fn(),
    deleteCollaboration: jest.fn(),
    validateCollaboratorId: jest.fn(),
    verifyCollaborator: jest.fn(),
  },
  songsService: {
    addSong: jest.fn(),
    getSongs: jest.fn(),
    getSongById: jest.fn(),
    getSongByAlbumId: jest.fn(),
    editSongById: jest.fn(),
    deleteSongById: jest.fn(),
  },
  albumsService: {
    addAlbum: jest.fn(),
    getAlbumById: jest.fn(),
    editAlbumById: jest.fn(),
    deleteAlbumById: jest.fn(),
    checkExistedAlbums: jest.fn(),
    verifyAlbumNotLiked: jest.fn(),
    addAlbumLike: jest.fn(),
    deleteAlbumLike: jest.fn(),
    getAlbumLikesById: jest.fn(),
    addAlbumCoverById: jest.fn(),
  },
  authenticationsService: {
    addRefreshToken: jest.fn(),
    verifyRefreshToken: jest.fn(),
    deleteRefreshToken: jest.fn(),
  },
  usersService: {
    addUser: jest.fn(),
    getUserById: jest.fn(),
    getUsersByUsername: jest.fn(),
    verifyUserCredential: jest.fn(),
  },
  playlistsService: {
    addPlaylist: jest.fn(),
    getPlaylists: jest.fn(),
    getPlaylistSongsById: jest.fn(),
    addPlaylistSongById: jest.fn(),
    deletePlaylistById: jest.fn(),
    deletePlaylistSongById: jest.fn(),
    addPlaylistSongActivities: jest.fn(),
    verifyPlaylistOwner: jest.fn(),
    verifyPlaylistAccess: jest.fn(),
  },
  activitiesService: {
    getSongActivitiesById: jest.fn(),
    verifyPlaylistAccess: jest.fn(),
  },
  storageService: { writeFile: jest.fn() },
  producerService: { sendMessage: jest.fn() },
});

const setup = async () => {
  const services = fakeServices();
  const server = await createServer(services);
  return { server, services };
};

const authHeader = (userId = 'user-1') => ({
  authorization: `Bearer ${TokenManager.generateAccessToken({ id: userId })}`,
});

module.exports = { setup, authHeader };
