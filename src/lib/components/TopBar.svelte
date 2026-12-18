<script lang="ts">
  import type { SortDir, SortField, ViewMode } from "../types";
  import { getBreadcrumbSegments } from "../format";
  import Icon from "./Icon.svelte";

  interface Props {
    currentPath: string;
    canBack: boolean;
    canForward: boolean;
    showHidden: boolean;
    loading: boolean;
    sortField: SortField;
    sortDir: SortDir;
    viewMode: ViewMode;
    filterQuery: string;
    themeOpen: boolean;
    onBack: () => void;
    onForward: () => void;
    onUp: () => void;
    onRefresh: () => void;
    onNavigate: (path: string) => void;
    onToggleHidden: () => void;
    onSortChange: (field: SortField) => void;
    onToggleSortDir: () => void;
    onViewModeChange: (mode: ViewMode) => void;
    onFilterChange: (q: string) => void;
    onToggleTheme: () => void;
  }

  let {
    currentPath,
    canBack,
    canForward,
    showHidden,
    loading,
    sortField,
    sortDir,
    viewMode,
    filterQuery,
    themeOpen,
    onBack,
    onForward,
    onUp,
    onRefresh,
    onNavigate,
    onToggleHidden,
    onSortChange,
    onToggleSortDir,
    onViewModeChange,
    onFilterChange,
    onToggleTheme,
  }: Props = $props();

  let editingPath = $state(false);
  let pathInput = $state("");
  let inputEl = $state<HTMLInputElement | null>(null);
  let filterEl = $state<HTMLInputElement | null>(null);

  export function focusFilter() {
    filterEl?.focus();
    filterEl?.select();
  }

  const segments = $derived(getBreadcrumbSegments(currentPath));

  function startEdit() {
    pathInput = currentPath;
    editingPath = true;
    queueMicrotask(() => {
      inputEl?.focus();
      inputEl?.select();
    });
  }

  function commitEdit() {
    const trimmed = pathInput.trim();
    editingPath = false;
    if (trimmed && trimmed !== currentPath) {
      onNavigate(trimmed);
    }
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Enter") {
      commitEdit();
    } else if (e.key === "Escape") {
      editingPath = false;
    }
  }
</script>

