import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyTransaction, mergeTransactions, groupRows} from '../src/index.js';
import {createBlockDatasource, createDetailLoader, createGroupDatasource, createPivotDatasource, createTreeDatasource} from '../src/datasource.js';
import {connectLiveUpdates} from '../src/live.js';
import {createSparseLayout, createSizedLayout} from '../src/row-layout.js';

const tick = async (turns = 4) => {for (let i = 0; i < turns; i++) await new Promise(resolve => setImmediate(resolve));};
function deferred() {let resolve, reject; const promise = new Promise((a, b) => {resolve = a; reject = b;}); return {promise, resolve, reject};}
const getRowId = row => row.id;
/** A small server: rows can be changed, and every request is recorded. */
function createServer(count = 10) {
  const server = {rows: Array.from({length: count}, (_, id) => ({id, value: id, version: 1})), calls: []};
  server.load = async ({startRow, endRow}) => {server.calls.push(startRow); return {rows: server.rows.slice(startRow, endRow), rowCount: server.rows.length};};
  return server;
}

test('transactions: patch keeps other fields, upsert adds or updates, addIndex places new rows', () => {
  const rows = [{id: 1, a: 1, b: 1}, {id: 2, a: 2, b: 2}];
  assert.deepEqual(applyTransaction(rows, getRowId, {patch: [{id: 1, changes: {b: 9}}], upsert: [{id: 2, a: 0}, {id: 3, a: 3}], add: [{id: 4}], addIndex: 0}),
    [{id: 4}, {id: 1, a: 1, b: 9}, {id: 2, a: 0}, {id: 3, a: 3}]);
  assert.deepEqual(rows[0], {id: 1, a: 1, b: 1});
  assert.throws(() => applyTransaction(rows, getRowId, {patch: [{id: 7, changes: {}}]}), /Unknown patch ID/);
  assert.throws(() => applyTransaction(rows, getRowId, {add: [{id: 5}, {id: 5}]}), /Duplicate row ID/);
  assert.throws(() => applyTransaction(rows, getRowId, {add: [{id: 5}], addIndex: -1}), RangeError);
});

test('merged transactions have the same outcome as applying them one by one', () => {
  let seed = 7;
  const random = limit => {seed = (seed * 48271) % 2147483647; return seed % limit;};
  for (let round = 0; round < 300; round++) {
    const start = [0, 1, 2, 3].map(id => ({id, a: 0, b: 0}));
    let expected = start;
    const list = [];
    for (let step = 0; step < 6; step++) {
      const id = random(6), known = expected.some(row => row.id === id), kind = known ? ['update', 'patch', 'upsert', 'remove'][random(4)] : ['add', 'upsert'][random(2)];
      const value = round * 10 + step, transaction = kind === 'remove' ? {remove: [id]} : kind === 'patch' ? {patch: [{id, changes: {[random(2) ? 'a' : 'b']: value}}]} : {[kind]: [{id, a: value, b: value}]};
      list.push(transaction); expected = applyTransaction(expected, getRowId, transaction);
    }
    const byId = rows => [...rows].sort((a, b) => a.id - b.id);
    assert.deepEqual(byId(applyTransaction(start, getRowId, mergeTransactions(list, getRowId))), byId(expected));
  }
  assert.deepEqual(mergeTransactions([{remove: [1]}, {update: [{id: 1}]}, {patch: [{id: 1, changes: {a: 1}}]}], getRowId), {add: [], update: [], patch: [], upsert: [], remove: [1]});
});

