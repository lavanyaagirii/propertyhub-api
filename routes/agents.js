const express = require('express');
const router  = express.Router();
const User    = require('../models/User');
const { protect, adminOnly } = require('../middleware/auth');

// ────────────────────────────────────────
//  GET /api/agents
//  Admin only — list all agents
// ────────────────────────────────────────
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const agents = await User
      .find({ role: 'agent' })
      .select('-password')
      .sort('name');
    res.json({ success: true, count: agents.length, data: agents });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ────────────────────────────────────────
//  PUT /api/agents/:id
//  Admin only — update agent profile
// ────────────────────────────────────────
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const { name, phone, avatar, isActive } = req.body;
    const agent = await User.findByIdAndUpdate(
      req.params.id,
      { name, phone, avatar, isActive },
      { new: true, runValidators: true }
    ).select('-password');

    if (!agent) return res.status(404).json({ error: 'Agent not found' });
    res.json({ success: true, data: agent });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ────────────────────────────────────────
//  DELETE /api/agents/:id
//  Admin only — soft-deactivate agent
// ────────────────────────────────────────
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const agent = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    ).select('-password');

    if (!agent) return res.status(404).json({ error: 'Agent not found' });
    res.json({ success: true, message: 'Agent deactivated', data: agent });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
