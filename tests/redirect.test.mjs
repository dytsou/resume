import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/redirect.mjs';

const env = {
  BASE_PATH: '/resume',
  CANONICAL_ORIGIN: 'https://dy.tsou.me',
  CANONICAL_HOST_SUFFIX: 'tsou.me',
};

test('production host redirects paths outside the base path to the canonical origin', async () => {
  const res = await worker.fetch(new Request('https://resume.tsou.me/about?x=1'), env);
  assert.equal(res.status, 308);
  assert.equal(res.headers.get('location'), 'https://dy.tsou.me/resume/about?x=1');
});

test('production root redirects to the canonical index', async () => {
  const res = await worker.fetch(new Request('https://resume.tsou.me/'), env);
  assert.equal(res.status, 308);
  assert.equal(res.headers.get('location'), 'https://dy.tsou.me/resume/');
});

test('other hosts keep their own origin', async () => {
  const res = await worker.fetch(new Request('http://localhost:8000/about'), env);
  assert.equal(res.status, 308);
  assert.equal(res.headers.get('location'), 'http://localhost:8000/resume/about');
});

test('unmatched paths under the base path are 404, not redirected', async () => {
  const res = await worker.fetch(new Request('https://resume.tsou.me/resume/missing'), env);
  assert.equal(res.status, 404);
});
