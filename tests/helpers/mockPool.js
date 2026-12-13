// Replaces pg's Pool with a fake whose query() is a jest mock, so the
// services can be tested without a running PostgreSQL instance.
const mockQuery = jest.fn();

jest.mock('pg', () => ({
  Pool: jest.fn().mockImplementation(() => ({ query: mockQuery })),
}));

const result = (rows = []) => ({ rows, rowCount: rows.length });

module.exports = { mockQuery, result };
