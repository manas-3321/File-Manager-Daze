<script lang="ts">
  import { convertFileSrc } from "@tauri-apps/api/core";
  import type { FileEntry, SortDir, SortField, ViewMode } from "../types";
  import { formatBytes, formatDate, getFileIcon, getIconColor, getTypeLabel, isImageExt } from "../format";
  import Icon from "./Icon.svelte";

  interface Props {
    entries: FileEntry[];
    selectedIndex: number;
    sortField: SortField;
    sortDir: SortDir;
    viewMode: ViewMode;
    loading: boolean;
    error: string | null;
    isSystemDir: boolean;
    listRowHeight: number;
    onSelect: (index: number) => void;
    onOpen: (entry: FileEntry) => void;
    onSort: (field: SortField) => void;
    onGoUp: () => void;
    onContextMenu: (e: MouseEvent, entry: FileEntry | null) => void;
  }

  let {
    entries,
    selectedIndex,
    sortField,
    sortDir,
    viewMode,
    loading,
    error,
    isSystemDir,
    listRowHeight,
    onSelect,
    onOpen,
    onSort,
    onGoUp,
    onContextMenu,
  }: Props = $props();

  const GRID_MD_TILE_W = 122;
  const GRID_MD_ROW_H = 112;
  const GRID_LG_TILE_W = 164;
  const GRID_LG_ROW_H = 146;
  const OVERSCAN_ROWS = 10;

  let viewportEl = $state<HTMLDivElement | null>(null);
  let scrollTop = $state(0);
  let viewportHeight = $state(600);
  let viewportWidth = $state(900);

  $effect(() => {
    const el = viewportEl;
    if (!el) return;
    const ro = new ResizeObserver((recs) => {
      for (const r of recs) {
        viewportHeight = r.contentRect.height;
        viewportWidth = r.contentRect.width;
      }
    });
    ro.observe(el);
    viewportHeight = el.clientHeight;
    viewportWidth = el.clientWidth;
    return () => ro.disconnect();
  });

  export function scrollToTop() {
    if (viewportEl) {
      viewportEl.scrollTop = 0;
      scrollTop = 0;
    }
  }

  const isGrid = $derived(viewMode !== "list");
  const rowHeight = $derived(
    viewMode === "grid-lg" ? GRID_LG_ROW_H : viewMode === "grid-md" ? GRID_MD_ROW_H : listRowHeight,
  );
  const tileWidth = $derived(viewMode === "grid-lg" ? GRID_LG_TILE_W : GRID_MD_TILE_W);
  const columns = $derived(
    isGrid ? Math.max(1, Math.floor((viewportWidth - 16) / tileWidth)) : 1,
  );
  const totalRows = $derived(Math.ceil(entries.length / columns));
  const totalHeight = $derived(totalRows * rowHeight);

  const startRow = $derived(Math.max(0, Math.floor(scrollTop / rowHeight) - OVERSCAN_ROWS));
  const visibleRowCount = $derived(Math.ceil(viewportHeight / rowHeight) + OVERSCAN_ROWS * 2);
  const endRow = $derived(Math.min(totalRows, startRow + visibleRowCount));

  const startIndex = $derived(startRow * columns);
  const endIndex = $derived(Math.min(entries.length, endRow * columns));
  const offsetY = $derived(startRow * rowHeight);
  const visibleEntries = $derived(entries.slice(startIndex, endIndex));

  function handleScroll() {
    if (viewportEl) {
      scrollTop = viewportEl.scrollTop;
    }
  }

  function ensureVisible(index: number) {
    if (!viewportEl) return;
    const row = Math.floor(index / columns);
    const rowTop = row * rowHeight;
    const rowBottom = rowTop + rowHeight;
    if (rowTop < viewportEl.scrollTop) {
      viewportEl.scrollTop = rowTop;
    } else if (rowBottom > viewportEl.scrollTop + viewportHeight) {
      viewportEl.scrollTop = rowBottom - viewportHeight;
    }
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (entries.length === 0) {
      if (e.key === "Backspace") {
        e.preventDefault();
        onGoUp();
      }
      return;
    }

    const pageRows = Math.max(1, Math.floor(viewportHeight / rowHeight) - 1);
    const cur = selectedIndex < 0 ? 0 : selectedIndex;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = Math.min(entries.length - 1, selectedIndex < 0 ? 0 : cur + columns);
      onSelect(next);
      ensureVisible(next);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev = Math.max(0, selectedIndex < 0 ? 0 : cur - columns);
      onSelect(prev);
      ensureVisible(prev);
    } else if (e.key === "ArrowRight" && isGrid) {
      e.preventDefault();
      const next = Math.min(entries.length - 1, selectedIndex < 0 ? 0 : cur + 1);
      onSelect(next);
      ensureVisible(next);
    } else if (e.key === "ArrowLeft" && isGrid) {
      e.preventDefault();
      const prev = Math.max(0, cur - 1);
      onSelect(prev);
      ensureVisible(prev);
    } else if (e.key === "PageDown") {
      e.preventDefault();
      const next = Math.min(entries.length - 1, cur + pageRows * columns);
      onSelect(next);
      ensureVisible(next);
    } else if (e.key === "PageUp") {
      e.preventDefault();
      const prev = Math.max(0, cur - pageRows * columns);
      onSelect(prev);
      ensureVisible(prev);
    } else if (e.key === "Home") {
      e.preventDefault();
      onSelect(0);
      ensureVisible(0);
    } else if (e.key === "End") {
      e.preventDefault();
      const last = entries.length - 1;
      onSelect(last);
      ensureVisible(last);
    } else if (e.key === "Enter" && selectedIndex >= 0 && selectedIndex < entries.length) {
      e.preventDefault();
      onOpen(entries[selectedIndex]);
    } else if (e.key === "Backspace") {
      e.preventDefault();
      onGoUp();
    }
  }

  function sortIndicator(field: SortField): string {
    if (sortField !== field) return "";
    return sortDir === "asc" ? " ▲" : " ▼";
  }
