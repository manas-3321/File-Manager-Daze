<script lang="ts">
  import type { FileEntry } from "../types";
  import Icon from "./Icon.svelte";

  interface Props {
    x: number;
    y: number;
    entry: FileEntry | null;
    isPinned: boolean;
    onClose: () => void;
    onOpen: (entry: FileEntry) => void;
    onCopyPath: (path: string) => void;
    onOpenTerminal: (dirPath: string) => void;
    onTogglePin: (entry: FileEntry) => void;
    onProperties: (entry: FileEntry) => void;
  }

  let {
    x,
    y,
    entry,
    isPinned,
    onClose,
    onOpen,
    onCopyPath,
    onOpenTerminal,
    onTogglePin,
    onProperties,
  }: Props = $props();

  const clampedX = $derived(Math.min(x, window.innerWidth - 210));
  const clampedY = $derived(Math.min(y, window.innerHeight - 220));
</script>

<svelte:window
  onkeydown={(e) => e.key === "Escape" && onClose()}
  onclick={onClose}
/>

<div
  class="menu"
  style={`left:${clampedX}px;top:${clampedY}px`}
  role="menu"
  tabindex="-1"
  onclick={(e) => e.stopPropagation()}
  onkeydown={(e) => e.key === "Escape" && onClose()}
>
  {#if entry}
    <button class="item" onclick={() => { onOpen(entry); onClose(); }}>
      <Icon name={entry.isDir ? "folder" : "file"} size={14} color="#FF5A1F" />
      <span>Open</span>
    </button>

    <button class="item" onclick={() => { onCopyPath(entry.path); onClose(); }}>
      <Icon name="copy" size={14} />
      <span>Copy Path</span>
      <span class="shortcut">Ctrl+Shift+C</span>
    </button>

    {#if entry.isDir}
      <button class="item" onclick={() => { onOpenTerminal(entry.path); onClose(); }}>
        <Icon name="terminal" size={14} />
        <span>Open Terminal Here</span>
      </button>

      <button class="item" onclick={() => { onTogglePin(entry); onClose(); }}>
        <Icon name="pin" size={14} color={isPinned ? "#FFA31A" : "currentColor"} />
        <span>{isPinned ? "Unpin from Sidebar" : "Pin to Sidebar"}</span>
      </button>
    {/if}

    <div class="sep"></div>

    <button class="item" onclick={() => { onProperties(entry); onClose(); }}>
      <Icon name="info" size={14} />
      <span>Properties & Checksum</span>
    </button>
  {:else}
    <button class="item" onclick={() => { onOpenTerminal(""); onClose(); }}>
      <Icon name="terminal" size={14} />
      <span>Open Terminal Here</span>
    </button>
    <button class="item" onclick={() => { onCopyPath(""); onClose(); }}>
      <Icon name="copy" size={14} />
      <span>Copy Folder Path</span>
    </button>
  {/if}
</div>

<style>
  .menu {
    position: fixed;
    z-index: 100;
    width: 222px;
    background: var(--surface);
    border: 1px solid var(--border);
    padding: 5px 0;
    display: flex;
    flex-direction: column;
  }

  .item {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 7px 11px;
    text-align: left;
    font-size: 13px;
    color: var(--text);
    transition: background 80ms linear;
  }

  .item:hover {
    background: var(--accent-dim);
  }

  .shortcut {
    margin-left: auto;
    font-size: 10px;
    color: var(--muted);
  }

  .sep {
    height: 1px;
    background: var(--border);
    margin: 4px 0;
  }
</style>
