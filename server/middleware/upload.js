const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');

const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const allowedDocTypes   = ['application/pdf', ...allowedImageTypes];

exports.allowedImageTypes = allowedImageTypes;
exports.allowedDocTypes   = allowedDocTypes;

// ─── Build storage dynamically ───────────────────────────────────────────────

const getCloudinaryCredentials = () => ({
  cloudName: String(process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
  apiKey:    String(process.env.CLOUDINARY_API_KEY || '').trim(),
  apiSecret: String(process.env.CLOUDINARY_API_SECRET || '').trim(),
});

const hasValidCloudinaryConfig = () => {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  return Boolean(
    cloudName &&
    apiKey &&
    apiSecret &&
    !cloudName.startsWith('your_') &&
    !apiKey.startsWith('your_') &&
    !apiSecret.startsWith('your_')
  );
};

const buildStorage = (folder) => {
  if (hasValidCloudinaryConfig()) {
    // Cloudinary storage
    const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
    const cloudinary              = require('cloudinary').v2;
    const { CloudinaryStorage }   = require('multer-storage-cloudinary');

    cloudinary.config({
      cloud_name: cloudName,
      api_key:    apiKey,
      api_secret: apiSecret,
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
 * Resolve public URL from an uploaded Multer/Cloudinary file object.
 */
exports.resolveUploadedFileUrl = (file, folder) => {
  if (!file) return '';
  const raw = file.location || file.path || '';
  return /^https?:\/\//i.test(raw) ? raw : `/uploads/${folder}/${file.filename}`;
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
