const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');

const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const allowedDocTypes   = ['application/pdf', ...allowedImageTypes];

exports.allowedImageTypes = allowedImageTypes;
exports.allowedDocTypes   = allowedDocTypes;

// ─── Build storage dynamically ───────────────────────────────────────────────

const hasValidCloudinaryConfig = () => {
  const name = String(process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const key = String(process.env.CLOUDINARY_API_KEY || '').trim();
  const secret = String(process.env.CLOUDINARY_API_SECRET || '').trim();
  return (
    name &&
    key &&
    secret &&
    !name.startsWith('your_') &&
    !key.startsWith('your_') &&
    !secret.startsWith('your_')
  );
};

const buildStorage = (folder) => {
  if (hasValidCloudinaryConfig()) {
    // Cloudinary storage
    const cloudinary              = require('cloudinary').v2;
    const { CloudinaryStorage }   = require('multer-storage-cloudinary');

    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key:    process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });

    return new CloudinaryStorage({
      cloudinary,
      params: {
        folder:         `ace/${folder}`,
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'pdf'],
        resource_type:  'auto',
      },
    });
  }

  // Disk storage fallback
  const uploadDir = path.join(__dirname, '..', 'uploads', folder);
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => {
      const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      const mimeToExt = {
        'image/jpeg': '.jpg',
        'image/png': '.png',
        'image/webp': '.webp',
        'image/gif': '.gif',
        'application/pdf': '.pdf',
      };
      const rawExt = path.extname(String(file.originalname || '')).toLowerCase();
      const safeExt = Object.values(mimeToExt).includes(rawExt)
        ? rawExt
        : mimeToExt[file.mimetype] || '.bin';
      cb(null, `${unique}${safeExt}`);
    },
  });
};

const fileFilter = (allowedTypes) => (_req, file, cb) => {
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const err = new Error(`File type ${file.mimetype} is not allowed`);
    err.statusCode = 400;
    cb(err, false);
  }
};

// ─── Exported helpers ────────────────────────────────────────────────────────

/**
 * uploadSingle(fieldName, folder, allowedTypes?)
 */
exports.uploadSingle = (fieldName, folder, allowedTypes = allowedImageTypes) => {
  return multer({
    storage:    buildStorage(folder),
    fileFilter: fileFilter(allowedTypes),
    limits:     { fileSize: 10 * 1024 * 1024 }, // 10 MB
  }).single(fieldName);
};

/**
 * uploadMultiple(fieldName, maxCount, folder, allowedTypes?)
 */
exports.uploadMultiple = (fieldName, maxCount, folder, allowedTypes = allowedImageTypes) => {
  return multer({
    storage:    buildStorage(folder),
    fileFilter: fileFilter(allowedTypes),
    limits:     { fileSize: 10 * 1024 * 1024 },
  }).array(fieldName, maxCount);
};
