<script lang="ts">
  import type { DriveInfo, PinnedItem, QuickAccessItem } from "../types";
  import { formatBytes } from "../format";
  import Icon from "./Icon.svelte";

  interface Props {
    quickAccess: QuickAccessItem[];
    pinned: PinnedItem[];
    drives: DriveInfo[];
    currentPath: string;
    onNavigate: (path: string) => void;
    onUnpin: (path: string) => void;
  }

  let { quickAccess, pinned, drives, currentPath, onNavigate, onUnpin }: Props = $props();

  function isActive(targetPath: string): boolean {
    return currentPath.toLowerCase() === targetPath.toLowerCase();
  }

  function usedPct(d: DriveInfo): number {
    if (!d.totalBytes) return 0;
    return Math.min(100, Math.round(((d.totalBytes - d.freeBytes) / d.totalBytes) * 100));
  }
</script>

<aside class="sidebar">
  <div class="brand">
    <Icon name="flame" size={16} color="#FF5A1F" />
    <span class="brand-name">DAZE</span>
  </div>

  {#if pinned.length > 0}
    <div class="section">
      <div class="section-title">Pinned</div>
      {#each pinned as item (item.path)}
        <div class="pinned-row" class:active={isActive(item.path)}>
          <button
            class="nav-item pinned-btn"
            onclick={() => onNavigate(item.path)}
            title={item.path}
          >
            <Icon name="pin" size={13} color={isActive(item.path) ? "#FF5A1F" : "#FFA31A"} />
            <span class="label">{item.label}</span>
          </button>
          <button
            class="unpin-btn"
            onclick={() => onUnpin(item.path)}
            title="Unpin"
            aria-label={`Unpin ${item.label}`}
          >
            <Icon name="x" size={12} />
          </button>
        </div>
      {/each}
    </div>
  {/if}

  <div class="section">
    <div class="section-title">Quick Access</div>
    {#each quickAccess as item (item.path)}
      <button
        class="nav-item"
        class:active={isActive(item.path)}
        onclick={() => onNavigate(item.path)}
        title={item.path}
      >
        <Icon name={item.icon} size={14} color={isActive(item.path) ? "#FF5A1F" : "#8A8A8A"} />
        <span class="label">{item.label}</span>
      </button>
    {/each}
  </div>

  <div class="section">
    <div class="section-title">Drives</div>
    {#each drives as drive (drive.mountPoint)}
      {@const pct = usedPct(drive)}
      <button
        class="drive-item"
        class:active={isActive(drive.mountPoint)}
        onclick={() => onNavigate(drive.mountPoint)}
        title={`${drive.mountPoint} — ${formatBytes(drive.freeBytes)} free of ${formatBytes(drive.totalBytes)}`}
      >
        <div class="drive-row">
          <Icon name="drive" size={14} color={isActive(drive.mountPoint) ? "#FF5A1F" : "#8A8A8A"} />
          <span class="label">{drive.name}</span>
        </div>
        {#if drive.totalBytes > 0}
          <div class="bar-track">
            <div
              class="bar-fill"
              class:bar-warn={pct >= 90}
              style={`width:${pct}%`}
            ></div>
          </div>
          <div class="drive-meta">
            {formatBytes(drive.freeBytes)} free / {formatBytes(drive.totalBytes)}
          </div>
        {/if}
      </button>
    {/each}
  </div>
</aside>

<style>
  .sidebar {
    width: var(--sidebar-w);
    min-width: var(--sidebar-w);
    background: var(--surface);
    backdrop-filter: var(--surface-blur);
    border-right: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    overflow-y: auto;
  }

  .brand {
    height: 44px;
    padding: 0 13px;
    display: flex;
    align-items: center;
    gap: 9px;
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }

  .brand-name {
    font-weight: 700;
    font-size: 14px;
    letter-spacing: 0.1em;
    color: var(--text);
  }

  .section {
    padding: 11px 7px 7px;
  }

  .section-title {
    font-size: 12px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--muted);
    padding: 0 9px 7px;
  }

  .nav-item,
  .drive-item {
    width: 100%;
    text-align: left;
    padding: 7px 9px;
    display: flex;
    flex-direction: column;
    gap: 5px;
    border-left: 2px solid transparent;
    transition: background 80ms linear;
  }

  .nav-item {
    flex-direction: row;
    align-items: center;
    gap: 8px;
  }

  .nav-item:hover,
  .drive-item:hover {
    background: var(--surface-hover);
  }

  .nav-item.active,
  .drive-item.active {
    background: var(--accent-dim);
    border-left-color: var(--accent);
    color: var(--text);
  }

  .drive-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .bar-track {
    height: 3px;
    width: 100%;
    background: var(--border);
  }

  .bar-fill {
    height: 100%;
    background: var(--accent-grad);
  }

  .bar-fill.bar-warn {
    background: var(--danger);
  }

  .drive-meta {
    font-size: 12px;
    color: var(--muted);
  }

  .pinned-row {
    display: flex;
    align-items: center;
    border-left: 2px solid transparent;
  }

  .pinned-row.active {
    background: var(--accent-dim);
    border-left-color: var(--accent);
  }

  .pinned-row:hover {
    background: var(--surface-hover);
  }

  .pinned-btn {
    flex: 1;
    min-width: 0;
    border-left: none;
  }

  .pinned-btn:hover {
    background: transparent;
  }

  .unpin-btn {
    width: 22px;
    height: 22px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--muted);
    opacity: 0;
    transition: opacity 80ms linear, color 80ms linear;
  }

  .pinned-row:hover .unpin-btn {
    opacity: 1;
  }

  .unpin-btn:hover {
    color: var(--danger);
  }
</style>
