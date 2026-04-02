const express  = require('express');
const router   = express.Router();
const BlogPost = require('../models/BlogPost');
const { protect, adminOnly } = require('../middleware/auth');

// ────────────────────────────────────────
//  GET /api/blog
//  Public — list published posts
// ────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { category, search, page = 1, limit = 10 } = req.query;
    const query = { status: 'published' };
    if (category) query.category = category;
    if (search)   query.$text = { $search: search };

    const total = await BlogPost.countDocuments(query);
    const posts = await BlogPost
      .find(query)
      .sort('-publishedAt')
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .select('-content')               // omit full body for listing
      .populate('author', 'name');

    res.json({
      success: true,
      total,
      pages: Math.ceil(total / Number(limit)),
      currentPage: Number(page),
      data: posts
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ────────────────────────────────────────
//  GET /api/blog/admin/all
//  Admin — list all posts (includes drafts)
//  Must be declared before /:id to avoid "admin" being treated as an id
// ────────────────────────────────────────
router.get('/admin/all', protect, adminOnly, async (req, res) => {
  try {
    const posts = await BlogPost
      .find()
      .sort('-createdAt')
      .select('-content')
      .populate('author', 'name');
    res.json({ success: true, count: posts.length, data: posts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ────────────────────────────────────────
//  GET /api/blog/:id
//  Public — single published post (increments views)
// ────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const post = await BlogPost
      .findById(req.params.id)
      .populate('author', 'name avatar');

    if (!post || post.status !== 'published') {
      return res.status(404).json({ error: 'Post not found' });
    }

    post.views += 1;
    await post.save();

    res.json({ success: true, data: post });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ────────────────────────────────────────
//  POST /api/blog
//  Admin only — create post
// ────────────────────────────────────────
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    req.body.author = req.user._id;
    const post = await BlogPost.create(req.body);
    res.status(201).json({ success: true, data: post });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ────────────────────────────────────────
//  PUT /api/blog/:id
//  Admin only — update post
// ────────────────────────────────────────
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const post = await BlogPost.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!post) return res.status(404).json({ error: 'Post not found' });
    res.json({ success: true, data: post });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ────────────────────────────────────────
//  DELETE /api/blog/:id
//  Admin only — delete post
// ────────────────────────────────────────
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const post = await BlogPost.findByIdAndDelete(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    res.json({ success: true, message: 'Post deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
