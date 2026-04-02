/**
 * Jest global setup/teardown for integration tests.
 * Uses a local test DB (mongodb://127.0.0.1:27017/propertyhub_test).
 * Requires a running local MongoDB instance, or set MONGO_URI_TEST
 * in your environment to point to another instance.
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');

// Provide fallback JWT config for tests (overrides .env if blank)
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_for_jest_only_do_not_use_in_prod';
process.env.JWT_EXPIRE  = '1d';

// ── CONNECT BEFORE TESTS ──
beforeAll(async () => {
  const uri = process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/propertyhub_test';
  await mongoose.connect(uri);
});

// ── WIPE DATA BETWEEN TESTS (isolation) ──
afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

// ── DISCONNECT & DROP DB WHEN DONE ──
afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});
