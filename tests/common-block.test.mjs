import assert from 'node:assert/strict';
import { test } from 'node:test';
import { selectCommonBlock } from '../dist/test/src/common-block.js';
import { DeadlineExceeded, runWithinBudget } from '../dist/test/src/execution-budget.js';
import { createRpcClient } from '../dist/test/src/rpc.js';

const urls = ['https://evm.genesisl1.firsttensor.com', 'https://evm.vicky.gl1infra.online'];
const now = 1_790_000_000;
const quantity = (value) => '0x' + value.toString(16);
const hash = (digit) => '0x' + digit.repeat(64);
const candidate = { number: '0x64', hash: hash('a'), parentHash: hash('b'), timestamp: quantity(now) };

function run(work, deadline = 10_000) {
  return runWithinBudget(deadline, (budget) => work(createRpcClient(budget, 8), budget));
}

function steps({
  chains = ['0x1d', '0x1d'],
  heads = [candidate, candidate],
  blocks = [candidate, candidate],
  rechecked = [candidate, candidate],
} = {}) {
  return [
    { method: 'eth_chainId', params: [], values: chains },
    { method: 'eth_getBlockByNumber', params: ['latest', false], values: heads },
    { method: 'eth_getBlockByNumber', params: [candidate.number, false], values: blocks },
    { method: 'eth_getBlockByNumber', params: [candidate.number, false], values: rechecked },
  ];
}

function mockRpc(context, plan) {
  const counts = [0, 0];
  const fetch = context.mock.method(globalThis, 'fetch', async (url, options) => {
    const index = urls.indexOf(url);
    assert.ok(index >= 0);
    const step = plan[counts[index]++];
    const { method, params, id } = JSON.parse(options.body);
    assert.equal(method, step.method);
    assert.deepEqual(params, step.params);
    const result = step.values[index];
    if (result === undefined) throw new Error('provider unavailable');
    if (typeof result === 'function') return result(id, options.signal);
    return Response.json({ jsonrpc: '2.0', id, result });
  });
  return fetch;
}

async function checkFailure(promise, code) {
  await assert.rejects(promise, (error) => error.code === code && error.message === code);
}

test('selects equal heads or the lower head at the inclusive lag limit in either order', async (context) => {
  context.mock.method(Date, 'now', () => now * 1000);
  const higher = { ...candidate, number: '0x6c', hash: hash('c'), timestamp: quantity(now + 5) };
  const lower = { ...candidate, timestamp: quantity(now - 60) };
  for (const heads of [[lower, lower], [higher, lower], [lower, higher]]) {
    await context.test('picks the agreed lower block and rechecks its exact height', async (sub) => {
      const fetch = mockRpc(sub, steps({ heads, blocks: [lower, lower], rechecked: [lower, lower] }));
      const outcome = await run(async (rpc, budget) => {
        const selected = await selectCommonBlock(rpc, budget);
        assert.deepEqual(selected.block, lower);
        assert.deepEqual(selected.blockRef, { blockHash: lower.hash, requireCanonical: true });
        assert.ok(Object.isFrozen(selected.block) && Object.isFrozen(selected.blockRef));
        await selected.recheck();
      });
      assert.equal(outcome.deadline, 'completed');
      assert.equal(fetch.mock.callCount(), 8);
    });
  }
});

test('chain verification checks each provider before reading any heads', async (context) => {
  for (const [chains, code] of [
    [['0x1d', '0x1'], 'wrong-chain'], [['0x1', '0x1d'], 'wrong-chain'],
    [['0x1', '0x1'], 'wrong-chain'], [['0x1d', undefined], 'fetch-failed'],
    [['0x01d', '0x1d'], 'invalid-result'],
  ]) {
    await context.test(code, async (sub) => {
      const fetch = mockRpc(sub, steps({ chains }));
      await checkFailure(run(selectCommonBlock), code);
      assert.equal(fetch.mock.callCount(), 2);
    });
  }
});

test('rejects stale, future, absent, malformed or excessively skewed heads', async (context) => {
  context.mock.method(Date, 'now', () => now * 1000);
  const cases = [
    [{ ...candidate, timestamp: quantity(now - 61) }, 'stale-block'],
    [{ ...candidate, timestamp: quantity(now + 6) }, 'future-block'],
    [{ ...candidate, number: '0x6d' }, 'head-lag'],
    [{ ...candidate, number: '0x10000000000000000' }, 'invalid-header'],
    [{ ...candidate, timestamp: '0x10000000000000000' }, 'invalid-header'],
    [{ ...candidate, hash: hash('0') }, 'invalid-header'],
    [{ ...candidate, parentHash: '0x1234' }, 'invalid-result'],
    [{ ...candidate, timestamp: '0x00' }, 'invalid-result'],
    [{ ...candidate, number: 'latest' }, 'invalid-result'],
    [null, 'invalid-result'],
    [undefined, 'fetch-failed'],
  ];
  for (const [header, code] of cases) {
    await context.test(code, async (sub) => {
      const fetch = mockRpc(sub, steps({ heads: [candidate, header] }));
      await checkFailure(run(selectCommonBlock), code);
      assert.equal(fetch.mock.callCount(), 4);
    });
  }
});

