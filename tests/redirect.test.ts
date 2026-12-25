import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/redirect.ts';

// Example values only: the tests should not depend on the production domain.
const env = {
  BASE_PATH: '/resume',
  CANONICAL_ORIGIN: 'https://canonical.example',
  CANONICAL_HOST_SUFFIX: 'example.test',
};

const cases: [
  name: string,
  url: string,
  status: number,
  location: string | null,
][] = [
  [
    'production host redirects paths outside the base path',
    'https://site.example.test/about?x=1',
    308,
    'https://canonical.example/resume/about?x=1',
  ],
  [
    'production root redirects to the canonical index',
    'https://site.example.test/',
    308,
    'https://canonical.example/resume/',
  ],
  [
    'other hosts keep their own origin',
    'http://localhost:8000/about',
    308,
    'http://localhost:8000/resume/about',
  ],
  [
    'unmatched paths under the base path are 404, not redirected',
    'https://site.example.test/resume/missing',
    404,
    null,
  ],
];

for (const [name, url, status, location] of cases) {
  test(name, async () => {
    const res = await worker.fetch(new Request(url), env);
    assert.equal(res.status, status);
    assert.equal(res.headers.get('location'), location);
  });
}
