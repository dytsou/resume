import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

// main.ts imports its stylesheet, which only Vite understands.
registerHooks({
  load: (url, context, nextLoad) =>
    url.endsWith('.css')
      ? { format: 'module', source: '', shortCircuit: true }
      : nextLoad(url, context),
});

function createElement() {
  const attributes = new Map<string, string>();
  const listeners = new Map<string, () => void>();

  return {
    textContent: '',
    addEventListener(type: string, listener: () => void) {
      listeners.set(type, listener);
    },
    click() {
      listeners.get('click')?.();
    },
    getAttribute(name: string) {
      return attributes.get(name) ?? null;
    },
    removeAttribute(name: string) {
      attributes.delete(name);
    },
    setAttribute(name: string, value: string) {
      attributes.set(name, value);
    },
  };
}

async function loadMain({
  initialTheme,
  storage,
}: {
  initialTheme: string;
  storage: ReturnType<typeof createStorage>;
}) {
  const root = createElement();
  const toggle = createElement();

  if (initialTheme === 'dark') {
    root.setAttribute('data-theme', 'dark');
  }

  const document = {
    documentElement: root,
    querySelector(selector: string) {
      return selector === '.theme-toggle' ? toggle : null;
    },
  };
  const window = { localStorage: storage, setTimeout: () => 0 };
  const previousGlobals = new Map(
    ['document', 'window', 'localStorage'].map((name) => [
      name,
      Object.getOwnPropertyDescriptor(globalThis, name),
    ])
  );

  Object.assign(globalThis, { document, window, localStorage: storage });

  try {
    await import(`../src/main.ts?${crypto.randomUUID()}`);
    return { root, toggle };
  } finally {
    for (const [name, descriptor] of previousGlobals) {
      if (descriptor) {
        Object.defineProperty(globalThis, name, descriptor);
      } else {
        Reflect.deleteProperty(globalThis, name);
      }
    }
  }
}

function assertToggleState(
  { root, toggle }: Awaited<ReturnType<typeof loadMain>>,
  theme: string
) {
  const nextThemeLabel = theme === 'dark' ? 'light' : 'dark';

  assert.equal(
    root.getAttribute('data-theme'),
    theme === 'dark' ? 'dark' : null
  );
  assert.equal(toggle.getAttribute('aria-pressed'), String(theme === 'dark'));
  assert.equal(
    toggle.getAttribute('aria-label'),
    `Switch to ${nextThemeLabel} mode`
  );
  assert.equal(toggle.textContent, `Switch to ${nextThemeLabel} mode`);
}

function createStorage({ throwsOnWrite = false } = {}) {
  let value: string | null = null;

  return {
    getItem(key: string) {
      assert.equal(key, 'resume-theme');
      return value;
    },
    setItem(key: string, nextValue: string) {
      assert.equal(key, 'resume-theme');
      if (throwsOnWrite) {
        throw new Error('storage unavailable');
      }
      value = nextValue;
    },
  };
}

test('main initializes either bootstrap theme and persists two toggle transitions', async () => {
  for (const initialTheme of ['light', 'dark']) {
    const storage = createStorage();
    const page = await loadMain({ initialTheme, storage });
    const firstTheme = initialTheme === 'dark' ? 'light' : 'dark';

    assertToggleState(page, initialTheme);
    page.toggle.click();
    assertToggleState(page, firstTheme);
    assert.equal(storage.getItem('resume-theme'), firstTheme);

    page.toggle.click();
    assertToggleState(page, initialTheme);
    assert.equal(storage.getItem('resume-theme'), initialTheme);
  }
});

test('main keeps the root and toggle usable when theme storage rejects writes', async () => {
  const storage = createStorage({ throwsOnWrite: true });
  const page = await loadMain({ initialTheme: 'dark', storage });

  page.toggle.click();
  assertToggleState(page, 'light');
  assert.equal(storage.getItem('resume-theme'), null);

  page.toggle.click();
  assertToggleState(page, 'dark');
  assert.equal(storage.getItem('resume-theme'), null);
});
