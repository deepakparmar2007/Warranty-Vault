import 'dotenv/config';
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Document from '../models/Document.js';
import Notification from '../models/Notification.js';
import Product from '../models/Product.js';
import ReminderLog from '../models/ReminderLog.js';
import ReminderPreference from '../models/ReminderPreference.js';
import User from '../models/User.js';

process.env.NODE_ENV = 'test';
process.env.CLIENT_URL = 'http://localhost:5173,https://warranty-vault-two.vercel.app/';
const { app } = await import('../server.js');
const mongoUriConfigured = Boolean(process.env.MONGO_URI?.trim());
const uniqueSuffix = `${Date.now()}_${randomUUID().replace(/-/g, '')}`;
const userAEmail = `qa_user_a_${uniqueSuffix}@test.com`;
const userBEmail = `qa_user_b_${uniqueSuffix}@test.com`;
const testEmails = [userAEmail, userBEmail];
const testPassword = 'QaIntegration123';

let server;

async function removeTestRecords(knownUserIds = []) {
  const users = await User.find({ email: { $in: testEmails } }).select('_id').lean();
  const userIds = [
    ...new Set([...knownUserIds, ...users.map((user) => user._id.toString())]),
  ];

  if (userIds.length > 0) {
    const userFilter = { userId: { $in: userIds } };
    await Promise.all([
      Document.deleteMany(userFilter),
      Product.deleteMany(userFilter),
      Notification.deleteMany(userFilter),
      ReminderLog.deleteMany(userFilter),
      ReminderPreference.deleteMany(userFilter),
    ]);
  }
  await User.deleteMany({ email: { $in: testEmails } });
}

after(async () => {
  if (server?.listening) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
});

