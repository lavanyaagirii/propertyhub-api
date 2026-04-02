/**
 * SEED SCRIPT
 * Run once to create your admin account + sample properties.
 *
 * Usage:
 *   node seed.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User     = require('./models/User');
const Property = require('./models/Property');

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // ── CREATE ADMIN ──
    const existing = await User.findOne({ email: 'admin@propertyhub.in' });
    if (!existing) {
      await User.create({
        name:     'Amit Joshi',
        email:    'admin@propertyhub.in',
        password: 'Admin@1234',  // ← CHANGE THIS AFTER FIRST LOGIN
        phone:    '+919833636699',
        role:     'admin'
      });
      console.log('✅ Admin created: admin@propertyhub.in / Admin@1234');
    } else {
      console.log('ℹ️  Admin already exists');
    }

    // ── SAMPLE PROPERTIES ──
    const count = await Property.countDocuments();
    if (count === 0) {
      // Use create() (not insertMany) so pre('save') runs and slugs are generated
      await Property.create([
        {
          title:        'The Hiranandani Residence',
          description:  'Stunning 4 BHK luxury villa in the prestigious Hiranandani Estate township in Thane West.',
          propertyType: 'villa',
          listingType:  'sale',
          price:        28000000,
          priceType:    'total',
          locality:     'Hiranandani Estate',
          address:      'Hiranandani Estate, Thane West - 400607',
          bedrooms:     4,
          bathrooms:    4,
          carpetArea:   3200,
          builtUpArea:  3950,
          parking:      2,
          floor:        'G+3',
          facing:       'East',
          furnishing:   'semi-furnished',
          possession:   'ready',
          builtYear:    2021,
          amenities:    ['parking','swimming-pool','gym','clubhouse','power-backup','security','cctv','lift','garden'],
          images:       [{ url: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=800' }],
          isFeatured:   true,
          isNew:        true,
          reraNumber:   'P51700042345'
        },
        {
          title:        'Ghodbunder Heights',
          description:  '3 BHK premium apartment on Ghodbunder Road with excellent connectivity.',
          propertyType: 'apartment',
          listingType:  'rent',
          price:        55000,
          priceType:    'per_month',
          locality:     'Ghodbunder Road',
          address:      'Ghodbunder Road, Thane West - 400601',
          bedrooms:     3,
          bathrooms:    2,
          carpetArea:   1650,
          parking:      1,
          furnishing:   'semi-furnished',
          possession:   'ready',
          amenities:    ['parking','power-backup','security','lift'],
          images:       [{ url: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800' }],
          isFeatured:   true,
          reraNumber:   'P51700038721'
        }
      ]);
      console.log('✅ Sample properties created');
    } else {
      console.log(`ℹ️  ${count} properties already exist — skipping`);
    }

    console.log('\n🎉 Seed complete! You can now start the server.');
    process.exit(0);

  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
  }
};

run();
