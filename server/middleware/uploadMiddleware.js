import multer from 'multer';
import path from 'node:path';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const allowedTypesByExtension = new Map([
  ['.pdf', new Set(['application/pdf'])],
  ['.jpg', new Set(['image/jpeg', 'image/jpg'])],
  ['.jpeg', new Set(['image/jpeg', 'image/jpg'])],
  ['.png', new Set(['image/png'])],
]);

class UnsupportedDocumentTypeError extends Error {
  constructor() {
    super('Only PDF, JPG, JPEG, and PNG files are allowed.');
    this.statusCode = 400;
  }
}

const documentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter(_req, file, callback) {
    const extension = path.extname(file.originalname).toLowerCase();
    const allowedMimeTypes = allowedTypesByExtension.get(extension);
    const mimeType = file.mimetype.toLowerCase();

    if (!allowedMimeTypes || !allowedMimeTypes.has(mimeType)) {
      callback(new UnsupportedDocumentTypeError());
      return;
    }

    callback(null, true);
  },
}).single('file');

export function handleDocumentUpload(req, res, next) {
  documentUpload(req, res, (error) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError) {
      const message =
        error.code === 'LIMIT_FILE_SIZE'
          ? 'File size exceeds the 5 MB limit'
          : error.message;
      res.status(400).json({ status: 'error', message });
      return;
    }

    if (error.statusCode === 400) {
      res.status(400).json({ status: 'error', message: error.message });
      return;
    }

    next(error);
  });
}