test('live updates change cached rows; added and removed rows cause a refresh', async () => {
  const server = createServer(), source = createBlockDatasource({load: server.load, blockSize: 5, getRowId});
  await source.getRows(0, 10);
  assert.deepEqual(source.applyTransaction({update: [{id: 1, value: 'new'}], patch: [{id: 7, changes: {value: 'p'}}, {id: 99, changes: {}}]}), {updated: 2, refreshed: false});
  assert.equal(source.peekRow(1).value, 'new');
  assert.deepEqual(source.peekRow(7), {id: 7, value: 'p', version: 1});
  assert.deepEqual(source.findRow(7).index, 7);
  server.rows = server.rows.filter(row => row.id !== 0);
  assert.equal(source.applyTransaction({remove: [0]}).refreshed, true);
  assert.equal(source.peekRow(0).id, 0, 'old rows stay until the new ones arrive');
  assert.equal(source.getCacheStats().staleBlocks, 2);
  assert.deepEqual((await source.getRows(0, 9)).map(getRowId), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(source.getSnapshot().rowCount, 9);
  source.dispose();
  assert.throws(() => createBlockDatasource({load: server.load}).applyTransaction({}), /getRowId/);
});

test('a message that arrives during a load is not overwritten by the older answer', async () => {
  const job = deferred(), source = createBlockDatasource({load: () => job.promise, blockSize: 5, getRowId});
  const request = source.getBlock(0);
  await tick();
  source.applyTransaction({patch: [{id: 0, changes: {value: 'live'}}]});
  job.resolve({rows: [{id: 0, value: 'old'}], rowCount: 1});
  assert.equal((await request).rows[0].value, 'live');
  source.dispose();
});

test('getRowVersion ignores messages that arrive in the wrong order', async () => {
  const server = createServer(1), source = createBlockDatasource({load: server.load, blockSize: 5, getRowId, getRowVersion: row => row.version});
  await source.getBlock(0);
  source.applyTransaction({update: [{id: 0, value: 'third', version: 3}]});
  source.applyTransaction({update: [{id: 0, value: 'second', version: 2}]});
  assert.equal(source.peekRow(0).value, 'third');
  source.dispose();
});

test('refresh during a load asks again, and the waiting caller gets the newer rows', async () => {
  const jobs = [], source = createBlockDatasource({blockSize: 5, load: () => {const job = deferred(); jobs.push(job); return job.promise;}});
  const request = source.getBlock(0);
  await tick();
  source.refresh();
  jobs[0].resolve({rows: ['old'], rowCount: 1}); await tick();
  assert.equal(source.peekRow(0), 'old');
  assert.equal(jobs.length, 2);
  jobs[1].resolve({rows: ['new'], rowCount: 1});
  assert.deepEqual((await request).rows, ['new']);
  await tick();
  assert.equal(source.getSnapshot().loading, 0);
  assert.equal(source.getCacheStats().staleBlocks, 0);
  source.dispose();
});

test('refresh of a range, maxAge and a growing row count mark only what is out of date', async t => {
  t.mock.timers.enable({apis: ['Date'], now: 1000});
  const server = createServer(7), source = createBlockDatasource({load: server.load, blockSize: 5, maxAge: 500});
  await source.getRows(0, 7);
  source.refresh({startRow: 5, endRow: 6});
  await source.getRows(0, 7);
  assert.deepEqual(server.calls, [0, 5, 5]);
  t.mock.timers.tick(499); await source.getBlock(0); assert.equal(server.calls.length, 3);
  t.mock.timers.tick(1); await source.getBlock(0); assert.equal(server.calls.length, 4);
  server.rows.push({id: 7}, {id: 8});
  source.refresh({startRow: 0, endRow: 5}); await source.getBlock(0);
  assert.equal(source.getSnapshot().rowCount, 9);
  assert.equal((await source.getRows(5, 9)).length, 4);
  source.dispose();
  assert.throws(() => createBlockDatasource({load: server.load, maxAge: 0}), RangeError);
});

test('prefetch follows the scroll direction, spares visible blocks and fails silently', async () => {
  const server = createServer(100), source = createBlockDatasource({load: server.load, blockSize: 5, maxBlocks: 3, prefetchBlocks: 1});
  await source.getRows(20, 25); await tick();
  assert.deepEqual(server.calls, [20, 25]);
  await source.getRows(15, 20); await tick();
  assert.deepEqual(server.calls, [20, 25, 15, 10]);
  await source.getRows(0, 15); await tick();
  assert.deepEqual(server.calls.slice(4), [0, 5], 'no room left to load ahead');
  source.dispose();
  const failing = createBlockDatasource({blockSize: 1, prefetchBlocks: 1, load: async ({startRow}) => {if (startRow) throw new Error('later'); return {rows: [0], rowCount: 2};}});
  await failing.getRows(0, 1); await tick();
  assert.equal(failing.getSnapshot().error, null);
  await assert.rejects(failing.getRows(1, 2), /later/);
  assert.match(failing.getSnapshot().error.message, /later/);
  failing.dispose();
});

test('optimistic updates roll back alone, keeping live updates and later edits', async () => {
  const server = createServer(3), source = createBlockDatasource({load: server.load, blockSize: 5, getRowId});
  await source.getBlock(0);
  const before = source.peekRow(1);
  const first = source.optimisticUpdate([{id: 1, change: row => ({...row, value: 'first'})}]);
  const second = source.optimisticUpdate([{id: 1, change: row => ({...row, note: 'second'})}]);
  assert.deepEqual(source.peekRow(1), {...before, value: 'first', note: 'second'});
  assert.equal(source.peekRow(1), source.peekRow(1), 'the same object until something changes');
  source.applyTransaction({patch: [{id: 1, changes: {version: 2}}]});
  first.rollback(); first.rollback();
  assert.deepEqual(source.peekRow(1), {id: 1, value: 1, version: 2, note: 'second'});
  second.commit([{id: 1, value: 1, version: 3, note: 'saved'}]);
  assert.deepEqual(source.peekRow(1), {id: 1, value: 1, version: 3, note: 'saved'});
  assert.deepEqual((await source.getRows(1, 2))[0].note, 'saved');
  source.dispose();
  second.rollback();
});

test('a confirmed edit survives a load that started before it was saved', async () => {
  const jobs = [], source = createBlockDatasource({blockSize: 5, getRowId, load: () => {const job = deferred(); jobs.push(job); return job.promise;}});
  const first = source.getBlock(0); await tick(); jobs[0].resolve({rows: [{id: 0, value: 'old'}], rowCount: 1}); await first;
  const draft = source.optimisticUpdate([{id: 0, change: row => ({...row, value: 'mine'})}]);
  source.refresh(); const again = source.getBlock(0); await tick();
  draft.commit();
  jobs[1].resolve({rows: [{id: 0, value: 'old'}], rowCount: 1}); await again;
  assert.equal(source.peekRow(0).value, 'mine');
  source.dispose();
});

const treeRows = {null: ['a', 'b', 'c'], a: ['a1', 'a2'], a1: ['a1x'], b: []};
function createTree(options = {}) {
  const calls = [], data = structuredClone(treeRows);
  const source = createTreeDatasource({getRowId, hasChildren: row => row.id in data, blockSize: 2, ...options,
    load: async ({parentId, parent, path, level, startRow, endRow, query}) => {
      calls.push({parentId, parent: parent?.id, path, level, startRow, query});
      const list = data[parentId]; return {rows: list.slice(startRow, endRow).map(id => ({id})), rowCount: list.length};
    }});
  const show = () => Array.from({length: source.getSnapshot().rowCount}, (_, index) => {const entry = source.getEntryAt(index); return '.'.repeat(entry.depth) + (entry.type === 'loading' ? '?' : entry.id);});
  return {source, calls, data, show};
}

test('a remote tree loads a branch when it opens and only the blocks in view', async () => {
  const {source, calls, show} = createTree();
  assert.deepEqual(show(), ['?']);
  source.setViewport({start: 0, end: 2}); await tick();
  assert.deepEqual(show(), ['a', 'b', '?']);
  assert.deepEqual(calls.map(call => call.startRow), [0]);
  source.setViewport({start: 0, end: 20}); await tick();
  source.setExpandedIds(['a', 'a1', 'b']); await tick();
  assert.deepEqual(show(), ['a', '.a1', '..a1x', '.a2', 'b', 'c']);
  assert.deepEqual(calls.at(-1), {parentId: 'a1', parent: 'a1', path: ['a', 'a1'], level: 2, startRow: 0, query: {}});
  assert.equal(source.getEntryAt(0).treeChildren, true); assert.equal(source.getEntryAt(5).treeChildren, false);
  assert.equal(source.getEntryAt(6), undefined);
  const count = calls.length;
  source.setExpandedIds(['a1']); await tick(); assert.deepEqual(show(), ['a', 'b', 'c']);
  source.setExpandedIds(['a', 'a1']); await tick();
  assert.deepEqual(show(), ['a', '.a1', '..a1x', '.a2', 'b', 'c']);
  assert.equal(calls.length, count, 'closed branches come from the cache');
  source.dispose(); assert.equal(source.getSnapshot().disposed, true);
});

test('a remote tree refreshes one branch, also an empty one, and starts over on reset', async () => {
  const {source, calls, data, show} = createTree({expandedIds: ['b']});
  source.setViewport({start: 0, end: 20}); await tick();
  assert.deepEqual(show(), ['a', 'b', 'c']);
  data.b.push('b1'); calls.length = 0;
  source.refresh({parentId: 'b'}); await tick();
  assert.deepEqual(show(), ['a', 'b', '.b1', 'c']);
  assert.deepEqual(calls.map(call => call.parentId), ['b']);
  data[null].unshift('z');
  assert.equal(source.applyTransaction({add: [{id: 'z'}]}).refreshed, true); await tick(8);
  assert.deepEqual(show(), ['z', 'a', 'b', '.b1', 'c'], 'open rows are followed to their new place');
  source.reset({sort: 'name'}); await tick();
  assert.deepEqual(calls.at(-1).query, {sort: 'name'});
  assert.deepEqual(show(), ['z', 'a', 'b', '.b1', 'c']);
  source.dispose();
});

test('a failed branch waits for retry and is not asked again and again', async () => {
  let fail = true, calls = 0;
  const source = createTreeDatasource({getRowId, hasChildren: row => row.id === 1, expandedIds: [1], load: async ({parentId}) => {
    if (parentId === null) return {rows: [{id: 1}], rowCount: 1};
    calls++; if (fail) throw new Error('offline'); return {rows: [{id: 2}], rowCount: 1};
  }});
  source.setViewport({start: 0, end: 10}); await tick(10);
  assert.equal(calls, 1); assert.match(source.getSnapshot().error.message, /offline/);
  fail = false; source.retry(); await tick();
  assert.equal(source.getSnapshot().error, null); assert.equal(source.getEntryAt(1).id, 2);
  source.dispose();
});

test('levels share one concurrency limit, and closed levels are limited in number', async () => {
  let active = 0, most = 0;
  const source = createTreeDatasource({getRowId, hasChildren: row => typeof row.id === 'number', maxConcurrent: 2, maxLevels: 3, load: async ({parentId}) => {
    most = Math.max(most, ++active); await tick(1); active--;
    return parentId === null ? {rows: [1, 2, 3, 4, 5].map(id => ({id})), rowCount: 5} : {rows: [{id: `${parentId}.1`}], rowCount: 1};
  }});
  source.setViewport({start: 0, end: 50}); await tick();
  source.setExpandedIds([1, 2, 3, 4, 5]); await tick(30);
  assert.equal(source.getSnapshot().rowCount, 10); assert.equal(source.getSnapshot().loading, 0); assert.equal(most, 2);
  source.setExpandedIds([]); assert.equal(source.getSnapshot().rowCount, 5);
  source.dispose();
});

test('edits and live updates reach rows at every level of a tree', async () => {
  const {source} = createTree({expandedIds: ['a']});
  source.setViewport({start: 0, end: 20}); await tick();
  let notified = 0; source.subscribe(() => notified++);
  assert.equal(source.applyTransaction({patch: [{id: 'a', changes: {v: 1}}, {id: 'a2', changes: {v: 2}}]}).updated, 2);
  assert.equal(notified, 1, 'one change, one notification');
  const draft = source.optimisticUpdate([{id: 'a2', change: row => ({...row, v: 3})}]);
  assert.equal(source.getEntryAt(2).row.v, 3); draft.rollback(); assert.equal(source.getEntryAt(2).row.v, 2);
  source.dispose();
});

test('server groups have the same IDs as client groups and end in rows', async () => {
  const rows = [{id: 1, team: 'x', city: 'p', n: 1}, {id: 2, team: 'x', city: 'q', n: 2}, {id: 3, team: null, city: 'p', n: 3, type: 'group'}], requests = [];
  const source = createGroupDatasource({getRowId, groupBy: ['team', 'city'], load: async ({groupBy, groupKeys, level}) => {
    requests.push({groupKeys, level});
    const inside = rows.filter(row => groupKeys.every((key, index) => row[groupBy[index]] === key));
    if (groupKeys.length === groupBy.length) return {rows: inside, rowCount: inside.length};
    const keys = [...new Set(inside.map(row => row[groupBy[groupKeys.length]]))];
    return {groups: keys.map(key => {const list = inside.filter(row => row[groupBy[groupKeys.length]] === key); return {key, rowCount: list.length, aggregates: {n: list.reduce((sum, row) => sum + row.n, 0)}};}), rowCount: keys.length};
  }});
  source.setViewport({start: 0, end: 50}); await tick();
  const [client] = groupRows(rows, [{id: 'team'}, {id: 'city'}, {id: 'n'}], {groupBy: ['team', 'city'], aggregations: {n: 'sum'}, getRowId});
  const {children, ...expected} = client;
  assert.deepEqual({...source.getEntryAt(0)}, expected);
  source.setExpandedIds([client.id, children[0].id]); await tick();
  assert.deepEqual(Array.from({length: 5}, (_, index) => source.getEntryAt(index).type), ['group', 'group', 'row', 'group', 'group']);
  assert.deepEqual(requests.at(-1), {groupKeys: ['x', 'p'], level: 2});
  source.setGroupBy([]); await tick();
  assert.deepEqual(source.getEntryAt(2), {type: 'row', id: 3, row: rows[2], depth: 0});
  assert.throws(() => source.setGroupBy(['a', 'a']), /unique/);
  source.dispose();
});

test('a server pivot keeps its columns, and new dimensions load a new result', async () => {
  const requests = [];
  const source = createPivotDatasource({rowGroupBy: ['team'], pivotBy: ['year'], values: [{columnId: 'n'}], query: {q: 1}, load: async ({pivot, query}) => {
    requests.push({pivot, query});
    return {rows: [{id: 'x', groupValues: {team: 'x'}, values: {y1: 5}}], rowCount: 1, columns: [{id: 'y1', pivotValues: [2026], valueColumnId: 'n', aggregation: 'sum'}]};
  }});
  await source.getBlock(0);
  assert.equal(source.getSnapshot().meta.columns[0].id, 'y1');
  assert.deepEqual(requests[0], {pivot: {rowGroupBy: ['team'], pivotBy: ['year'], values: [{columnId: 'n', aggregation: 'sum'}]}, query: {q: 1}});
  source.setPivot({pivotBy: ['month']}); assert.equal(source.getSnapshot().meta, undefined);
  await source.getBlock(0); assert.deepEqual(requests[1].pivot.pivotBy, ['month']); assert.deepEqual(requests[1].query, {q: 1});
  source.reset({q: 2}); await source.getBlock(0); assert.deepEqual(requests[2].query, {q: 2}); assert.deepEqual(requests[2].pivot.pivotBy, ['month']);
  assert.throws(() => source.setPivot({pivotBy: []}), /pivotBy/);
  source.dispose();
  const bad = createPivotDatasource({pivotBy: ['a'], values: [{columnId: 'n'}], load: async () => ({rows: []})});
  await assert.rejects(bad.getBlock(0), /columns/); bad.dispose();
});

test('details are cached, shared, bounded, and never dropped while they are on the screen', async () => {
  const calls = [], loader = createDetailLoader({maxEntries: 2, load: async ({id}) => {calls.push(id); if (id === 'bad') throw new Error('no'); return `data ${id}`;}});
  await Promise.all([loader.load(1), loader.load(1)]); assert.deepEqual(calls, [1]); assert.equal(loader.peek(1).data, 'data 1');
  const leave = loader.subscribe(1, () => {});
  await loader.load(2); await loader.load(3);
  assert.equal(loader.peek(1).status, 'ready'); assert.equal(loader.peek(2), undefined);
  await loader.load('bad'); assert.match(loader.peek('bad').error.message, /no/);
  loader.invalidate(1); assert.deepEqual([loader.peek(1).status, loader.peek(1).data], ['stale', 'data 1']);
  await loader.load(1); assert.equal(loader.peek(1).status, 'ready'); assert.equal(calls.filter(id => id === 1).length, 2);
  leave(); loader.invalidate(1); assert.equal(loader.peek(1), undefined);
  loader.dispose(); await assert.rejects(loader.load(1), /disposed/);
});

class FakeSocket {
  static all = [];
  listeners = {}; sent = [];
  constructor() {FakeSocket.all.push(this);}
  addEventListener(type, listener) {this.listeners[type] = listener;}
  emit(type, event = {}) {this.listeners[type]?.(event);}
  send(data) {this.sent.push(data);}
  close() {this.closed = true;}
}
test('live connection batches messages, reconnects, refreshes and closes for good', t => {
  t.mock.timers.enable({apis: ['setTimeout', 'Date'], now: 1000}); FakeSocket.all = [];
  const applied = [], statuses = [], errors = []; let refreshes = 0;
  const live = connectLiveUpdates({createSocket: () => new FakeSocket(), getRowId, batchMs: 50, minDelay: 100, onStatus: status => statuses.push(status), onError: error => errors.push(error),
    onOpen: socket => socket.send('subscribe'), target: {applyTransaction: change => applied.push(change), refresh: () => refreshes++}});
  assert.equal(live.send('early'), false);
  const [first] = FakeSocket.all; first.emit('open'); assert.equal(live.send({hello: 1}), true); assert.deepEqual(first.sent, ['subscribe', '{"hello":1}']);
  first.emit('message', {data: '{"update":[{"id":1,"v":1}]}'}); first.emit('message', {data: '[{"update":[{"id":1,"v":2}]}]'}); first.emit('message', {data: 'null'}); first.emit('message', {data: '{bad'});
  assert.equal(applied.length, 0); assert.equal(errors.length, 1);
  t.mock.timers.tick(50); assert.equal(applied.length, 1); assert.deepEqual(applied[0].update, [{id: 1, v: 2}]);
  first.emit('close'); assert.equal(live.getStatus(), 'reconnecting'); assert.equal(refreshes, 0);
  t.mock.timers.tick(100); assert.equal(FakeSocket.all.length, 2);
  FakeSocket.all[1].emit('close'); t.mock.timers.tick(99); assert.equal(FakeSocket.all.length, 2, 'the second pause is longer'); t.mock.timers.tick(101);
  const third = FakeSocket.all[2]; third.emit('open'); assert.equal(refreshes, 1); assert.deepEqual(third.sent, ['subscribe']);
  first.emit('message', {data: '{"remove":[1]}'}); t.mock.timers.tick(50); assert.equal(applied.length, 1, 'old sockets are ignored');
  live.close(); third.emit('close'); t.mock.timers.tick(100000);
  assert.equal(FakeSocket.all.length, 3); assert.equal(third.closed, true);
  assert.deepEqual(statuses, ['connecting', 'open', 'reconnecting', 'open', 'closed']);
});

test('sparse detail layout agrees with the full prefix layout', () => {
  for (const opened of [[], [0], [9], [0, 1, 5, 9]]) {
    const count = 10, kinds = []; for (let row = 0; row < count; row++) {kinds.push([row, false]); if (opened.includes(row)) kinds.push([row, true]);}
    const full = createSizedLayout(kinds.length, index => kinds[index][1] ? 70 : 20), sparse = createSparseLayout(count, opened, 20, 70);
    assert.equal(sparse.total, full.total);
    kinds.forEach(([row, detail], index) => {assert.equal(sparse.dataIndex(index), row); assert.equal(sparse.isDetail(index), detail); assert.equal(sparse.offset(index), full.offset(index)); assert.equal(sparse.height(index), full.height(index));});
    for (let value = 0; value <= full.total; value += 5) assert.equal(sparse.indexAt(value), full.indexAt(value));
  }
});
