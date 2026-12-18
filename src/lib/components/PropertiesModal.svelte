<script lang="ts">
  import { invoke } from "@tauri-apps/api/core";
  import type { FileEntry } from "../types";
  import { formatBytes, formatDate, getTypeLabel } from "../format";
  import Icon from "./Icon.svelte";

  interface Props {
    entry: FileEntry;
    onClose: () => void;
  }

  let { entry, onClose }: Props = $props();

  let sha256 = $state<string | null>(null);
  let hashing = $state(false);
  let hashError = $state<string | null>(null);
  let copied = $state(false);

  async function runHash() {
    hashing = true;
    hashError = null;
    try {
      sha256 = await invoke<string>("compute_sha256", { path: entry.path });
    } catch (err) {
      hashError = String(err);
    } finally {
      hashing = false;
    }
  }

  async function copyHash() {
    if (!sha256) return;
    await navigator.clipboard.writeText(sha256);
    copied = true;
    setTimeout(() => (copied = false), 1200);
  }
</script>

<svelte:window onkeydown={(e) => e.key === "Escape" && onClose()} />

<div class="backdrop" role="presentation" onclick={onClose}>
  <div
    class="modal"
    role="dialog"
    aria-label="File Properties"
    tabindex="-1"
    onclick={(e) => e.stopPropagation()}
    onkeydown={(e) => e.key === "Escape" && onClose()}
  >
    <div class="modal-head">
      <div class="title">
        <Icon name="info" size={15} color="#FF5A1F" />
        <span>Properties</span>
      </div>
      <button class="close-btn" onclick={onClose} aria-label="Close">
        <Icon name="x" size={15} />
      </button>
    </div>

    <div class="modal-body">
      <div class="kv">
        <span class="k">Name</span>
        <span class="v mono">{entry.name}</span>
      </div>
      <div class="kv">
        <span class="k">Path</span>
        <span class="v mono">{entry.path}</span>
      </div>
      <div class="kv">
        <span class="k">Type</span>
        <span class="v">{getTypeLabel(entry.isDir, entry.isSymlink, entry.extension)}</span>
      </div>
      <div class="kv">
        <span class="k">Size</span>
        <span class="v">{entry.isDir ? "Folder" : `${formatBytes(entry.size)} (${entry.size.toLocaleString()} bytes)`}</span>
      </div>
      <div class="kv">
        <span class="k">Modified</span>
        <span class="v">{formatDate(entry.modifiedMs)}</span>
      </div>
      <div class="kv">
        <span class="k">Attributes</span>
        <span class="v">
          {entry.isHidden ? "Hidden" : "Visible"}{entry.isSymlink ? ", Symlink / Junction" : ""}
        </span>
      </div>

      {#if !entry.isDir}
        <div class="hash-section">
          <div class="hash-head">
            <span class="k">SHA-256</span>
            {#if !sha256}
              <button class="primary-btn" onclick={runHash} disabled={hashing}>
                {hashing ? "Computing…" : "Compute SHA-256"}
              </button>
            {:else}
              <button class="secondary-btn" onclick={copyHash}>
                {copied ? "Copied" : "Copy Hash"}
              </button>
            {/if}
          </div>
          {#if sha256}
            <div class="hash-box mono">{sha256}</div>
          {:else if hashError}
            <div class="hash-error">{hashError}</div>
          {/if}
        </div>
      {/if}
    </div>
  </div>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 200;
    background: rgba(0, 0, 0, 0.65);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .modal {
    width: 520px;
    max-width: 92vw;
    background: var(--surface);
    border: 1px solid var(--border);
    display: flex;
    flex-direction: column;
  }

  .modal-head {
    height: 40px;
    padding: 0 12px;
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 600;
  }

  .close-btn {
    color: var(--muted);
    padding: 4px;
  }

  .close-btn:hover {
    color: var(--text);
  }

  .modal-body {
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .kv {
    display: flex;
    gap: 12px;
    font-size: 13px;
  }

  .k {
    width: 82px;
    flex-shrink: 0;
    color: var(--muted);
  }

  .v {
    flex: 1;
    word-break: break-all;
    user-select: text;
  }

  .mono {
    font-family: var(--font-mono);
    font-size: 11px;
  }

  .hash-section {
    margin-top: 6px;
    padding-top: 10px;
    border-top: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .hash-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .primary-btn {
    background: var(--accent);
    color: #0d0d0d;
    font-weight: 600;
    font-size: 12px;
    padding: 5px 10px;
  }

  .primary-btn:disabled {
    opacity: 0.6;
  }

  .secondary-btn {
    border: 1px solid var(--border);
    background: var(--bg);
    color: var(--text);
    font-size: 12px;
    padding: 4px 10px;
  }

  .secondary-btn:hover {
    border-color: var(--accent);
  }

  .hash-box {
    background: var(--bg);
    border: 1px solid var(--border);
    padding: 8px;
    word-break: break-all;
    user-select: text;
    color: var(--amber);
  }

  .hash-error {
    color: var(--danger);
    font-size: 12px;
  }
</style>