test('server trusts Render proxy and supports comma-separated CORS origins', async () => {
  const allowedOrigin = 'https://warranty-vault-two.vercel.app';
  assert.equal(app.get('trust proxy'), 1);
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const preflight = await fetch(`http://127.0.0.1:${server.address().port}/api/products`, {
      method: 'OPTIONS',
      headers: {
        Origin: allowedOrigin,
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'authorization,content-type',
      },
    });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), allowedOrigin);
    assert.equal(preflight.headers.get('access-control-allow-credentials'), 'true');
    assert.match(preflight.headers.get('access-control-allow-headers'), /authorization/i);

    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/health`, {
      headers: { Origin: allowedOrigin },
    });
    assert.equal(response.status, 503);
    assert.equal(response.headers.get('access-control-allow-origin'), allowedOrigin);
    assert.equal(response.headers.get('access-control-allow-credentials'), 'true');
    assert.equal((await response.json()).database, 'disconnected');
    assert.ok(response.headers.has('content-security-policy'));
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test(
  'API integration journeys and cross-user security isolation',
  { skip: mongoUriConfigured ? false : 'MONGO_URI is required for database integration tests.' },
  async (t) => {
    const userIds = [];
    let baseUrl;

    await connectDB();
    assert.equal(mongoose.connection.readyState, 1, 'MongoDB must be connected before API tests start.');

    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    baseUrl = `http://127.0.0.1:${server.address().port}`;

    async function request(path, { method = 'GET', token, body } = {}) {
      const headers = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
      }

      const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const responseText = await response.text();
      let data;
      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        data = responseText;
      }
      return { data, response };
    }

    async function runStep(name, callback) {
      let stepError;
      await t.test(name, async () => {
        try {
          await callback();
        } catch (error) {
          stepError = error;
          throw error;
        }
      });
      if (stepError) {
        throw stepError;
      }
    }

    let tokenA;
    let tokenB;
    let productId;
    let productPurchaseDate;
    let expectedExpiryDate;
    let userAId;
    let userBId;

    try {
      await runStep('1. Health check reports a connected database', async () => {
        const { data, response } = await request('/api/health');
        assert.equal(response.status, 200);
        assert.equal(data.database, 'connected');
      });

      await runStep('2. Registration succeeds and duplicate email is rejected', async () => {
        const registration = await request('/api/auth/register', {
          method: 'POST',
          body: { name: 'QA User A', email: userAEmail, password: testPassword },
        });
        assert.equal(registration.response.status, 201);
        assert.equal(typeof registration.data.token, 'string');
        assert.ok(registration.data.token.length > 0);
        userAId = registration.data.user.id;
        tokenA = registration.data.token;
        userIds.push(userAId);

        const duplicate = await request('/api/auth/register', {
          method: 'POST',
          body: { name: 'QA User A Duplicate', email: userAEmail, password: testPassword },
        });
        assert.equal(duplicate.response.status, 409);
      });

      await runStep('3. Login rejects bad credentials and accepts valid credentials', async () => {
        const rejected = await request('/api/auth/login', {
          method: 'POST',
          body: { email: userAEmail, password: 'WrongPassword123' },
        });
        assert.equal(rejected.response.status, 401);

        const accepted = await request('/api/auth/login', {
          method: 'POST',
          body: { email: userAEmail, password: testPassword },
        });
        assert.equal(accepted.response.status, 200);
        assert.equal(typeof accepted.data.token, 'string');
        tokenA = accepted.data.token;
      });

      await runStep('4. Product creation calculates expiry and expiring status on the server', async () => {
        const purchaseDate = new Date();
        purchaseDate.setUTCHours(12, 0, 0, 0);
        purchaseDate.setUTCDate(purchaseDate.getUTCDate() - 20);
        purchaseDate.setUTCMonth(purchaseDate.getUTCMonth() - 11);
        productPurchaseDate = purchaseDate.toISOString().slice(0, 10);
        const expiryDate = new Date(purchaseDate);
        expiryDate.setUTCMonth(expiryDate.getUTCMonth() + 12);
        expiryDate.setUTCHours(23, 59, 59, 999);
        expectedExpiryDate = expiryDate.toISOString();

        const result = await request('/api/products', {
          method: 'POST',
          token: tokenA,
          body: {
            name: 'QA Integration Laptop',
            category: 'Electronics',
            brand: 'QA Brand',
            seller: 'QA Store',
            purchaseDate: productPurchaseDate,
            purchasePrice: 24999.5,
            invoiceNumber: 'QA-INV-001',
            serialNumber: 'QA-SN-001',
            warrantyDuration: 12,
            warrantyUnit: 'months',
          },
        });

        assert.equal(result.response.status, 201);
        assert.equal(new Date(result.data.product.expiryDate).toISOString(), expectedExpiryDate);
        assert.equal(result.data.product.warrantyStatus.status, 'Expiring Soon');
        productId = result.data.product._id;
      });

      await runStep('5. Dashboard stats and status search include the owned product', async () => {
        const stats = await request('/api/products/stats', { token: tokenA });
        assert.equal(stats.response.status, 200);
        assert.equal(stats.data.totalProducts, 1);
        assert.equal(stats.data.totalAssetValue, 24999.5);

        const query = new URLSearchParams({ status: 'Expiring Soon' });
        const products = await request(`/api/products?${query.toString()}`, { token: tokenA });
        assert.equal(products.response.status, 200);
        assert.equal(products.data.products.length, 1);
        assert.equal(products.data.products[0]._id, productId);
      });

      await runStep('6. User B cannot read, update, or delete User A product', async () => {
        const registration = await request('/api/auth/register', {
          method: 'POST',
          body: { name: 'QA User B', email: userBEmail, password: testPassword },
        });
        assert.equal(registration.response.status, 201);
        userBId = registration.data.user.id;
        tokenB = registration.data.token;
        userIds.push(userBId);

        const getResult = await request(`/api/products/${productId}`, { token: tokenB });
        assert.equal(getResult.response.status, 404);

        const updateResult = await request(`/api/products/${productId}`, {
          method: 'PUT',
          token: tokenB,
          body: { purchasePrice: 1 },
        });
        assert.equal(updateResult.response.status, 404);

        const deleteResult = await request(`/api/products/${productId}`, {
          method: 'DELETE',
          token: tokenB,
        });
        assert.equal(deleteResult.response.status, 404);
      });

      await runStep('7. Reminder run creates one notification and prevents duplicates', async () => {
        const preferences = await request('/api/reminders/preferences', {
          method: 'PUT',
          token: tokenA,
          body: { emailEnabled: false },
        });
        assert.equal(preferences.response.status, 200);

        const firstRun = await request('/api/reminders/run-now', {
          method: 'POST',
          token: tokenA,
          body: {},
        });
        assert.equal(firstRun.response.status, 200);
        assert.equal(firstRun.data.summary.notificationsCreated, 1);

        const secondRun = await request('/api/reminders/run-now', {
          method: 'POST',
          token: tokenA,
          body: {},
        });
        assert.equal(secondRun.response.status, 200);
        assert.equal(secondRun.data.summary.notificationsCreated, 0);

        const notifications = await Notification.countDocuments({ userId: userAId });
        assert.equal(notifications, 1);
      });

      await runStep('8. Product update succeeds and both accounts delete all owned records', async () => {
        const update = await request(`/api/products/${productId}`, {
          method: 'PUT',
          token: tokenA,
          body: { purchasePrice: 27999 },
        });
        assert.equal(update.response.status, 200);
        assert.equal(update.data.product.purchasePrice, 27999);

        const deleteA = await request('/api/auth/account', {
          method: 'DELETE',
          token: tokenA,
          body: { password: testPassword },
        });
        assert.equal(deleteA.response.status, 200);

        const deleteB = await request('/api/auth/account', {
          method: 'DELETE',
          token: tokenB,
          body: { password: testPassword },
        });
        assert.equal(deleteB.response.status, 200);

        assert.equal(await User.countDocuments({ email: { $in: testEmails } }), 0);
        const userFilter = { userId: { $in: userIds } };
        const remainingCounts = await Promise.all([
          Product.countDocuments(userFilter),
          Document.countDocuments(userFilter),
          Notification.countDocuments(userFilter),
          ReminderLog.countDocuments(userFilter),
          ReminderPreference.countDocuments(userFilter),
        ]);
        assert.deepEqual(remainingCounts, [0, 0, 0, 0, 0]);
      });
    } finally {
      await removeTestRecords(userIds);
    }
  },
);
