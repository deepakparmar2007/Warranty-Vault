import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { once } from 'node:events';
import { sanitizeMiddleware } from '../middleware/sanitizeMiddleware.js';

test('recursively strips Mongo operators and dotted keys from body, query, and route params', () => {
  const req = {
    body: {
      name: 'safe',
      $where: 'malicious',
      'profile.name': 'blocked',
      nested: {
        count: 2,
        $gt: 0,
        values: [{ safe: true, $ne: null, 'x.y': 'blocked' }],
      },
    },
    query: {
      status: 'Active',
      $where: 'malicious',
      nested: { '$regex': '.*', 'unsafe.key': true },
    },
    params: { id: 'resource-id' },
  };
  let nextCalled = false;

  sanitizeMiddleware(req, {}, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.deepEqual(req.body, {
    name: 'safe',
    nested: {
      count: 2,
      values: [{ safe: true }],
    },
  });
  assert.deepEqual(req.query, { status: 'Active', nested: {} });

  req.params = {
    id: 'resource-id',
    $where: 'malicious',
    'unsafe.key': true,
    nested: { safe: 1, $ne: 0 },
  };
  assert.deepEqual(req.params, {
    id: 'resource-id',
    nested: { safe: 1 },
  });
});

test('sanitizes Express-parsed query and body data before a route handler', async () => {
  const app = express();
  app.use(express.json());
  app.use(sanitizeMiddleware);
  app.post('/items/:id', (req, res) => {
    res.json({
      body: req.body,
      params: req.params,
      query: req.query,
    });
  });

  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const response = await fetch(
      `http://127.0.0.1:${server.address().port}/items/123?status=Active&%24where=blocked`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ safe: true, $ne: null, nested: { 'unsafe.key': 1 } }),
      },
    );
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      body: { safe: true, nested: {} },
      params: { id: '123' },
      query: { status: 'Active' },
    });
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});
