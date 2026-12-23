const multer = require('multer');
const path = require('path');
const fs = require('fs');

const os = require('os');

const defaultUploadsDir = path.join(__dirname, '..', 'uploads');
let uploadsDir = defaultUploadsDir;

// On serverless platforms (e.g. Vercel), the project filesystem is read-only; use /tmp instead.
if (process.env.VERCEL) {
  uploadsDir = path.join(os.tmpdir(), 'palanisammy-uploads');
}

try {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
} catch {
  uploadsDir = path.join(os.tmpdir(), 'palanisammy-uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const base = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 32);
    cb(null, `${base || 'product'}-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];

const fileFilter = (_req, file, cb) => {
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const err = new Error('Only image files (JPG, PNG, WEBP, GIF) are allowed.');
    err.status = 400;
    cb(err, false);
  }
};

const maxMb = Number(process.env.MAX_FILE_SIZE_MB || 5);

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: maxMb * 1024 * 1024,
  },
});

const removeUploadedFile = (relativePath) => {
  if (!relativePath || !relativePath.startsWith('/uploads/')) return;
  const filename = path.basename(relativePath);
  const fullPath = path.join(uploadsDir, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => {});
  }
};

module.exports = { upload, removeUploadedFile, uploadsDir };

