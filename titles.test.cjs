// Run with node --test titles.test.cjs. No live app, model or user storage.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { buildTitleScript } = require('./titles');

const key = 'agPatch.titles';
const locks = key + '.locks';
const row = (title) => ({ createdTime: { seconds: 2 }, annotations: { title } });
const history = (n) => Array.from({ length: n }, (_, i) => ['chat-' + i, 2000]);

function setup(done = []) {
  const data = new Map([[key, JSON.stringify({ since: 1000, done })]]);
  const summaries = {};
  const service = {
    getCascadeTrajectory: assert.fail,
    updateConversationAnnotations: assert.fail,
  };
  const store = { getState: () => ({ trajectorySummaries: { summaries } }) };
  const fiber = { memoizedProps: { store }, dependencies: { firstContext: { memoizedValue: service } } };
  const stats = { reads: 0, writes: 0 };
  const localStorage = {
    getItem(k) {
      if (k === key) stats.reads++;
      return data.get(k) ?? null;
    },
    setItem(k, value) {
      if (k === key) stats.writes++;
      data.set(k, value);
    },
  };
  let tick;
  vm.runInNewContext(buildTitleScript({}), {
    window: {}, localStorage, clearInterval() {}, setInterval(fn) { tick = fn; },
    document: { querySelectorAll: () => [{ __reactFiber$test: fiber }] },
  });
  stats.reads = stats.writes = 0;
  return { tick, summaries, data, service, stats, localStorage };
}

test('idle polling reads history once regardless of conversation count', async (t) => {
  const entries = history(2000);
  const { tick, summaries, stats } = setup(entries);
  for (const [id] of entries) summaries[id] = row('Already handled');
  const start = performance.now();
  await tick();
  t.diagnostic(`2000 conversations: ${(performance.now() - start).toFixed(2)} ms, ${stats.reads} state reads`);
  assert.deepEqual(stats, { reads: 1, writes: 0 });
});

test('already Chinese and archived titles are saved in one batch', async () => {
  const { tick, summaries, data, stats } = setup();
  for (const [id] of history(250)) summaries[id] = row('中文标题');
  summaries.other = row('Archived');
  summaries.other.annotations.archived = true;
  await tick();
  assert.equal(JSON.parse(data.get(key)).done.length, 251);
  assert.equal(stats.writes, 1);
  assert.ok(stats.reads <= 2);
});

test('rechecks storage after locking if another window just finished', async () => {
  const { tick, summaries, data, localStorage, service } = setup();
  summaries.pending = row('Pending');
  let requests = 0;
  service.getCascadeTrajectory = () => { requests++; };
  const write = localStorage.setItem;
  localStorage.setItem = (k, value) => {
    if (k === locks && JSON.parse(value).pending) {
      data.set(key, JSON.stringify({ since: 1000, done: [['pending', 2000]] }));
    }
    write(k, value);
  };
  await tick();
  assert.equal(requests, 0);
  assert.deepEqual(JSON.parse(data.get(locks)), {});
});

test('batch flush merges a concurrent update and respects its cutoff', async () => {
  const { tick, summaries, data, localStorage, service } = setup();
  summaries.existing = row('已有标题');
  summaries.pending = row('Pending');
  let requests = 0;
  service.getCascadeTrajectory = () => { requests++; };
  const write = localStorage.setItem;
  localStorage.setItem = (k, value) => {
    if (k === locks && JSON.parse(value).pending) {
      data.set(key, JSON.stringify({ since: 2001, done: [['other', 3000]] }));
    }
    write(k, value);
  };
  await tick();
  assert.equal(requests, 0);
  assert.deepEqual(JSON.parse(data.get(key)), {
    since: 2001, done: [['existing', 2000], ['other', 3000]],
  });
  assert.deepEqual(JSON.parse(data.get(locks)), {});
});

test('new conversations still get titled once, even with stale summaries', async () => {
  const { tick, summaries, data, service } = setup();
  summaries.existing = row('已有标题');
  summaries.fresh = row('New conversation');
  const updates = [];
  service.getCascadeTrajectory = async () => ({ trajectory: { steps: [
    { step: { case: 'userInput', value: { userResponse: '如何整理照片' } } },
  ] } });
  service.updateConversationAnnotations = async ([id], { title }) => updates.push([id, title]);
  await tick();
  await tick();
  assert.deepEqual(updates, [['fresh', '如何整理照片']]);
  assert.equal(JSON.parse(data.get(key)).done.length, 2);
});
