const express    = require('express');
const router     = express.Router();
const cloudinary = require('cloudinary').v2;
const multer     = require('multer');
const { protect, adminOnly } = require('../middleware/auth');

// ── CONFIGURE CLOUDINARY ──
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// ── MULTER: store in memory (send to Cloudinary) ──
const storage = multer.memoryStorage();
const upload  = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  }
});

// ────────────────────────────────────────
//  POST /api/upload/images
//  Admin only — upload 1-10 property images
// ────────────────────────────────────────
router.post('/images', protect, adminOnly, upload.array('images', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No images provided' });
    }

    // Upload all images to Cloudinary in parallel
    const uploadPromises = req.files.map(file => {
      return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'property-hub',
            transformation: [
              { width: 1200, height: 800, crop: 'fill', quality: 'auto' }
            ]
          },
          (error, result) => {
            if (error) reject(error);
            else resolve({ url: result.secure_url, publicId: result.public_id });
          }
        );
        stream.end(file.buffer);
      });
    });

    const uploaded = await Promise.all(uploadPromises);

    res.json({
      success: true,
      count: uploaded.length,
      images: uploaded
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ────────────────────────────────────────
//  DELETE /api/upload/image/:publicId
//  Admin only — delete an image from Cloudinary
// ────────────────────────────────────────
router.delete('/image/:publicId', protect, adminOnly, async (req, res) => {
  try {
    const publicId = decodeURIComponent(req.params.publicId);
    await cloudinary.uploader.destroy(publicId);
    res.json({ success: true, message: 'Image deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
