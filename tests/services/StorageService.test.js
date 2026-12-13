const fs = require('fs');
const os = require('os');
const path = require('path');
const { Readable } = require('stream');
const StorageService = require('../../src/services/storage/StorageService');

describe('StorageService', () => {
  let folder;

  beforeEach(() => {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), 'covers-'));
  });

  afterEach(() => {
    fs.rmSync(folder, { recursive: true, force: true });
  });

  it.each([
    ['cover.png', 'cover.png'],
    ['my cover (1).png', 'my_cover__1_.png'],
    ['../../server.js', 'server.js'],
    ['..\\..\\evil.png', 'evil.png'],
    ['.env', 'env'],
    ['', 'file'],
    [undefined, 'file'],
  ])('sanitizes %j to %j', (input, expected) => {
    expect(StorageService.sanitizeFilename(input)).toBe(expected);
  });

  it('writes the upload inside its folder even with a malicious name', async () => {
    const storage = new StorageService(folder);
    const file = Readable.from([Buffer.from('png-bytes')]);

    const filename = await storage.writeFile(file, { filename: '../../escape.png' });
    // give the write stream a moment to flush
    await new Promise((resolve) => { setTimeout(resolve, 20); });

    expect(filename).toMatch(/^\d+-escape\.png$/);
    expect(fs.readFileSync(path.join(folder, filename), 'utf8')).toBe('png-bytes');
  });

  it('creates the folder if it does not exist', () => {
    const nested = path.join(folder, 'a', 'b');
    // eslint-disable-next-line no-new
    new StorageService(nested);
    expect(fs.existsSync(nested)).toBe(true);
  });
});
