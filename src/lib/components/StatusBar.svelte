<script lang="ts">
  import type { FileEntry } from "../types";
  import { formatBytes } from "../format";

  interface Props {
    totalCount: number;
    loading: boolean;
    loadTimeMs: number | null;
    selectedEntry: FileEntry | null;
    isSystemDir: boolean;
  }

  let { totalCount, loading, loadTimeMs, selectedEntry, isSystemDir }: Props = $props();
</script>

<footer class="statusbar">
  <div class="left">
    <span>{totalCount.toLocaleString()} items</span>
    {#if loading}
      <span class="dot">•</span>
      <span class="accent">Streaming…</span>
    {:else if loadTimeMs !== null}
      <span class="dot">•</span>
      <span>{loadTimeMs} ms</span>
    {/if}
    {#if selectedEntry}
      <span class="dot">•</span>
      <span class="selected-info">
        {selectedEntry.name}{selectedEntry.isDir ? "" : ` (${formatBytes(selectedEntry.size)})`}
      </span>
    {/if}
  </div>
  <div class="right">
    {#if isSystemDir}
      <span class="warn-pill">SYSTEM</span>
    {/if}
    <span>Phase 1</span>
  </div>
</footer>

<style>
  .statusbar {
    height: 26px;
    background: var(--surface);
    backdrop-filter: var(--surface-blur);
    border-top: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 11px;
    font-size: 12px;
    color: var(--muted);
    flex-shrink: 0;
  }

  .left,
  .right {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .dot {
    color: var(--border);
  }

  .accent {
    color: var(--accent);
  }

  .selected-info {
    color: var(--text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 400px;
  }

  .warn-pill {
    color: var(--amber);
    border: 1px solid var(--amber);
    padding: 0 4px;
    font-size: 10px;
    letter-spacing: 0.05em;
  }
</style>
