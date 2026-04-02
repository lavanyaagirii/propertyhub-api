const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema({

  // ── BASIC INFO ──
  title: {
    type: String,
    required: [true, 'Property title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Description is required']
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true
  },

  // ── TYPE & STATUS ──
  propertyType: {
    type: String,
    enum: ['apartment', 'villa', 'house', 'plot', 'office', 'shop'],
    required: true
  },
  listingType: {
    type: String,
    enum: ['sale', 'rent'],
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'sold', 'rented', 'draft'],
    default: 'active'
  },
  isFeatured: { type: Boolean, default: false },
  isNew:      { type: Boolean, default: false },

  // ── PRICE ──
  price: {
    type: Number,
    required: [true, 'Price is required']
  },
  priceType: {
    type: String,
    enum: ['total', 'per_month', 'per_sqft'],
    default: 'total'
  },
  priceLabel: String, // e.g. "₹2.8 Crore" - auto-generated

  // ── LOCATION ──
  locality: {
    type: String,
    required: true,
    enum: [
      'Ghodbunder Road', 'Hiranandani Estate', 'Majiwada',
      'Thane West', 'Thane East', 'LBS Marg',
      'Kolshet Road', 'Pokhran Road', 'Thane-Belapur Road',
      'Hiranandani Meadows', 'Vasant Vihar', 'Other'
    ]
  },
  address: { type: String, required: true },
  pincode: String,
  mapLink: String, // Google Maps URL

  // ── SPECS ──
  bedrooms:  { type: Number },      // null for commercial
  bathrooms: { type: Number },
  carpetArea: { type: Number },     // in sq.ft
  builtUpArea: { type: Number },
  parking:   { type: Number, default: 0 },
  floor:     String,                // e.g. "5/18"
  facing:    {
    type: String,
    enum: ['East', 'West', 'North', 'South', 'North-East', 'North-West', 'South-East', 'South-West']
  },
  furnishing: {
    type: String,
    enum: ['unfurnished', 'semi-furnished', 'fully-furnished']
  },
  possession: {
    type: String,
    enum: ['ready', 'under-construction', 'new-launch'],
    default: 'ready'
  },
  builtYear: Number,
  ownership: {
    type: String,
    enum: ['freehold', 'leasehold'],
    default: 'freehold'
  },

  // ── AMENITIES ──
  amenities: [{
    type: String,
    enum: [
      'parking', 'swimming-pool', 'gym', 'clubhouse',
      'power-backup', 'security', 'cctv', 'lift',
      'garden', 'jogging-track', 'childrens-play',
      'water-24x7', 'internet', 'waste-management'
    ]
  }],

  // ── IMAGES ──
  images: [{
    url:       { type: String, required: true },
    publicId:  String,  // Cloudinary public_id for deletion
    caption:   String
  }],
  thumbnailUrl: String,

  // ── LEGAL ──
  reraNumber: String,

  // ── META ──
  agent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  views:    { type: Number, default: 0 },
  enquiries: { type: Number, default: 0 }

}, {
  timestamps: true  // adds createdAt and updatedAt automatically
});

// ── AUTO-GENERATE SLUG ──
propertySchema.pre('save', function(next) {
  if (this.isModified('title') || !this.slug) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim()
      + '-' + Date.now();
  }
  next();
});

// ── TEXT SEARCH INDEX ──
propertySchema.index({
  title: 'text',
  description: 'text',
  locality: 'text',
  address: 'text'
});

module.exports = mongoose.model('Property', propertySchema);
