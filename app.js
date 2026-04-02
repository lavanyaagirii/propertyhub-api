/**
 * app.js — Express application (no DB connection, no listen)
 * Imported by server.js (production) and tests.
 */

const express = require('express');
const cors    = require('cors');
const rateLimit = require('express-rate-limit');

const app = express();

// ── MIDDLEWARE ──
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS — allow frontend origins
app.use(cors({
  origin: [
    process.env.FRONTEND_URL,
    'http://localhost:3000',
    'https://propertyhub.vercel.app',
    'https://www.propertyhub.in'
  ],
  credentials: true
}));

// Global rate limit (100 req / 15 min)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Too many requests, please try again later.' }
});
app.use('/api/', limiter);

// Stricter limit for enquiry form (10 req / hr — prevent spam)
const enquiryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: { error: 'Too many enquiries from this IP, please try again after an hour.' }
});

// ── ROUTES ──
app.use('/api/properties', require('./routes/properties'));
app.use('/api/enquiries',  require('./routes/enquiries'));
app.use('/api/auth',       require('./routes/auth'));
app.use('/api/upload',     require('./routes/upload'));
app.use('/api/agents',     require('./routes/agents'));
app.use('/api/blog',       require('./routes/blog'));

// Apply enquiry limiter after route registration
app.use('/api/enquiries', enquiryLimiter);

// Health check
app.get('/', (req, res) => {
  res.json({
    status: 'Property Hub API is running ✅',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// ── 404 HANDLER ──
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.originalUrl} not found` });
});

// ── GLOBAL ERROR HANDLER ──
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(err.statusCode || 500).json({
    error: err.message || 'Internal server error'
  });
});

module.exports = app;
