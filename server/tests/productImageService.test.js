import test from 'node:test';
import assert from 'node:assert/strict';
import { createProductImageUrlMap } from '../services/productImageService.js';

test('uses the first attached Product Photo for each product', () => {
  const imagekit = {
    url: ({ src, signed, expireSeconds }) =>
      `${src}?signed=${signed}&expires=${expireSeconds}`,
  };
  const imageUrls = createProductImageUrlMap(
    [
      { _id: 'photo-a1', productId: 'product-a', fileUrl: 'https://image.test/first.png' },
      { _id: 'photo-a2', productId: 'product-a', fileUrl: 'https://image.test/second.png' },
      { _id: 'photo-b1', productId: 'product-b', fileUrl: 'https://image.test/other.png' },
    ],
    imagekit,
  );

  assert.equal(
    imageUrls.get('product-a').url,
    'https://image.test/first.png?signed=true&expires=3600',
  );
  assert.equal(
    imageUrls.get('product-b').url,
    'https://image.test/other.png?signed=true&expires=3600',
  );
  assert.equal(imageUrls.get('product-a').documentId, 'photo-a1');
});
