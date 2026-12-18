<script lang="ts">
  import type { DriveInfo, QuickAccessItem } from "../types";
  import { formatBytes } from "../format";
  import Icon from "./Icon.svelte";

  interface Props {
    quickAccess: QuickAccessItem[];
    drives: DriveInfo[];
    currentPath: string;
    onNavigate: (path: string) => void;
  }

  let { quickAccess, drives, currentPath, onNavigate }: Props = $props();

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
    width: 215px;
    min-width: 215px;
    background: var(--surface);
    border-right: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    overflow-y: auto;
  }

  .brand {
    height: 40px;
    padding: 0 12px;
    display: flex;
    align-items: center;
    gap: 8px;
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }

  .brand-name {
    font-weight: 700;
    font-size: 13px;
    letter-spacing: 0.1em;
    color: var(--text);
  }

  .section {
    padding: 10px 6px 6px;
  }

  .section-title {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--muted);
    padding: 0 8px 6px;
  }

  .nav-item,
  .drive-item {
    width: 100%;
    text-align: left;
    padding: 6px 8px;
    display: flex;
    flex-direction: column;
    gap: 4px;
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
    background: var(--accent);
  }

  .bar-fill.bar-warn {
    background: var(--danger);
  }

  .drive-meta {
    font-size: 11px;
    color: var(--muted);
  }
</style>
