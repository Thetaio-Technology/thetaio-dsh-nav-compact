window.__ModuleLoader__.load({
  id: 'thetaio-dsh-nav-compact',
  factory(require) {
    const { createElement: h, Fragment, useLayoutEffect, useMemo, useState, useSyncExternalStore } = require('react');
    const { createPortal } = require('react-dom');
    const NS = 'thetaio.workspace-visibility';
    const STORAGE_KEY = `${NS}.v1`;
    const SIDEBAR_SLOT = 'sidebar.workspaces';
    const HEADER = '[data-sidebar-workspace-header]';
    const LIST = '[data-sidebar-list-area]';
    const SWITCH = '[data-thetaio-workspace-switch]';
    const HIDDEN_LIST = '[data-thetaio-hidden-workspaces]';
    const EMPTY_ACTIVE = '[data-thetaio-empty-active]';
    const RESTORE_TARGET = 'thetaio.hidden-workspace';
    const TABS = ['active', 'archived', 'hidden'];
    const COPY = {
      zh: {
        status: '工作区状态', active: '进行中', archived: '已归档', hidden: '暂时隐藏', hiddenShort: '暂时隐藏',
        hide: '隐藏', restore: '恢复到进行中', empty: '没有暂时隐藏的工作区',
        noActive: '没有进行中的工作区', hiddenNotice: '已暂时隐藏工作区', restoredNotice: '工作区已恢复到进行中',
        goHidden: '查看暂时隐藏', goActive: '查看进行中', failure: '无法更改工作区的隐藏状态，请重试。',
        workspaceUnavailable: '工作区已不可用。', menu: '{title}的工作区操作',
      },
      en: {
        status: 'Workspace status', active: 'Active', archived: 'Archived', hidden: 'Temporarily hidden', hiddenShort: 'Hidden',
        hide: 'Hide', restore: 'Restore to active', empty: 'No temporarily hidden workspaces',
        noActive: 'No active workspaces', hiddenNotice: 'Workspace temporarily hidden', restoredNotice: 'Workspace restored to active',
        goHidden: 'View temporarily hidden', goActive: 'View active', failure: 'Could not change workspace visibility. Try again.',
        workspaceUnavailable: 'This workspace is no longer available.', menu: 'Workspace actions for {title}',
      },
    };

    const STYLE = `
      ${HEADER}:has(> ${SWITCH}) > :is(span:first-of-type, .dsh-claude-ws-segments, .dsh-claude-ws-view-menu) {
        display: none;
      }
      ${HEADER} > ${SWITCH} {
        order: -1; display: flex; flex: 0 1 auto; min-width: 0; margin-inline-end: auto;
        gap: 1px; padding: 2px; border-radius: 6px;
        background: var(--dsw-alias-interactive-bg-hover);
        font-size: 12px; line-height: 20px;
      }
      ${SWITCH} > button {
        min-width: 0; appearance: none; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        font: inherit; color: var(--dsw-alias-label-secondary); background: transparent;
        border: 0; border-radius: 4px; padding: 0 clamp(3px, .55vw, 7px); cursor: pointer;
      }
      ${SWITCH} > button[aria-checked="true"] {
        background: var(--dsw-alias-bg-base);
        color: var(--dsw-alias-label-primary);
        box-shadow: 0 0 0 1px var(--dsw-alias-border-l4);
      }
      ${SWITCH} > button:hover { color: var(--dsw-alias-label-primary); }
      ${SWITCH} > button:focus-visible, .thetaio-hidden-workspace-row:focus-visible {
        outline: 1px solid var(--dsw-alias-state-business-primary); outline-offset: -1px;
      }
      ${LIST}:has(> ${HIDDEN_LIST}) > :not(${HIDDEN_LIST}) { display: none !important; }
      ${HIDDEN_LIST} { display: grid; gap: 2px; margin: 0; padding: 0; list-style: none; }
      .thetaio-hidden-workspace-row {
        display: flex; align-items: center; gap: var(--dsh-sidebar-label-gap, 6px);
        min-height: 32px; padding-inline: var(--dsh-sidebar-row-padding, 12px) 8px;
        border-radius: 6px; color: var(--dsw-alias-label-secondary); font-size: 13px;
      }
      .thetaio-hidden-workspace-row > svg { flex: none; }
      .thetaio-hidden-workspace-row > span {
        flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      }
      .thetaio-hidden-workspace-row:hover, .thetaio-hidden-workspace-row:focus-within {
        background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary);
      }
      ${EMPTY_ACTIVE} { display: none; }
      ${EMPTY_ACTIVE} > button {
        display: block; margin: 6px auto 0; padding: 3px 6px; border: 0; border-radius: 4px;
        background: transparent; color: var(--dsw-alias-state-business-primary); font: inherit; cursor: pointer;
      }
      .thetaio-hidden-workspaces-empty {
        margin: 0; padding: 22px 8px; text-align: center; font-size: 13px;
        color: var(--dsw-alias-label-secondary);
      }
    `;

    function readIds(raw) {
      try {
        const decoded = JSON.parse(raw);
        return new Set(Array.isArray(decoded) ? decoded.filter(id => typeof id === 'string' && id.length > 0) : []);
      } catch {
        return new Set();
      }
    }

    function createVisibilityStore() {
      let ids;
      try { ids = readIds(window.localStorage.getItem(STORAGE_KEY)); } catch { ids = new Set(); }
      let state = { ids, hiddenView: false };
      const listeners = new Set();
      function update(next) {
        state = next;
        for (const listener of listeners) listener();
      }
      return {
        getSnapshot: () => state,
        subscribe(listener) {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
        chooseHidden(hiddenView) {
          if (hiddenView !== state.hiddenView) update({ ...state, hiddenView });
        },
        setHidden(id, hidden) {
          // Re-read shared storage before editing so a stale window does not undo unrelated changes.
          const next = readIds(window.localStorage.getItem(STORAGE_KEY));
          if (hidden) next.add(id);
          else next.delete(id);
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
          update({ ...state, ids: next });
        },
        onStorage(event) {
          if ((event.key === STORAGE_KEY || event.key === null) && event.storageArea === window.localStorage) {
            update({ ...state, ids: readIds(event.newValue) });
          }
        },
      };
    }

    function getViewStore(slots) {
      for (const entry of slots.entries(SIDEBAR_SLOT)) {
        const view = entry.store?.create();
        if (typeof view?.getSnapshot === 'function' && typeof view.subscribe === 'function'
          && typeof view.actions?.setArchivedFilter === 'function') return view;
      }
      return null;
    }

    function folderKey(path) {
      const key = path.replaceAll('\\', '/').replace(/\/+$/, '');
      return /^(?:[a-z]:|\/\/)/i.test(key) ? key.toLowerCase() : key;
    }

    // The native tree does not mount the children of collapsed folders. Open a
    // hidden folder only when needed to keep a still-active descendant visible.
    function revealActiveDescendants(view, workspaces, hiddenIds, expandedForVisibility) {
      if (typeof view?.actions.setGroupExpanded !== 'function') return;
      const snapshot = view.getSnapshot();
      if (snapshot.groupBy !== 'workspace-tree' || snapshot.archivedFilter === 'only') return;
      const activePaths = workspaces.filter(item => !hiddenIds.has(item.workspaceId)).map(item => folderKey(item.path));
      for (const item of workspaces) {
        const id = item.workspaceId;
        if (!hiddenIds.has(id) || snapshot.groupExpansion?.[id] !== false || expandedForVisibility.has(id)) continue;
        const prefix = `${folderKey(item.path)}/`;
        if (activePaths.some(path => path.startsWith(prefix))) {
          expandedForVisibility.add(id);
          view.actions.setGroupExpanded(id, true);
        }
      }
    }

    // This DSH version exposes the workspace menu but has no slot in the workspace
    // toolbar or list. Mount our views at the native sidebar's documented anchors.
    function useWorkspaceAnchors() {
      const [anchors, setAnchors] = useState(null);
      useLayoutEffect(() => {
        let header;
        let current;
        function sync() {
          header = document.querySelector(HEADER);
          const list = header?.parentElement?.querySelector(`:scope > ${LIST}`);
          const wide = header?.querySelector(':scope > span');
          const searchOpen = Boolean(header?.querySelector('button[aria-expanded="true"] ~ input[type="text"]'));
          const next = wide && list ? { header, list, searchOpen } : null;
          if (next?.header === current?.header && next?.list === current?.list && next?.searchOpen === current?.searchOpen) return;
          current = next;
          setAnchors(next);
        }
        const anchorSelector = `${HEADER}, ${LIST}`;
        const observer = new MutationObserver(records => {
          if (header && !header.isConnected || records.some(record => {
            if (header?.contains(record.target)) return true;
            return [...record.addedNodes].some(node => node.nodeType === 1 &&
              (node.matches(anchorSelector) || node.querySelector(anchorSelector)));
          })) sync();
        });
        observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-expanded'] });
        sync();
        return () => observer.disconnect();
      }, []);
      return anchors;
    }

    function rowSelector(kind, id) {
      return `[data-row-key="${CSS.escape(`${kind}:${id}`)}"]`;
    }

    function activeListRules(workspaces, filter, flat, allHidden) {
      if (filter === 'only' || workspaces.length === 0) return '';

      const workspaceKeys = workspaces.map(workspace => rowSelector('workspace', workspace.workspaceId));
      const overflowKeys = workspaces.map(workspace => rowSelector('overflow', workspace.workspaceId));
      const sessionKeys = [...new Set(workspaces.flatMap(workspace => workspace.sessionIds))]
        .map(id => rowSelector('session', id));
      const hiddenRows = [...workspaceKeys, ...overflowKeys, ...sessionKeys];
      const group = `${LIST} div:has(> :is(${workspaceKeys.join(',')}))`;
      // Match the rows themselves. The native list may change grouping before
      // the view-store subscription fires, and a theme may wrap the row.
      const rowRules = `
        ${LIST} :is(${hiddenRows.join(',')}),
        ${group}:not(:has(> [role="group"])),
        ${group} > :not([role="group"]) { display: none !important; }
        ${group}:has(> [role="group"]) { display: contents !important; }
      `;
      if (!allHidden) return rowRules;

      const visibleKey = '[data-row-key^="session:"]';
      const visibleRows = !flat ? '[data-row-key="workspace:"]'
        : sessionKeys.length ? `${visibleKey}:not(:is(${sessionKeys.join(',')}))` : visibleKey;
      const emptyList = `${LIST}:has(> ${EMPTY_ACTIVE}):not(:has(${visibleRows}))`;
      return `${rowRules}
        ${emptyList} > :not(${EMPTY_ACTIVE}) { display: none !important; }
        ${emptyList} > ${EMPTY_ACTIVE} { display: block; }`;
    }

    function StatusSwitch({ selected, choose, t }) {
      return h('div', { 'data-thetaio-workspace-switch': '', role: 'radiogroup', 'aria-label': t('status') },
        TABS.map((id, index) => h('button', {
          key: id, type: 'button', role: 'radio', 'aria-checked': id === selected,
          tabIndex: id === selected ? 0 : -1, 'aria-label': t(id), title: t(id), onClick: () => choose(id),
          onKeyDown(event) {
            let next = index;
            if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % TABS.length;
            else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index + TABS.length - 1) % TABS.length;
            else if (event.key === 'Home') next = 0;
            else if (event.key === 'End') next = TABS.length - 1;
            else return;
            event.preventDefault();
            event.currentTarget.parentElement.children[next].focus();
            choose(TABS[next]);
          },
        }, t(id === 'hidden' ? 'hiddenShort' : id))));
    }

    function HiddenWorkspaces({ items, useContextMenu, renderFactorySlot, defaultTitle, t }) {
      const { getTriggerProps } = useContextMenu();
      if (items.length === 0) {
        return h('p', { 'data-thetaio-hidden-workspaces': '', className: 'thetaio-hidden-workspaces-empty', role: 'status' }, t('empty'));
      }
      return h('ul', { 'data-thetaio-hidden-workspaces': '', 'aria-label': t('hidden') }, items.map(workspace => {
        const title = workspace.title === 'default-workspace' ? defaultTitle : workspace.title;
        const target = { kind: RESTORE_TARGET, value: { workspaceId: workspace.workspaceId } };
        return h('li', {
          key: workspace.workspaceId, className: 'thetaio-hidden-workspace-row',
          title: workspace.path, ...getTriggerProps(target),
        }, h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', 'aria-hidden': true },
          h('path', { d: 'M1.75 5a1 1 0 0 1 1-1h3l1.5 1.5h6a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1h-10.5a1 1 0 0 1-1-1Z', fill: 'none', stroke: 'currentColor', strokeWidth: 1.15, strokeLinejoin: 'round' })),
        h('span', null, title),
        renderFactorySlot('contextMenu.button', { target, label: t('menu', { title }), size: 'sm' }));
      }));
    }

    const EMPTY_VIEW = {};
    const stableEmptyView = () => EMPTY_VIEW;
    const noopSubscribe = () => () => {};

    function WorkspaceVisibility({ viewSource, visibility, choose, listRules, useContextMenu, useWorkspaces, renderFactorySlot, defaultTitle, t }) {
      const anchors = useWorkspaceAnchors();
      const view = useSyncExternalStore(viewSource.subscribe, viewSource.getSnapshot);
      const { ids, hiddenView } = useSyncExternalStore(visibility.subscribe, visibility.getSnapshot);
      const items = useWorkspaces(snapshot => snapshot.items);
      const hiddenItems = useMemo(() => items.filter(workspace => ids.has(workspace.workspaceId)), [items, ids]);
      const sidebarView = useSyncExternalStore(view?.subscribe ?? noopSubscribe, view?.getSnapshot ?? stableEmptyView);
      const archived = sidebarView.archivedFilter === 'only';
      const selected = hiddenView ? 'hidden' : archived ? 'archived' : 'active';
      const allHidden = hiddenItems.length > 0 && hiddenItems.length === items.length;
      const activeRules = useMemo(() => listRules(hiddenItems, sidebarView.archivedFilter, sidebarView.groupBy === 'flat', allHidden),
        [listRules, hiddenItems, sidebarView.archivedFilter, sidebarView.groupBy, allHidden]);
      if (!view) return null;

      // The search box can expand while the native active tree is still on
      // screen, including when the query is empty. Keep filtering that tree.
      const style = h('style', null, STYLE + activeRules);
      if (!anchors || anchors.searchOpen) return style;

      let list = null;
      if (hiddenView) {
        list = h(HiddenWorkspaces, { items: hiddenItems, useContextMenu, renderFactorySlot, defaultTitle, t });
      } else if (!archived && allHidden) {
        list = h('div', { 'data-thetaio-empty-active': '', className: 'thetaio-hidden-workspaces-empty' },
          h('div', { role: 'status' }, t('noActive')),
          h('button', { type: 'button', onClick: () => choose('hidden') }, t('goHidden')));
      }
      return h(Fragment, null,
        style,
        createPortal(h(StatusSwitch, { selected, choose, t }), anchors.header),
        list && createPortal(list, anchors.list));
    }

    return {
      inject: ['slots', 'locale', 'contextMenus', 'workspaces', 'uiWorkspace'],
      apply(ctx) {
        const visibility = createVisibilityStore();
        const t = ctx.locale.bind(NS);
        ctx.effect(() => ctx.locale.register(NS, COPY), 'workspace visibility: locale');
        ctx.effect(() => {
          window.addEventListener('storage', visibility.onStorage);
          return () => window.removeEventListener('storage', visibility.onStorage);
        }, 'workspace visibility: storage');

        let view = null;
        const expandedForVisibility = new Set();
        function refreshTree() {
          const { ids } = visibility.getSnapshot();
          for (const id of expandedForVisibility) {
            if (ids.has(id)) continue;
            expandedForVisibility.delete(id);
            view?.actions.setGroupExpanded(id, false);
          }
          revealActiveDescendants(view, ctx.workspaces.list.getSnapshot().items, ids, expandedForVisibility);
        }
        const listeners = new Set();
        const viewSource = {
          getSnapshot: () => view,
          subscribe(listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
          },
        };
        ctx.effect(() => {
          let stopView;
          function detachView() {
            stopView?.();
            stopView = undefined;
            const ids = [...expandedForVisibility];
            expandedForVisibility.clear();
            for (const id of ids) view?.actions.setGroupExpanded(id, false);
          }
          function sync() {
            const next = getViewStore(ctx.slots);
            if (next === view) return;
            detachView();
            view = next;
            if (view) {
              let filter = view.getSnapshot().archivedFilter;
              stopView = view.subscribe(() => {
                const nextFilter = view.getSnapshot().archivedFilter;
                const changed = filter !== nextFilter;
                filter = nextFilter;
                if (changed) visibility.chooseHidden(false);
                refreshTree();
              });
              refreshTree();
            }
            for (const listener of listeners) listener();
          }
          const stopSlots = ctx.slots.subscribe(SIDEBAR_SLOT, sync);
          const stopVisibility = visibility.subscribe(refreshTree);
          const stopWorkspaces = ctx.workspaces.list.subscribe(refreshTree);
          sync();
          return () => { stopSlots(); stopVisibility(); stopWorkspaces(); detachView(); };
        }, 'workspace visibility: sidebar view');

        function choose(tab) {
          visibility.chooseHidden(tab === 'hidden');
          if (tab !== 'hidden') view?.actions.setArchivedFilter(tab === 'archived' ? 'only' : 'default');
        }
        function changeWorkspace(workspaceId, hidden) {
          const exists = ctx.workspaces.list.getSnapshot().items.some(item => item.workspaceId === workspaceId);
          if (!exists) throw new Error(t('workspaceUnavailable'));
          visibility.setHidden(workspaceId, hidden);
        }
        function canChangeInView(hidden) {
          if (!view) return false;
          const { hiddenView } = visibility.getSnapshot();
          if (!hidden) return hiddenView;
          return !hiddenView && view.getSnapshot().archivedFilter !== 'only';
        }

        for (const [target, hidden] of [['workspace', true], [RESTORE_TARGET, false]]) {
          ctx.effect(() => ctx.contextMenus.register({
            id: NS, target, order: 250,
            observe: () => [visibility, ctx.workspaces.list, ctx.locale, ...(view ? [view] : [])],
            resolve({ workspaceId }) {
              if (!canChangeInView(hidden) || visibility.getSnapshot().ids.has(workspaceId) === hidden
                || !ctx.workspaces.list.getSnapshot().items.some(item => item.workspaceId === workspaceId)) return [];
              return [{
                id: hidden ? 'hide' : 'restore', label: t(hidden ? 'hide' : 'restore'), failureLabel: t('failure'),
                run() {
                  if (!canChangeInView(hidden) || visibility.getSnapshot().ids.has(workspaceId) === hidden) return;
                  changeWorkspace(workspaceId, hidden);
                  ctx.contextMenus.notify(t(hidden ? 'hiddenNotice' : 'restoredNotice'), true, {
                    label: t(hidden ? 'goHidden' : 'goActive'),
                    run: () => choose(hidden ? 'hidden' : 'active'), failureLabel: t('failure'),
                  });
                },
              }];
            },
          }), 'workspace visibility: workspace menu');
        }

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay', id: NS, locale: NS,
          inject: () => ({
            viewSource, visibility, choose, listRules: activeListRules,
            defaultTitle: ctx.locale.bind('workspace')('workspace.defaultName'),
          }),
        }, WorkspaceVisibility));
      },
    };
  },
});
