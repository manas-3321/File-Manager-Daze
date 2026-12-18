<script lang="ts">
  import { onMount } from "svelte";
  import { Channel, invoke } from "@tauri-apps/api/core";
  import type {
    DirBatch,
    DriveInfo,
    FileEntry,
    PinnedItem,
    QuickAccessItem,
    SortDir,
    SortField,
    ViewMode,
  } from "./lib/types";
  import Sidebar from "./lib/components/Sidebar.svelte";
  import TopBar from "./lib/components/TopBar.svelte";
  import VirtualFileList from "./lib/components/VirtualFileList.svelte";
  import StatusBar from "./lib/components/StatusBar.svelte";
  import ContextMenu from "./lib/components/ContextMenu.svelte";
  import PropertiesModal from "./lib/components/PropertiesModal.svelte";
  import ThemeDrawer from "./lib/components/ThemeDrawer.svelte";
  import { applyThemeToDom, DEFAULT_THEME, loadTheme, saveTheme, type ThemeConfig } from "./lib/theme";

  const PINNED_STORAGE_KEY = "daze.pinned.v1";

  let drives = $state<DriveInfo[]>([]);
  let quickAccess = $state<QuickAccessItem[]>([]);
  let pinned = $state<PinnedItem[]>([]);

  let currentPath = $state("");
  let history = $state<string[]>([]);
  let historyIndex = $state(-1);

  let rawEntries = $state<FileEntry[]>([]);
  let sortedEntries = $state<FileEntry[]>([]);
  let selectedIndex = $state(-1);

  let sortField = $state<SortField>("name");
  let sortDir = $state<SortDir>("asc");
  let viewMode = $state<ViewMode>("list");
  let filterQuery = $state("");
  let showHidden = $state(false);

  let loading = $state(false);
  let loadTimeMs = $state<number | null>(null);
  let error = $state<string | null>(null);
  let isSystemDir = $state(false);

  let contextMenu = $state<{ x: number; y: number; entry: FileEntry | null } | null>(null);
  let propertiesEntry = $state<FileEntry | null>(null);
  let themeOpen = $state(false);
  let theme = $state<ThemeConfig>({ ...DEFAULT_THEME });

  function updateTheme(next: ThemeConfig) {
    theme = next;
    applyThemeToDom(next);
    saveTheme(next);
  }

  let activeRequestId = 0;
  let listRef = $state<VirtualFileList | null>(null);
  let topBarRef = $state<TopBar | null>(null);

  const canBack = $derived(historyIndex > 0);
  const canForward = $derived(historyIndex >= 0 && historyIndex < history.length - 1);

  const displayEntries = $derived.by(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return sortedEntries;
    return sortedEntries.filter((e) => e.name.toLowerCase().includes(q));
  });

  const selectedEntry = $derived(
    selectedIndex >= 0 && selectedIndex < displayEntries.length
      ? displayEntries[selectedIndex]
      : null,
  );

  function loadPinned(): PinnedItem[] {
    try {
      const raw = localStorage.getItem(PINNED_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as PinnedItem[]) : [];
    } catch {
      return [];
    }
  }

  function savePinned(items: PinnedItem[]) {
    pinned = items;
    try {
      localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }

  function isPinnedPath(path: string): boolean {
    const lower = path.toLowerCase();
    return pinned.some((p) => p.path.toLowerCase() === lower);
  }

  function togglePin(entry: FileEntry) {
    if (!entry.isDir) return;
    if (isPinnedPath(entry.path)) {
      unpinPath(entry.path);
    } else {
      savePinned([...pinned, { label: entry.name, path: entry.path }]);
    }
  }

  function unpinPath(path: string) {
    const lower = path.toLowerCase();
    savePinned(pinned.filter((p) => p.path.toLowerCase() !== lower));
  }

  function sortList(items: FileEntry[], field: SortField, dir: SortDir): FileEntry[] {
    const mult = dir === "asc" ? 1 : -1;
    return items.slice().sort((a, b) => {
      if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
      switch (field) {
        case "size":
          return (a.size - b.size) * mult || a.name.localeCompare(b.name);
        case "modified":
          return (a.modifiedMs - b.modifiedMs) * mult || a.name.localeCompare(b.name);
        case "type":
          return a.extension.localeCompare(b.extension) * mult || a.name.localeCompare(b.name);
        case "name":
        default:
          return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }) * mult;
      }
    });
  }

  async function loadDirectory(path: string) {
    const reqId = ++activeRequestId;
    const t0 = performance.now();

    currentPath = path;
    rawEntries = [];
    sortedEntries = [];
    selectedIndex = -1;
    filterQuery = "";
    loading = true;
    loadTimeMs = null;
    error = null;
    isSystemDir = false;
    listRef?.scrollToTop();

    const buffer: FileEntry[] = [];
    const channel = new Channel<DirBatch>();

    channel.onmessage = (batch) => {
      if (batch.requestId !== activeRequestId) return;

      isSystemDir = batch.isSystemDir;
      if (batch.error) {
        error = batch.error;
        loading = false;
        return;
      }

      if (batch.entries.length > 0) {
        buffer.push(...batch.entries);
        // Show first batch immediately for instant paint; defer full sort until done for 100k+ speed
        if (!batch.done && sortedEntries.length === 0) {
          sortedEntries = sortList(buffer, sortField, sortDir);
        }
      }

      if (batch.done) {
        rawEntries = buffer;
        sortedEntries = sortList(buffer, sortField, sortDir);
        loading = false;
        loadTimeMs = Math.round(performance.now() - t0);
      }
    };

    try {
      await invoke("list_directory", {
        path,
        requestId: reqId,
        showHidden,
        onBatch: channel,
      });
    } catch (err) {
      if (reqId === activeRequestId) {
        error = String(err);
        loading = false;
      }
    }
  }

  function navigateTo(path: string, pushHistory = true) {
    if (!path) return;
    if (pushHistory) {
      const next = history.slice(0, historyIndex + 1);
      if (next[next.length - 1] !== path) {
        next.push(path);
        history = next;
        historyIndex = next.length - 1;
      }
    }
    loadDirectory(path);
  }

  function goBack() {
    if (!canBack) return;
    historyIndex -= 1;
    loadDirectory(history[historyIndex]);
  }

  function goForward() {
    if (!canForward) return;
    historyIndex += 1;
    loadDirectory(history[historyIndex]);
  }

  async function goUp() {
    if (!currentPath) return;
    const parent = await invoke<string | null>("get_parent_path", { path: currentPath });
    if (parent && parent !== currentPath) {
      navigateTo(parent);
    }
  }

  function refresh() {
    if (currentPath) {
      loadDirectory(currentPath);
    }
  }

  function toggleHidden() {
    showHidden = !showHidden;
    refresh();
  }

  function handleSort(field: SortField) {
    if (sortField === field) {
      sortDir = sortDir === "asc" ? "desc" : "asc";
    } else {
      sortField = field;
      sortDir = "asc";
    }
    sortedEntries = sortList(rawEntries, sortField, sortDir);
    selectedIndex = -1;
  }

  function handleSortFieldSelect(field: SortField) {
    sortField = field;
    sortedEntries = sortList(rawEntries, sortField, sortDir);
    selectedIndex = -1;
  }

  function toggleSortDir() {
    sortDir = sortDir === "asc" ? "desc" : "asc";
    sortedEntries = sortList(rawEntries, sortField, sortDir);
    selectedIndex = -1;
  }

  async function handleOpen(entry: FileEntry) {
    if (entry.isDir) {
      navigateTo(entry.path);
    } else {
      try {
        await invoke("open_path", { path: entry.path });
      } catch (err) {
        error = String(err);
      }
    }
  }

  async function copyPath(path: string) {
    const target = path || currentPath;
    if (!target) return;
    await navigator.clipboard.writeText(target);
  }

  async function openTerminal(dirPath: string) {
    const target = dirPath || currentPath;
    if (!target) return;
    try {
      await invoke("open_terminal", { dirPath: target });
    } catch (err) {
      error = String(err);
    }
  }

  function handleGlobalKeyDown(e: KeyboardEvent) {
    const tag = (e.target as HTMLElement | null)?.tagName;
    const isInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

    if (e.altKey && e.key === "ArrowLeft") {
      e.preventDefault();
      goBack();
    } else if (e.altKey && e.key === "ArrowRight") {
      e.preventDefault();
      goForward();
    } else if (e.key === "F5") {
      e.preventDefault();
      refresh();
    } else if (!isInput && e.key === "/") {
      e.preventDefault();
      topBarRef?.focusFilter();
    } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "c") {
      e.preventDefault();
      copyPath(selectedEntry?.path ?? currentPath);
    } else if (e.ctrlKey && e.key === ",") {
      e.preventDefault();
      themeOpen = !themeOpen;
    }
  }

  onMount(async () => {
    theme = loadTheme();
    applyThemeToDom(theme);
    pinned = loadPinned();
    const [d, qa] = await Promise.all([
      invoke<DriveInfo[]>("get_drives"),
      invoke<QuickAccessItem[]>("get_quick_access"),
    ]);
    drives = d;
    quickAccess = qa;

    const initial = qa[0]?.path ?? d[0]?.mountPoint ?? "";
    if (initial) {
      navigateTo(initial);
    }
  });
