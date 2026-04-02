const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');

const userSchema = new mongoose.Schema({

  name:  { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  phone: String,
  password: {
    type: String,
    required: true,
    minlength: 6,
    select: false  // never returned in queries by default
  },
  role: {
    type: String,
    enum: ['admin', 'agent'],
    default: 'agent'
  },
  avatar:    String,
  isActive:  { type: Boolean, default: true }

}, { timestamps: true });

// ── HASH PASSWORD BEFORE SAVE ──
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// ── COMPARE PASSWORD ──
userSchema.methods.matchPassword = async function(entered) {
  return await bcrypt.compare(entered, this.password);
};

// ── GENERATE JWT TOKEN ──
userSchema.methods.getSignedToken = function() {
  return jwt.sign(
    { id: this._id, role: this.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE }
  );
};

module.exports = mongoose.model('User', userSchema);
