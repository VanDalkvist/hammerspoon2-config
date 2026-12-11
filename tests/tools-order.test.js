const test = require('node:test');
const assert = require('node:assert/strict');
const { createOrderPreferences, createOrderHandler } = require('../modules/tools-order/index.js');
const catalog = ['vpn', 'pm2', 'brave', 'ssd', 'ram'];
function fixture(value, active = catalog) {
  let stored = value, writes = 0;
  const port = { read: () => stored, write: next => { writes++; stored = [...next]; } };
  return { port, open: () => createOrderPreferences({ catalog, active, ...port }), stored: () => stored, writes: () => writes };
}
test('first open uses declared left-to-right order', () => {
  const f = fixture(undefined);
  assert.deepEqual(f.open().read(), { ok: true, order: catalog });
  assert.equal(f.writes(), 0);
});
test('a reordered list survives a new service instance', () => {
  const f = fixture(undefined);
  const order = ['ram', 'vpn', 'pm2', 'brave', 'ssd'];
  assert.deepEqual(f.open().save(order), { ok: true, order });
  assert.deepEqual(f.stored(), order);
  assert.deepEqual(f.open().read(), { ok: true, order });
});
test('absent tools retain their saved slots; newly known tools append', () => {
  const f = fixture(['ram', 'vpn', 'pm2', 'ssd'], ['ram', 'pm2', 'ssd', 'brave']);
  assert.deepEqual(f.open().read().order, ['ram', 'pm2', 'ssd', 'brave']);
  const order = ['brave', 'ssd', 'pm2', 'ram'];
  assert.deepEqual(f.open().save(order), { ok: true, order });
  assert.deepEqual(f.stored(), ['brave', 'vpn', 'ssd', 'pm2', 'ram']);
  const full = createOrderPreferences({ catalog, active: catalog, ...f.port });
  assert.deepEqual(full.read().order, f.stored());
});
test('invalid input never writes or replaces a saved preference', () => {
  const f = fixture(catalog);
  for (const order of [[], ['ram','ram','pm2','brave','ssd'], ['vpn','pm2','brave','ssd','other'], 'ram']) {
    assert.deepEqual(f.open().save(order), { ok: false, code: 'invalid_order' });
  }
  assert.equal(f.writes(), 0);
  assert.deepEqual(f.stored(), catalog);
});
test('corrupt saved values fail explicitly and are preserved', () => {
  for (const value of ['bad', ['ram','ram'], ['foreign']]) {
    const f = fixture(value);
    assert.deepEqual(f.open().read(), { ok: false, code: 'invalid_preference' });
    assert.deepEqual(f.open().save(catalog), { ok: false, code: 'invalid_preference' });
    assert.equal(f.writes(), 0);
  }
});
test('write failure and missing readback are distinct', () => {
  const base = { catalog, active: catalog, read: () => catalog };
  const order = [...catalog].reverse();
  assert.deepEqual(createOrderPreferences({ ...base, write() { throw Error('unavailable'); } }).save(order), { ok: false, code: 'storage_unavailable' });
  assert.deepEqual(createOrderPreferences({ ...base, write() {} }).save(order), { ok: false, code: 'unconfirmed' });
});
test('repeat of confirmed order performs no redundant write', () => {
  const f = fixture(catalog);
  assert.deepEqual(f.open().save(catalog), { ok: true, order: catalog });
  assert.equal(f.writes(), 0);
});
test('native message contract accepts only fixed operations and complete active permutations', () => {
  const f = fixture(undefined);
  const handle = createOrderHandler(f.open());
  const send = value => JSON.parse(handle(JSON.stringify(value)));
  assert.deepEqual(send({ op: 'read' }), { ok: true, order: catalog });
  for (const value of [{ op: 'reload' }, { op: 'read', key: 'other' }, { op: 'set', order: catalog, key: 'other' }, null]) {
    assert.deepEqual(send(value), { ok: false, code: 'invalid_request' });
  }
  assert.deepEqual(JSON.parse(handle('x'.repeat(4097))), { ok: false, code: 'invalid_request' });
  const order = [...catalog].reverse();
  assert.deepEqual(send({ op: 'set', order }), { ok: true, order });
  assert.deepEqual(f.stored(), order);
});
test('partial stored readback cannot falsely confirm a complete save', () => {
  let value;
  const preferences = createOrderPreferences({ catalog, active: catalog, read: () => value, write: next => { value = next.slice(0, -1); } });
  assert.deepEqual(preferences.save(catalog), { ok: false, code: 'unconfirmed' });
});