</script>

<svelte:window onkeydown={handleGlobalKeyDown} />

<div class="shell">
  <Sidebar
    {quickAccess}
    {pinned}
    {drives}
    {currentPath}
    onNavigate={(p) => navigateTo(p)}
    onUnpin={unpinPath}
  />

  <main class="main">
    <TopBar
      bind:this={topBarRef}
      {currentPath}
      {canBack}
      {canForward}
      {showHidden}
      {loading}
      {sortField}
      {sortDir}
      {viewMode}
      {filterQuery}
      {themeOpen}
      onBack={goBack}
      onForward={goForward}
      onUp={goUp}
      onRefresh={refresh}
      onNavigate={(p) => navigateTo(p)}
      onToggleHidden={toggleHidden}
      onSortChange={handleSortFieldSelect}
      onToggleSortDir={toggleSortDir}
      onViewModeChange={(m) => (viewMode = m)}
      onFilterChange={(q) => {
        filterQuery = q;
        selectedIndex = -1;
      }}
      onToggleTheme={() => (themeOpen = !themeOpen)}
    />

    <VirtualFileList
      bind:this={listRef}
      entries={displayEntries}
      {selectedIndex}
      {sortField}
      {sortDir}
      {viewMode}
      {loading}
      {error}
      {isSystemDir}
      listRowHeight={theme.rowHeight}
      onSelect={(idx) => (selectedIndex = idx)}
      onOpen={handleOpen}
      onSort={handleSort}
      onGoUp={goUp}
      onContextMenu={(e, entry) => {
        contextMenu = { x: e.clientX, y: e.clientY, entry };
      }}
    />

    <StatusBar
      totalCount={displayEntries.length}
      {loading}
      {loadTimeMs}
      {selectedEntry}
      {isSystemDir}
    />
  </main>

  {#if themeOpen}
    <ThemeDrawer
      {theme}
      onChange={updateTheme}
      onClose={() => (themeOpen = false)}
    />
  {/if}
</div>

{#if contextMenu}
  <ContextMenu
    x={contextMenu.x}
    y={contextMenu.y}
    entry={contextMenu.entry}
    isPinned={contextMenu.entry ? isPinnedPath(contextMenu.entry.path) : false}
    onClose={() => (contextMenu = null)}
    onOpen={handleOpen}
    onCopyPath={copyPath}
    onOpenTerminal={openTerminal}
    onTogglePin={togglePin}
    onProperties={(entry) => (propertiesEntry = entry)}
  />
{/if}

{#if propertiesEntry}
  <PropertiesModal entry={propertiesEntry} onClose={() => (propertiesEntry = null)} />
{/if}

<style>
  .shell {
    display: flex;
    width: 100%;
    height: 100%;
    background-color: var(--bg);
    background-image: var(--bg-image);
  }

  .main {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }
</style>
