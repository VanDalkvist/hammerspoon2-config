// Local preference contract. The composition supplies the catalog, inventory and storage.
const failure = code => ({ ok: false, code });
const equal = (a, b) => a.length === b.length && a.every((id, i) => id === b[i]);
const uniqueIds = ids => Array.isArray(ids) && ids.every(id => typeof id === 'string' && id.length > 0) && new Set(ids).size === ids.length;

function createOrderPreferences({ catalog, active, read, write }) {
  if (!uniqueIds(catalog) || !uniqueIds(active) || !active.every(id => catalog.includes(id)) || typeof read !== 'function' || typeof write !== 'function') {
    throw new TypeError('Invalid tools order composition');
  }
  const known = [...catalog], inventory = new Set(active);
  function readFull() {
    let value;
    try { value = read(); } catch { return failure('storage_unavailable'); }
    if (value == null) return { ok: true, order: [...known], complete: false };
    if (!uniqueIds(value) || !value.every(id => known.includes(id))) return failure('invalid_preference');
    return { ok: true, order: [...value, ...known.filter(id => !value.includes(id))], complete: value.length === known.length };
  }
  const project = state => state.ok ? { ok: true, order: state.order.filter(id => inventory.has(id)) } : state;
  function save(order) {
    if (!uniqueIds(order) || order.length !== inventory.size || !order.every(id => inventory.has(id))) return failure('invalid_order');
    const prior = readFull();
    if (!prior.ok) return prior;
    let index = 0;
    const next = prior.order.map(id => inventory.has(id) ? order[index++] : id);
    if (prior.complete && equal(next, prior.order)) return project(prior);
    try { write(next); } catch { return failure('storage_unavailable'); }
    const confirmed = readFull();
    if (!confirmed.ok || !confirmed.complete || !equal(confirmed.order, next)) return failure('unconfirmed');
    return project(confirmed);
  }
  return { read: () => project(readFull()), save };
}

function createOrderHandler(preferences) {
  return raw => {
    const invalid = () => JSON.stringify(failure('invalid_request'));
    if (typeof raw !== 'string' || raw.length > 4096) return invalid();
    let request;
    try { request = JSON.parse(raw); } catch { return invalid(); }
    if (!request || typeof request !== 'object' || Array.isArray(request)) return invalid();
    const keys = Object.keys(request);
    if (request.op === 'read' && keys.length === 1) return JSON.stringify(preferences.read());
    if (request.op === 'set' && keys.length === 2 && keys.includes('order')) return JSON.stringify(preferences.save(request.order));
    return invalid();
  };
}
module.exports = { createOrderPreferences, createOrderHandler };
