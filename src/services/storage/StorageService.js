const fs = require('fs');
const path = require('path');

class StorageService {
  constructor(folder) {
    this._folder = folder;

    if (!fs.existsSync(folder)) {
      fs.mkdirSync(folder, { recursive: true });
    }
  }

  writeFile(file, meta) {
    const filename = `${Date.now()}-${StorageService.sanitizeFilename(meta.filename)}`;
    const filePath = path.join(this._folder, filename);

    const fileStream = fs.createWriteStream(filePath);

    return new Promise((resolve, reject) => {
      fileStream.on('error', (error) => reject(error));
      file.pipe(fileStream);
      file.on('end', () => resolve(filename));
    });
  }

  // The client controls meta.filename, so strip any directory part
  // (e.g. "../../server.js") and characters that are unsafe in a URL.
  static sanitizeFilename(filename = '') {
    const base = path.basename(String(filename).replace(/\\/g, '/'));
    const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '');
    return cleaned || 'file';
  }
}

module.exports = StorageService;
