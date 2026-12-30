(() => {
  const identifiedFields = new Set(['schedule', 'machines', 'wos', 'stock', 'stockWoBomList', 'stockTrash', 'cableCatalog', 'factoryRules', 'staffList']);

  function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function equal(left, right) {
    if (left === right) return true;
    if (Array.isArray(left) && Array.isArray(right)) {
      return left.length === right.length && left.every((value, index) => equal(value, right[index]));
    }
    if (!isObject(left) || !isObject(right)) return false;
    const keys = Object.keys(left);
    return keys.length === Object.keys(right).length && keys.every(key =>
      Object.hasOwn(right, key) && equal(left[key], right[key])
    );
  }

  function copy(value) {
    return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  }

  function changes(before = {}, after = {}) {
    return Object.fromEntries(Object.entries(after)
      .filter(([key, value]) => !equal(before[key], value))
      .map(([key, value]) => [key, { before: copy(before[key]), after: copy(value) }]));
  }

  function mergeObject(server, before, after) {
    if (!isObject(server) || !isObject(before) || !isObject(after)) return after;

    const result = new Map(Object.entries(server));
    for (const key of Object.keys(before)) {
      if (!Object.hasOwn(after, key)) result.delete(key);
    }
    for (const [key, value] of Object.entries(after)) {
      if (!Object.hasOwn(before, key) || !equal(before[key], value)) {
        result.set(key, mergeObject(result.get(key), before[key], value));
      }
    }
    return Object.fromEntries(result);
  }

  function byId(items) {
    if (!Array.isArray(items)) return null;
    const result = new Map();
    for (const item of items) {
      const id = item?.id;
      const validId = (typeof id === 'string' && id.length > 0) || Number.isFinite(id);
      if (!isObject(item) || !validId || result.has(id)) return null;
      result.set(id, item);
    }
    return result;
  }

  function mergeItems(server, before, after) {
    const current = byId(server);
    const previous = byId(before);
    const next = byId(after);
    if (!current || !previous || !next) return after;

    const result = new Map(current);
    for (const id of previous.keys()) {
      if (!next.has(id)) result.delete(id);
    }
    for (const [id, item] of next) {
      if (!previous.has(id)) {
        result.set(id, item);
      } else if (current.has(id) && !equal(previous.get(id), item)) {
        result.set(id, mergeObject(current.get(id), previous.get(id), item));
      }
    }

    let order = [...current.keys()].filter(id => result.has(id));
    const localOrder = [...next.keys()].filter(id => result.has(id));
    const oldOrder = [...previous.keys()].filter(id => next.has(id) && current.has(id));
    const newOrder = localOrder.filter(id => previous.has(id) && current.has(id));

    // Reorder the local items in place, preserving the positions of remote-only items.
    if (!equal(oldOrder, newOrder)) {
      const moved = new Set(newOrder);
      let index = 0;
      order = order.map(id => moved.has(id) ? newOrder[index++] : id);
    }

    // Insert additions before the next surviving local item when there is one.
    const positioned = new Set(order);
    let nextId;
    for (const id of [...localOrder].reverse()) {
      if (!positioned.has(id)) {
        const index = nextId === undefined ? order.length : order.indexOf(nextId);
        order.splice(index, 0, id);
      }
      nextId = id;
    }

    return order.map(id => result.get(id));
  }

  function applyChanges(server = {}, edits = {}) {
    const result = [];
    for (const [key, { before, after }] of Object.entries(edits)) {
      let value = after;
      if (identifiedFields.has(key)) value = mergeItems(server[key], before, after);
      if (key === 'cableRates' || key === 'staffRoster') value = mergeObject(server[key], before, after);
      if (!equal(server[key], value)) result.push([key, copy(value)]);
    }
    return Object.fromEntries(result);
  }

  window.WorkshopSync = { changes, applyChanges };
})();
