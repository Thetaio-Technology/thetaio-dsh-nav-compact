import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8');
const key = 'thetaio.workspace-visibility.v1';
const restoreTarget = 'thetaio.hidden-workspace';
const parent = { workspaceId: 'parent', path: 'E:\\projects', sessionIds: ['parent-session'] };
const child = { workspaceId: 'child', path: 'e:\\projects\\child', sessionIds: ['child-session'] };

function fixture(storage = new Map(), { groupBy = 'workspace', failWrite = false } = {}) {
  let plugin;
  const window = {
    __ModuleLoader__: { load: ({ factory }) => { plugin = factory(() => ({})); } },
    localStorage: {
      getItem: id => storage.get(id) ?? null,
      setItem(id, value) {
        if (failWrite) throw new Error('storage refused the write');
        storage.set(id, value);
      },
    },
    addEventListener() {}, removeEventListener() {},
  };
  const CSS = { escape: value => value.replaceAll(':', '\\:') };
  runInNewContext(source, { window, CSS });
  const providers = new Map();
  let injected;
  let viewState = { archivedFilter: 'default', groupBy, groupExpansion: { parent: false } };
  const notices = [];
  const effects = [];
  const viewListeners = new Set();
  function updateView(next) {
    viewState = next;
    for (const listen of viewListeners) listen();
  }
  const view = {
    getSnapshot: () => viewState,
    subscribe(listener) {
      viewListeners.add(listener);
      return () => viewListeners.delete(listener);
    },
    actions: {
      setArchivedFilter: archivedFilter => updateView({ ...viewState, archivedFilter }),
      setGroupExpanded: (id, expanded) => updateView({ ...viewState, groupExpansion: { ...viewState.groupExpansion, [id]: expanded } }),
    },
  };
  const workspaces = { items: [parent, child] };
  plugin.apply({
    workspaces: { list: { getSnapshot: () => workspaces, subscribe: () => () => {} } },
    locale: { bind: () => name => name, register() {} },
    effect(apply) { effects.push(apply()); },
    slots: {
      entries: () => [{ store: { create: () => view } }],
      subscribe: () => () => {},
      inject: (_name, register) => register(),
      register({ inject }) { injected = inject(); },
    },
    contextMenus: {
      register(contribution) { providers.set(contribution.target, contribution); },
      notify(...notice) { notices.push(notice); },
    },
  });
  return {
    action: (id, target = 'workspace') => providers.get(target).resolve({ workspaceId: id })[0],
    activeRules(flat = groupBy === 'flat') {
      const hidden = workspaces.items.filter(item => injected.visibility.getSnapshot().ids.has(item.workspaceId));
      return injected.listRules(hidden, viewState.archivedFilter, flat, hidden.length === workspaces.items.length);
    },
    visibility: injected.visibility,
    choose: injected.choose,
    notices, workspaces, view,
    dispose: () => { for (const cleanup of effects.reverse()) cleanup?.(); },
  };
}

test('hides only the captured workspace, persists it, and restores it without archiving', () => {
  const storage = new Map([[key, 'broken JSON']]);
  const first = fixture(storage);
  assert.equal(first.action('child').id, 'hide');
  first.action('child').run();
  assert.deepEqual(JSON.parse(storage.get(key)), ['child']);
  assert.equal(first.action('parent').id, 'hide');
  assert.equal(first.view.getSnapshot().archivedFilter, 'default');
  first.notices.at(-1)[2].run();
  assert.equal(first.visibility.getSnapshot().hiddenView, true);
  first.dispose();

  const reloaded = fixture(storage);
  assert.equal(reloaded.action('child'), undefined);
  assert.equal(reloaded.action('child', restoreTarget), undefined);
  reloaded.choose('archived');
  assert.equal(reloaded.action('parent'), undefined);
  reloaded.choose('hidden');
  assert.equal(reloaded.action('parent'), undefined);
  assert.equal(reloaded.action('child', restoreTarget).id, 'restore');
  reloaded.action('child', restoreTarget).run();
  assert.deepEqual(JSON.parse(storage.get(key)), []);
  assert.equal(reloaded.view.getSnapshot().archivedFilter, 'only');
  reloaded.notices.at(-1)[2].run();
  assert.equal(reloaded.visibility.getSnapshot().hiddenView, false);
  assert.equal(reloaded.view.getSnapshot().archivedFilter, 'default');
  reloaded.dispose();
});

test('a hidden collapsed tree parent leaves an active child reachable and recovers its expansion', () => {
  const controller = fixture(new Map(), { groupBy: 'workspace-tree' });
  controller.action('parent').run();
  assert.equal(controller.view.getSnapshot().groupExpansion.parent, true);
  assert.equal(controller.action('child').id, 'hide');
  controller.choose('hidden');
  controller.action('parent', restoreTarget).run();
  assert.equal(controller.view.getSnapshot().groupExpansion.parent, false);
  controller.dispose();
});

test('active-list rules hide the workspace, its sessions and overflow row in grouped and flat modes', () => {
  const controller = fixture();
  assert.equal(controller.activeRules(), '');
  controller.action('parent').run();
  for (const flat of [false, true]) {
    const rules = controller.activeRules(flat);
    assert.ok(rules.includes('[data-sidebar-list-area] :is([data-row-key="workspace\\:parent"],[data-row-key="overflow\\:parent"],[data-row-key="session\\:parent-session"])'));
    assert.ok(rules.includes('display: none !important'));
    assert.ok(!rules.includes('child-session'));
  }
  controller.choose('archived');
  assert.equal(controller.activeRules(), '');
  controller.choose('hidden');
  controller.action('parent', restoreTarget).run();
  controller.choose('active');
  assert.equal(controller.activeRules(), '');
  controller.dispose();
});

test('stale targets and failed storage writes preserve visibility', () => {
  const controller = fixture(new Map(), { failWrite: true });
  assert.throws(() => controller.action('parent').run(), /storage refused/);
  assert.equal(controller.visibility.getSnapshot().ids.size, 0);
  const stale = controller.action('child');
  controller.workspaces.items = [parent];
  assert.equal(controller.action('child'), undefined);
  assert.throws(() => stale.run(), /workspaceUnavailable/);
  assert.equal(controller.notices.length, 0);
  controller.dispose();
});
