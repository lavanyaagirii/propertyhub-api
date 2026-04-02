const mongoose = require('mongoose');

const blogPostSchema = new mongoose.Schema({

  title:   { type: String, required: true, trim: true, maxlength: 200 },
  slug:    { type: String, unique: true },
  excerpt: { type: String, maxlength: 400 },
  content: { type: String, required: true },

  category: {
    type: String,
    enum: ['market-trends', 'buying-guide', 'renting-guide', 'investment', 'legal', 'interior', 'news'],
    default: 'news'
  },

  tags:          [String],
  featuredImage: String,
  author:        { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  status: {
    type: String,
    enum: ['draft', 'published'],
    default: 'draft'
  },

  publishedAt: Date,
  views:       { type: Number, default: 0 }

}, { timestamps: true });

// ── AUTO SLUG FROM TITLE ──
blogPostSchema.pre('save', function(next) {
  if (this.isModified('title') && !this.slug) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .substring(0, 80);
  }
  if (this.isModified('status') && this.status === 'published' && !this.publishedAt) {
    this.publishedAt = new Date();
  }
  next();
});

// ── FULL-TEXT SEARCH ──
blogPostSchema.index({ title: 'text', excerpt: 'text', content: 'text' });

module.exports = mongoose.model('BlogPost', blogPostSchema);
