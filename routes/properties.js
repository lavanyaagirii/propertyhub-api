const express  = require('express');
const router   = express.Router();
const Property = require('../models/Property');
const { protect, adminOnly } = require('../middleware/auth');

// ────────────────────────────────────────
//  GET /api/properties
//  Public — list with filtering, search, pagination
// ────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const {
      listingType,   // sale | rent
      propertyType,  // apartment | villa | house | plot | office | shop
      locality,
      minPrice,
      maxPrice,
      bedrooms,
      minArea,
      maxArea,
      amenities,
      possession,
      furnishing,
      featured,
      search,        // text search
      sort = '-createdAt',
      page  = 1,
      limit = 12
    } = req.query;

    const query = { status: 'active' };

    // Filters
    if (listingType)  query.listingType  = listingType;
    if (propertyType) query.propertyType = propertyType;
    if (locality)     query.locality     = locality;
    if (bedrooms)     query.bedrooms     = Number(bedrooms);
    if (possession)   query.possession   = possession;
    if (furnishing)   query.furnishing   = furnishing;
    if (featured === 'true') query.isFeatured = true;

    // Price range
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    // Area range
    if (minArea || maxArea) {
      query.carpetArea = {};
      if (minArea) query.carpetArea.$gte = Number(minArea);
      if (maxArea) query.carpetArea.$lte = Number(maxArea);
    }

    // Amenities (comma-separated: "gym,pool,parking")
    if (amenities) {
      query.amenities = { $all: amenities.split(',') };
    }

    // Full-text search
    if (search) {
      query.$text = { $search: search };
    }

    // Pagination
    const skip = (Number(page) - 1) * Number(limit);
    const total = await Property.countDocuments(query);

    const properties = await Property
      .find(query)
      .sort(sort)
      .skip(skip)
      .limit(Number(limit))
      .select('-description -amenities') // lighter response for listing page
      .populate('agent', 'name phone');

    res.json({
      success: true,
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
      count: properties.length,
      data: properties
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ────────────────────────────────────────
//  GET /api/properties/:id
//  Public — single property (full details)
// ────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const property = await Property
      .findById(req.params.id)
      .populate('agent', 'name phone email');

    if (!property) {
      return res.status(404).json({ error: 'Property not found' });
    }

    // Increment view counter
    property.views += 1;
    await property.save();

    res.json({ success: true, data: property });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ────────────────────────────────────────
//  POST /api/properties
//  Admin only — create new property
// ────────────────────────────────────────
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    req.body.agent = req.user._id;
    const property = await Property.create(req.body);
    res.status(201).json({ success: true, data: property });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ────────────────────────────────────────
//  PUT /api/properties/:id
//  Admin only — update property
// ────────────────────────────────────────
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const property = await Property.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!property) return res.status(404).json({ error: 'Property not found' });
    res.json({ success: true, data: property });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ────────────────────────────────────────
//  DELETE /api/properties/:id
//  Admin only — delete property
// ────────────────────────────────────────
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const property = await Property.findByIdAndDelete(req.params.id);
    if (!property) return res.status(404).json({ error: 'Property not found' });
    res.json({ success: true, message: 'Property deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
