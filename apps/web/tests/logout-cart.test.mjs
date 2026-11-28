import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clearLogoutStorage } from '../src/lib/pending-order.ts';

test('logout clears token, saved cart, and pending order keys', () => {
  const data = new Map([
    ['token', 'jwt-token'],
    ['brewlite-cart', JSON.stringify([{ productId: 'p1', quantity: 2 }])],
    ['brewlite-pending-order-id', 'order-1'],
    ['brewlite-pending-order-user-id', 'user-1'],
    ['brewlite-pending-order-cart', '[]'],
    ['unrelated-key', 'keep'],
  ]);
  const storage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };

  let cartReset = false;
  clearLogoutStorage(storage, () => {
    cartReset = true;
    // Simulates Zustand persist writing '[]' before the storage key is removed.
    storage.setItem('brewlite-cart', '[]');
  });

  assert.equal(cartReset, true);
  assert.equal(data.has('token'), false);
  assert.equal(data.has('brewlite-cart'), false);
  assert.equal(data.has('brewlite-pending-order-id'), false);
  assert.equal(data.has('brewlite-pending-order-user-id'), false);
  assert.equal(data.has('brewlite-pending-order-cart'), false);
  assert.equal(data.get('unrelated-key'), 'keep');
});