<header class="topbar">
  <div class="nav-buttons">
    <button class="icon-btn" onclick={onBack} disabled={!canBack} title="Back (Alt+Left)">
      <Icon name="arrow-left" size={15} />
    </button>
    <button class="icon-btn" onclick={onForward} disabled={!canForward} title="Forward (Alt+Right)">
      <Icon name="arrow-right" size={15} />
    </button>
    <button class="icon-btn" onclick={onUp} title="Parent folder (Backspace)">
      <Icon name="arrow-up" size={15} />
    </button>
    <button class="icon-btn" onclick={onRefresh} title="Refresh (F5)">
      <Icon name="refresh" size={14} color={loading ? "#FF5A1F" : "currentColor"} />
    </button>
  </div>

  <div
    class="path-bar"
    role="button"
    tabindex="0"
    onclick={startEdit}
    onkeydown={(e) => e.key === "Enter" && startEdit()}
  >
    {#if editingPath}
      <input
        bind:this={inputEl}
        bind:value={pathInput}
        class="path-input"
        onblur={commitEdit}
        onkeydown={onKeyDown}
        onclick={(e) => e.stopPropagation()}
      />
    {:else}
      <div class="breadcrumbs">
        {#each segments as seg, i (seg.path)}
          {#if i > 0}
            <span class="sep">/</span>
          {/if}
          <button
            class="crumb"
            onclick={(e) => {
              e.stopPropagation();
              onNavigate(seg.path);
            }}
          >
            {seg.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>

  <div class="right-controls">
    <div class="sort-group" title="Sort files">
      <select
        class="sort-select"
        value={sortField}
        onchange={(e) => onSortChange((e.target as HTMLSelectElement).value as SortField)}
      >
        <option value="name">Name</option>
        <option value="size">Size</option>
        <option value="modified">Modified</option>
        <option value="type">Type</option>
      </select>
      <button
        class="icon-btn"
        onclick={onToggleSortDir}
        title={sortDir === "asc" ? "Ascending (click to reverse)" : "Descending (click to reverse)"}
      >
        <Icon name={sortDir === "asc" ? "sort-asc" : "sort-desc"} size={14} color="#FF5A1F" />
      </button>
    </div>

    <div class="view-group" title="View mode">
      <button
        class="icon-btn"
        class:btn-active={viewMode === "list"}
        onclick={() => onViewModeChange("list")}
        title="List view"
      >
        <Icon name="list-view" size={14} color={viewMode === "list" ? "#FF5A1F" : "currentColor"} />
      </button>
      <button
        class="icon-btn"
        class:btn-active={viewMode === "grid-md"}
        onclick={() => onViewModeChange("grid-md")}
        title="Medium icons"
      >
        <Icon name="grid-view" size={14} color={viewMode === "grid-md" ? "#FF5A1F" : "currentColor"} />
      </button>
      <button
        class="icon-btn"
        class:btn-active={viewMode === "grid-lg"}
        onclick={() => onViewModeChange("grid-lg")}
        title="Large icons"
      >
        <Icon name="grid-lg" size={14} color={viewMode === "grid-lg" ? "#FF5A1F" : "currentColor"} />
      </button>
    </div>

    <div class="search-box" class:search-active={filterQuery.length > 0} title="Filter current folder (/)">
      <Icon name="search" size={13} color={filterQuery ? "#FF5A1F" : "#8A8A8A"} />
      <input
        bind:this={filterEl}
        class="search-input"
        type="text"
        placeholder="Filter (/)"
        value={filterQuery}
        oninput={(e) => onFilterChange((e.target as HTMLInputElement).value)}
        onkeydown={(e) => {
          if (e.key === "Escape") {
            onFilterChange("");
            (e.target as HTMLInputElement).blur();
          }
        }}
      />
      {#if filterQuery}
        <button class="clear-btn" onclick={() => onFilterChange("")} title="Clear filter">
          <Icon name="x" size={12} />
        </button>
      {/if}
    </div>

    <button
      class="icon-btn"
      class:btn-active={showHidden}
      onclick={onToggleHidden}
      title={showHidden ? "Hide hidden files" : "Show hidden files"}
    >
      <Icon name="eye" size={15} color={showHidden ? "var(--accent)" : "currentColor"} />
    </button>

    <button
      class="icon-btn"
      class:btn-active={themeOpen}
      onclick={onToggleTheme}
      title="Customize & Themes (Ctrl+,)"
    >
      <Icon name="palette" size={15} color={themeOpen ? "var(--accent)" : "currentColor"} />
    </button>
  </div>
</header>

<style>
  .topbar {
    height: 44px;
    background: var(--surface);
    backdrop-filter: var(--surface-blur);
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 0 9px;
    flex-shrink: 0;
  }

  .nav-buttons,
  .sort-group,
  .view-group {
    display: flex;
    align-items: center;
    gap: 2px;
  }

  .sort-group,
  .view-group {
    border: 1px solid var(--border);
    background: var(--bg);
    height: 30px;
    padding: 0 3px;
  }

  .sort-select {
    background: var(--bg);
    color: var(--text);
    border: none;
    outline: none;
    font-size: 13px;
    padding: 0 5px;
    height: 26px;
    cursor: pointer;
  }

  .icon-btn {
    width: 28px;
    height: 26px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid transparent;
    color: var(--text);
    transition: background 80ms linear, border-color 80ms linear;
  }

  .icon-btn:hover:not(:disabled) {
    background: var(--surface-hover);
    border-color: var(--border);
  }

  .icon-btn:disabled {
    opacity: 0.35;
    cursor: default;
  }

  .icon-btn.btn-active {
    background: var(--accent-dim);
    border-color: var(--accent);
  }

  .path-bar {
    flex: 1;
    height: 30px;
    background: var(--bg);
    border: 1px solid var(--border);
    display: flex;
    align-items: center;
    padding: 0 9px;
    overflow: hidden;
    cursor: text;
    min-width: 130px;
  }

  .path-bar:focus-within {
    border-color: var(--accent);
  }

  .path-input {
    width: 100%;
    font-family: var(--font-mono);
    font-size: 13px;
    color: var(--text);
  }

  .breadcrumbs {
    display: flex;
    align-items: center;
    gap: 2px;
    overflow-x: auto;
    scrollbar-width: none;
    white-space: nowrap;
  }

  .breadcrumbs::-webkit-scrollbar {
    display: none;
  }

  .crumb {
    padding: 2px 6px;
    font-size: 13px;
    color: var(--text);
    transition: background 80ms linear;
  }

  .crumb:hover {
    background: var(--surface-hover);
    color: var(--accent);
  }

  .sep {
    color: var(--muted);
    font-size: 12px;
  }

  .right-controls {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .search-box {
    width: 184px;
    height: 30px;
    background: var(--bg);
    border: 1px solid var(--border);
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 0 7px;
  }

  .search-box:focus-within,
  .search-box.search-active {
    border-color: var(--accent);
  }

  .search-input {
    width: 100%;
    font-size: 13px;
    color: var(--text);
  }

  .search-input::placeholder {
    color: var(--muted);
  }

  .clear-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--muted);
    padding: 2px;
  }

  .clear-btn:hover {
    color: var(--text);
  }
</style>