</script>

<div class="list-wrapper">
  {#if isSystemDir}
    <div class="system-banner">
      <Icon name="warning" size={14} color="#FFA31A" />
      <span>System directory — modify files with caution.</span>
    </div>
  {/if}

  {#if !isGrid}
    <div class="header-row">
      <button class="col-head col-name" onclick={() => onSort("name")}>
        Name{sortIndicator("name")}
      </button>
      <button class="col-head col-size" onclick={() => onSort("size")}>
        Size{sortIndicator("size")}
      </button>
      <button class="col-head col-date" onclick={() => onSort("modified")}>
        Modified{sortIndicator("modified")}
      </button>
      <button class="col-head col-type" onclick={() => onSort("type")}>
        Type{sortIndicator("type")}
      </button>
    </div>
  {/if}

  {#if error}
    <div class="state-box error-box">
      <Icon name="warning" size={18} color="#E63312" />
      <span>{error}</span>
    </div>
  {:else if !loading && entries.length === 0}
    <div class="state-box">
      <span>This folder is empty.</span>
    </div>
  {:else}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div
      bind:this={viewportEl}
      class="viewport"
      tabindex="0"
      role="listbox"
      onscroll={handleScroll}
      onkeydown={handleKeyDown}
      oncontextmenu={(e) => {
        e.preventDefault();
        onContextMenu(e, null);
      }}
    >
      <div class="spacer" style={`height:${totalHeight}px`}>
        <div
          class="slice"
          class:grid-slice={isGrid}
          style={`transform:translateY(${offsetY}px);${isGrid ? `grid-template-columns:repeat(${columns}, minmax(0, 1fr));` : ""}`}
        >
          {#each visibleEntries as entry, i (entry.path)}
            {@const idx = startIndex + i}
            {@const selected = idx === selectedIndex}
            {@const iconName = getFileIcon(entry.isDir, entry.isSymlink, entry.extension)}
            {@const iconColor = getIconColor(iconName)}

            {#if isGrid}
              <div
                class="grid-tile"
                class:grid-lg={viewMode === "grid-lg"}
                class:selected
                class:hidden-item={entry.isHidden}
                role="option"
                tabindex="-1"
                aria-selected={selected}
                onclick={() => onSelect(idx)}
                ondblclick={() => onOpen(entry)}
                onkeydown={(e) => e.key === "Enter" && onOpen(entry)}
                oncontextmenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onSelect(idx);
                  onContextMenu(e, entry);
                }}
                title={entry.name}
              >
                {#if !entry.isDir && !entry.isSymlink && isImageExt(entry.extension)}
                  <div class="thumb-frame" class:thumb-frame-lg={viewMode === "grid-lg"}>
                    <img
                      class="thumb"
                      src={convertFileSrc(entry.path)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                {:else}
                  <div class="thumb-frame" class:thumb-frame-lg={viewMode === "grid-lg"}>
                    <Icon
                      name={iconName}
                      size={viewMode === "grid-lg" ? 44 : 30}
                      color={iconColor}
                    />
                  </div>
                {/if}
                <span class="tile-name">{entry.name}</span>
                {#if !entry.isDir}
                  <span class="tile-meta">{formatBytes(entry.size)}</span>
                {/if}
              </div>
            {:else}
              <div
                class="row"
                class:selected
                class:striped={idx % 2 === 1}
                class:hidden-item={entry.isHidden}
                role="option"
                tabindex="-1"
                aria-selected={selected}
                onclick={() => onSelect(idx)}
                ondblclick={() => onOpen(entry)}
                onkeydown={(e) => e.key === "Enter" && onOpen(entry)}
                oncontextmenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onSelect(idx);
                  onContextMenu(e, entry);
                }}
              >
                <div class="cell col-name">
                  <Icon name={iconName} size={14} color={iconColor} />
                  <span class="name-text" title={entry.name}>{entry.name}</span>
                </div>
                <div class="cell col-size">
                  {entry.isDir ? "—" : formatBytes(entry.size)}
                </div>
                <div class="cell col-date">
                  {formatDate(entry.modifiedMs)}
                </div>
                <div class="cell col-type">
                  {getTypeLabel(entry.isDir, entry.isSymlink, entry.extension)}
                </div>
              </div>
            {/if}
          {/each}
        </div>
      </div>
    </div>
  {/if}
</div>

<style>
  .list-wrapper {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    background: transparent;
  }

  .system-banner {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 5px 12px;
    background: rgba(255, 163, 26, 0.08);
    border-bottom: 1px solid var(--border);
    color: var(--amber);
    font-size: 12px;
    flex-shrink: 0;
  }

  .header-row {
    height: 30px;
    display: flex;
    align-items: center;
    background: var(--surface);
    border-bottom: 1px solid var(--border);
    padding: 0 11px;
    flex-shrink: 0;
  }

  .col-head {
    text-align: left;
    font-size: 12px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--muted);
    padding: 4px 7px;
    transition: color 80ms linear;
  }

  .col-head:hover {
    color: var(--text);
  }

  .viewport {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    position: relative;
    outline: none;
  }

  .viewport:focus-visible {
    box-shadow: inset 0 0 0 1px var(--accent);
  }

  .spacer {
    position: relative;
    width: 100%;
  }

  .slice {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    will-change: transform;
  }

  .grid-slice {
    display: grid;
    padding: 0 8px;
  }

  .grid-tile {
    height: 112px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    gap: 5px;
    padding: 8px 6px;
    border: 1px solid transparent;
    cursor: default;
    overflow: hidden;
  }

  .grid-tile.grid-lg {
    height: 146px;
    gap: 6px;
    padding: 10px 8px;
  }

  .grid-tile:hover {
    background: var(--surface-hover);
  }

  .grid-tile.selected {
    background: var(--accent-dim);
    border-color: var(--accent);
    box-shadow: var(--glow);
  }

  .grid-tile.hidden-item {
    opacity: 0.6;
  }

  .tile-name {
    width: 100%;
    text-align: center;
    font-size: 13px;
    line-height: 1.3;
    flex-shrink: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tile-meta {
    font-size: 11px;
    line-height: 1.2;
    flex-shrink: 0;
    color: var(--muted);
  }

  .thumb-frame {
    width: 80px;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .thumb-frame.thumb-frame-lg {
    width: 124px;
    height: 76px;
  }

  .thumb {
    max-width: 100%;
    max-height: 100%;
    width: auto;
    height: auto;
    object-fit: contain;
    border: 1px solid var(--border);
    background: var(--surface);
  }

  .row {
    height: var(--row-h);
    display: flex;
    align-items: center;
    padding: 0 10px;
    border-left: 2px solid transparent;
    border-radius: var(--radius);
    cursor: default;
  }

  .row.striped {
    background: var(--stripe);
  }

  .row:hover {
    background: var(--surface-hover);
  }

  .row.selected {
    background: var(--accent-dim);
    border-left-color: var(--accent);
    box-shadow: var(--glow);
  }

  .row.hidden-item {
    opacity: 0.6;
  }

  .cell {
    padding: 0 6px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .col-name {
    flex: 1;
    min-width: 180px;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .name-text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .col-size {
    width: 95px;
    text-align: right;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }

  .col-date {
    width: 145px;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }

  .col-type {
    width: 120px;
    color: var(--muted);
  }

  .state-box {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    color: var(--muted);
    padding: 24px;
  }

  .error-box {
    color: var(--danger);
  }
</style>
