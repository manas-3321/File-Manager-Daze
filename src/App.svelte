<script lang="ts">
  import { onMount } from "svelte";
  import { Channel, invoke } from "@tauri-apps/api/core";
  import type {
    DirBatch,
    DriveInfo,
    FileEntry,
    QuickAccessItem,
    SortDir,
    SortField,
    ViewMode,
  } from "./lib/types";
  import Sidebar from "./lib/components/Sidebar.svelte";
  import TopBar from "./lib/components/TopBar.svelte";
  import VirtualFileList from "./lib/components/VirtualFileList.svelte";
  import StatusBar from "./lib/components/StatusBar.svelte";

  let drives = $state<DriveInfo[]>([]);
  let quickAccess = $state<QuickAccessItem[]>([]);

  let currentPath = $state("");
  let history = $state<string[]>([]);
  let historyIndex = $state(-1);

  let rawEntries = $state<FileEntry[]>([]);
  let sortedEntries = $state<FileEntry[]>([]);
  let selectedIndex = $state(-1);

  let sortField = $state<SortField>("name");
  let sortDir = $state<SortDir>("asc");
  let viewMode = $state<ViewMode>("list");
  let showHidden = $state(false);

  let loading = $state(false);
  let loadTimeMs = $state<number | null>(null);
  let error = $state<string | null>(null);
  let isSystemDir = $state(false);

  let activeRequestId = 0;
  let listRef = $state<VirtualFileList | null>(null);

  const canBack = $derived(historyIndex > 0);
  const canForward = $derived(historyIndex >= 0 && historyIndex < history.length - 1);
  const selectedEntry = $derived(
    selectedIndex >= 0 && selectedIndex < sortedEntries.length
      ? sortedEntries[selectedIndex]
      : null,
  );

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

  function handleGlobalKeyDown(e: KeyboardEvent) {
    if (e.altKey && e.key === "ArrowLeft") {
      e.preventDefault();
      goBack();
    } else if (e.altKey && e.key === "ArrowRight") {
      e.preventDefault();
      goForward();
    } else if (e.key === "F5") {
      e.preventDefault();
      refresh();
    }
  }

  onMount(async () => {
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
  <Sidebar {quickAccess} {drives} {currentPath} onNavigate={(p) => navigateTo(p)} />

  <main class="main">
    <TopBar
      {currentPath}
      {canBack}
      {canForward}
      {showHidden}
      {loading}
      {sortField}
      {sortDir}
      {viewMode}
      onBack={goBack}
      onForward={goForward}
      onUp={goUp}
      onRefresh={refresh}
      onNavigate={(p) => navigateTo(p)}
      onToggleHidden={toggleHidden}
      onSortChange={handleSortFieldSelect}
      onToggleSortDir={toggleSortDir}
      onViewModeChange={(m) => (viewMode = m)}
    />

    <VirtualFileList
      bind:this={listRef}
      entries={sortedEntries}
      {selectedIndex}
      {sortField}
      {sortDir}
      {viewMode}
      {loading}
      {error}
      {isSystemDir}
      onSelect={(idx) => (selectedIndex = idx)}
      onOpen={handleOpen}
      onSort={handleSort}
      onGoUp={goUp}
    />

    <StatusBar
      totalCount={sortedEntries.length}
      {loading}
      {loadTimeMs}
      {selectedEntry}
      {isSystemDir}
    />
  </main>
</div>

<style>
  .shell {
    display: flex;
    width: 100%;
    height: 100%;
    background: var(--bg);
  }

  .main {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }
</style>
