const request  = require('supertest');
const app      = require('../app');
const User     = require('../models/User');
const Property = require('../models/Property');

// ── Fixtures ─────────────────────────────

const sampleProperty = {
  title:        'Sunrise Apartment',
  description:  'A bright 2 BHK apartment on Ghodbunder Road.',
  propertyType: 'apartment',
  listingType:  'sale',
  price:        7500000,
  locality:     'Ghodbunder Road',
  address:      '12 Test Nagar, Thane West - 400601',
  images:       [{ url: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=400' }]
};

// ── Helpers ───────────────────────────────

async function getAdminToken() {
  await User.create({ name: 'Admin', email: 'admin@test.in', password: 'Test@1234', role: 'admin' });
  const res = await request(app).post('/api/auth/login').send({ email: 'admin@test.in', password: 'Test@1234' });
  return res.body.token;
}

// ─────────────────────────────────────────
describe('GET /api/properties', () => {
// ─────────────────────────────────────────

  beforeEach(async () => {
    await Property.create(sampleProperty);
  });

  it('returns a paginated list with success:true', async () => {
    const res = await request(app).get('/api/properties');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.total).toBeGreaterThan(0);
    expect(res.body.pages).toBeDefined();
  });

  it('filters by listingType=sale', async () => {
    await Property.create({ ...sampleProperty, title: 'Rental Flat', listingType: 'rent', price: 30000 });

    const res = await request(app).get('/api/properties?listingType=sale');
    expect(res.status).toBe(200);
    res.body.data.forEach(p => expect(p.listingType).toBe('sale'));
  });

  it('filters by locality', async () => {
    await Property.create({ ...sampleProperty, title: 'Hiranandani Villa', locality: 'Hiranandani Estate' });

    const res = await request(app).get('/api/properties?locality=Hiranandani+Estate');
    expect(res.status).toBe(200);
    res.body.data.forEach(p => expect(p.locality).toBe('Hiranandani Estate'));
  });

  it('respects pagination params', async () => {
    // Create 3 more to ensure we have > 1 page with limit=1
    await Property.create([
      { ...sampleProperty, title: 'P2' },
      { ...sampleProperty, title: 'P3' }
    ]);

    const res = await request(app).get('/api/properties?page=1&limit=1');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.pages).toBeGreaterThan(1);
  });

  it('only returns active listings', async () => {
    await Property.create({ ...sampleProperty, title: 'Sold Property', status: 'sold' });

    const res = await request(app).get('/api/properties');
    res.body.data.forEach(p => expect(p.status).toBe('active'));
  });
});

// ─────────────────────────────────────────
describe('GET /api/properties/:id', () => {
// ─────────────────────────────────────────

  it('returns full property detail and increments view count', async () => {
    const prop = await Property.create(sampleProperty);

    const res = await request(app).get(`/api/properties/${prop._id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('Sunrise Apartment');
    expect(res.body.data.views).toBe(1);
  });

  it('returns 404 for non-existent id', async () => {
    const fakeId = '507f1f77bcf86cd799439011';
    const res = await request(app).get(`/api/properties/${fakeId}`);
    expect(res.status).toBe(404);
  });
});

// ─────────────────────────────────────────
describe('POST /api/properties', () => {
// ─────────────────────────────────────────

  it('creates a property when admin is authenticated', async () => {
    const token = await getAdminToken();

    const res = await request(app)
      .post('/api/properties')
      .set('Authorization', `Bearer ${token}`)
      .send(sampleProperty);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.title).toBe('Sunrise Apartment');
    expect(res.body.data.agent).toBeDefined();
  });

  it('returns 401 without auth header', async () => {
    const res = await request(app).post('/api/properties').send(sampleProperty);
    expect(res.status).toBe(401);
  });

  it('returns 400 when required fields are missing', async () => {
    const token = await getAdminToken();
    const { title, ...noTitle } = sampleProperty;

    const res = await request(app)
      .post('/api/properties')
      .set('Authorization', `Bearer ${token}`)
      .send(noTitle);

    expect(res.status).toBe(400);
  });
});

// ─────────────────────────────────────────
describe('PUT /api/properties/:id', () => {
// ─────────────────────────────────────────

  it('updates a property as admin', async () => {
    const token = await getAdminToken();
    const prop  = await Property.create(sampleProperty);

    const res = await request(app)
      .put(`/api/properties/${prop._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ price: 8000000 });

    expect(res.status).toBe(200);
    expect(res.body.data.price).toBe(8000000);
  });
});

// ─────────────────────────────────────────
describe('DELETE /api/properties/:id', () => {
// ─────────────────────────────────────────

  it('deletes a property as admin', async () => {
    const token = await getAdminToken();
    const prop  = await Property.create(sampleProperty);

    const res = await request(app)
      .delete(`/api/properties/${prop._id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Confirm it's gone
    const check = await Property.findById(prop._id);
    expect(check).toBeNull();
  });

  it('returns 401 if unauthenticated', async () => {
    const prop = await Property.create(sampleProperty);
    const res  = await request(app).delete(`/api/properties/${prop._id}`);
    expect(res.status).toBe(401);
  });
});
