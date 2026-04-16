const express = require('express');
const multer = require('multer');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;
const BASE_PATH = process.env.BASE_PATH || '/srv/images';
const PUBLIC_URL = process.env.PUBLIC_URL || 'http://192.168.1.82/images';

app.use(helmet());
app.use(cors());
app.use(express.json());

const ALLOWED_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
};

const MAX_FILE_SIZES = {
  product: 5 * 1024 * 1024,
  brand: 2 * 1024 * 1024,
  company: 2 * 1024 * 1024,
  user: 1 * 1024 * 1024
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const tempFolder = path.join(BASE_PATH, 'temp');
    fs.mkdirSync(tempFolder, { recursive: true });
    cb(null, tempFolder);
  },
  filename: (req, file, cb) => {
    const ext = ALLOWED_TYPES[file.mimetype];
    if (!ext) {
      return cb(new Error('Invalid file type'));
    }

    const timestamp = Date.now();
    const randomString = crypto.randomBytes(8).toString('hex');
    const filename = `${timestamp}-${randomString}.${ext}`;

    cb(null, filename);
  }
});

const fileFilter = (req, file, cb) => {
  if (ALLOWED_TYPES[file.mimetype]) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG and WebP are allowed'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZES.product
  }
});

app.get('/api/images/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    basePath: BASE_PATH,
    publicUrl: PUBLIC_URL
  });
});

app.post('/api/images/upload', upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    const { type, id } = req.body;

    if (!type || !id) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({
        success: false,
        error: 'Missing type or id parameter'
      });
    }

    let folder;
    switch(type) {
      case 'product':
        folder = path.join(BASE_PATH, 'products', id);
        break;
      case 'brand':
        folder = path.join(BASE_PATH, 'brands', id);
        break;
      case 'company':
        folder = path.join(BASE_PATH, 'companies', id);
        break;
      case 'user':
        folder = path.join(BASE_PATH, 'users', id);
        break;
      default:
        fs.unlinkSync(req.file.path);
        return res.status(400).json({
          success: false,
          error: 'Invalid type parameter'
        });
    }

    const maxSize = MAX_FILE_SIZES[type];
    if (maxSize && req.file.size > maxSize) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({
        success: false,
        error: `File too large. Maximum size: ${maxSize / (1024 * 1024)}MB`
      });
    }

    fs.mkdirSync(folder, { recursive: true });

    const newPath = path.join(folder, req.file.filename);
    fs.renameSync(req.file.path, newPath);

    const relativePath = newPath.replace(BASE_PATH, '').replace(/\\/g, '/');
    const publicUrl = `${PUBLIC_URL}${relativePath}`;

    res.json({
      success: true,
      url: publicUrl,
      path: relativePath,
      filename: req.file.filename,
      size: req.file.size,
      mimetype: req.file.mimetype
    });

  } catch (error) {
    console.error('Upload error:', error);

    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({
      success: false,
      error: error.message || 'Internal server error'
    });
  }
});

app.delete('/api/images/delete', express.json(), (req, res) => {
  try {
    const { path: imagePath } = req.body;

    if (!imagePath) {
      return res.status(400).json({
        success: false,
        error: 'Missing path parameter'
      });
    }

    const fullPath = path.join(BASE_PATH, imagePath);

    if (!fullPath.startsWith(BASE_PATH)) {
      return res.status(403).json({
        success: false,
        error: 'Invalid path'
      });
    }

    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({
        success: false,
        error: 'File not found'
      });
    }

    fs.unlinkSync(fullPath);

    res.json({
      success: true,
      message: 'File deleted successfully'
    });

  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Internal server error'
    });
  }
});

app.use((err, req, res, next) => {
  console.error('Error:', err);

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: 'File too large'
      });
    }
    return res.status(400).json({
      success: false,
      error: err.message
    });
  }

  res.status(500).json({
    success: false,
    error: err.message || 'Internal server error'
  });
});

app.listen(PORT, () => {
  console.log(`Image server running on port ${PORT}`);
  console.log(`Base path: ${BASE_PATH}`);
  console.log(`Public URL: ${PUBLIC_URL}`);
});