test('rejects changes and inconsistencies between the heads and numbered reads', async (context) => {
  context.mock.method(Date, 'now', () => now * 1000);
  const differentHash = { ...candidate, hash: hash('c') };
  const differentParent = { ...candidate, parentHash: hash('d') };
  const differentTime = { ...candidate, timestamp: quantity(now - 1) };
  const adjacent = { ...candidate, number: '0x65', hash: hash('e'), parentHash: candidate.hash };
  const cases = [
    [{ blocks: [candidate, differentHash] }, 'block-disagreement'],
    [{ blocks: [candidate, differentParent] }, 'block-disagreement'],
    [{ blocks: [candidate, differentTime] }, 'block-disagreement'],
    [{ blocks: [differentHash, differentHash] }, 'head-disagreement'],
    [{ heads: [candidate, differentHash] }, 'head-disagreement'],
    [{ heads: [adjacent, candidate] }, null],
    [{ heads: [{ ...adjacent, parentHash: hash('f') }, candidate] }, 'head-disagreement'],
    [{ heads: [{ ...adjacent, timestamp: quantity(now - 1) }, candidate] }, 'head-disagreement'],
    [{ blocks: [candidate, adjacent] }, 'unexpected-height'],
    [{ blocks: [candidate, { ...candidate, timestamp: quantity(now - 61) }] }, 'stale-block'],
    [{ blocks: [candidate, { ...candidate, timestamp: quantity(now + 6) }] }, 'future-block'],
    [{ blocks: [candidate, undefined] }, 'fetch-failed'],
  ];
  for (const [overrides, code] of cases) {
    await context.test(code ?? 'valid adjacent head', async (sub) => {
      const fetch = mockRpc(sub, steps(overrides));
      if (code) await checkFailure(run(selectCommonBlock), code);
      else assert.equal((await run(selectCommonBlock)).deadline, 'completed');
      assert.equal(fetch.mock.callCount(), 6);
    });
  }
});

test('canonical recheck fails if either provider changes its answer or becomes unavailable', async (context) => {
  context.mock.method(Date, 'now', () => now * 1000);
  const reorganized = { ...candidate, hash: hash('c') };
  for (const [rechecked, code] of [
    [[reorganized, candidate], 'canonical-block-changed'],
    [[reorganized, reorganized], 'canonical-block-changed'],
    [[candidate, { ...candidate, timestamp: quantity(now - 1) }], 'canonical-block-changed'],
    [[candidate, { ...candidate, parentHash: hash('d') }], 'canonical-block-changed'],
    [[candidate, { ...candidate, number: '0x65' }], 'unexpected-height'],
    [[candidate, undefined], 'fetch-failed'],
  ]) {
    await context.test(code, async (sub) => {
      const fetch = mockRpc(sub, steps({ rechecked }));
      await checkFailure(run(async (rpc, budget) => {
        const selected = await selectCommonBlock(rpc, budget);
        await selected.recheck();
      }), code);
      assert.equal(fetch.mock.callCount(), 8);
    });
  }
});

test('recheck rejects a block that reaches the age limit before or during the final reads', async (context) => {
  let clock = now;
  context.mock.method(Date, 'now', () => clock * 1000);
  const oldest = { ...candidate, timestamp: quantity(now - 60) };
  for (const duringRead of [false, true]) {
    await context.test(duringRead ? 'while rechecking' : 'before rechecking', async (sub) => {
      clock = now;
      const fetch = mockRpc(sub, steps({
        heads: [oldest, oldest], blocks: [oldest, oldest],
        rechecked: [oldest, (id) => {
          clock++;
          return Response.json({ jsonrpc: '2.0', id, result: oldest });
        }],
      }));
      await checkFailure(run(async (rpc, budget) => {
        const selected = await selectCommonBlock(rpc, budget);
        if (!duringRead) clock++;
        await selected.recheck();
      }), 'stale-block');
      assert.equal(fetch.mock.callCount(), duringRead ? 8 : 6);
    });
  }
});

test('the shared deadline expires during selection or recheck and drops late evidence', async (context) => {
  context.mock.method(Date, 'now', () => now * 1000);
  for (const rechecking of [false, true]) {
    await context.test(rechecking ? 'recheck stalls' : 'selection stalls', async (sub) => {
      let release;
      let signal;
      let pending;
      const stall = (id, requestSignal) => {
        signal = requestSignal;
        return new Promise((resolve) => {
          release = () => resolve(Response.json({ jsonrpc: '2.0', id, result: candidate }));
        });
      };
      const delayed = [candidate, stall];
      const fetch = mockRpc(sub, steps(rechecking ? { rechecked: delayed } : { blocks: delayed }));
      const outcome = await run((rpc, budget) => {
        pending = selectCommonBlock(rpc, budget).then(async (selected) => {
          await selected.recheck();
          return selected.block;
        });
        return pending;
      }, 40);
      assert.equal(outcome.deadline, 'expired');
      assert.equal(Object.hasOwn(outcome, 'value'), false);
      assert.equal(signal.aborted, true);
      release();
      await assert.rejects(pending, DeadlineExceeded);
      assert.equal(fetch.mock.callCount(), rechecking ? 8 : 6);
    });
  }
});
