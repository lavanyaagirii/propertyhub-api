const mongoose = require('mongoose');

const enquirySchema = new mongoose.Schema({

  // Who enquired
  name:    { type: String, required: true, trim: true },
  phone:   { type: String, required: true },
  email:   { type: String, required: true, lowercase: true },
  userType: {
    type: String,
    enum: ['buyer', 'investor', 'tenant', 'agent', 'other'],
    default: 'buyer'
  },

  // What they want
  message:  String,
  property: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property'
    // null = general enquiry (not about a specific property)
  },
  interestedIn: String,   // property title if no ref
  budget:       String,
  locality:     String,

  // Status tracking
  status: {
    type: String,
    enum: ['new', 'contacted', 'follow-up', 'site-visit', 'closed', 'lost'],
    default: 'new'
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  notes: String,          // admin internal notes

  // Source tracking
  source: {
    type: String,
    enum: ['website', 'whatsapp', 'phone', 'walk-in', 'referral'],
    default: 'website'
  }

}, { timestamps: true });

module.exports = mongoose.model('Enquiry', enquirySchema);
