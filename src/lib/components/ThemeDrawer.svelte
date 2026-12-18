<script lang="ts">
  import { DEFAULT_THEME, THEME_PRESETS, type ThemeConfig } from "../theme";
  import Icon from "./Icon.svelte";

  interface Props {
    theme: ThemeConfig;
    onChange: (next: ThemeConfig) => void;
    onClose: () => void;
  }

  let { theme, onChange, onClose }: Props = $props();

  let copiedJson = $state(false);

  function update<K extends keyof ThemeConfig>(key: K, value: ThemeConfig[K]) {
    onChange({ ...theme, presetId: "custom", [key]: value });
  }

  function applyPreset(presetId: string) {
    const found = THEME_PRESETS.find((p) => p.id === presetId);
    if (found) {
      onChange({ ...found.config });
    }
  }

  function reset() {
    onChange({ ...DEFAULT_THEME });
  }

  async function copyThemeJson() {
    await navigator.clipboard.writeText(JSON.stringify(theme, null, 2));
    copiedJson = true;
    setTimeout(() => (copiedJson = false), 1200);
  }
</script>

<svelte:window onkeydown={(e) => e.key === "Escape" && onClose()} />

<aside class="drawer" aria-label="Theme Customizer">
  <div class="drawer-head">
    <div class="title">
      <Icon name="palette" size={15} color="var(--accent)" />
      <span>Customize & Themes</span>
    </div>
    <button class="icon-btn" onclick={onClose} title="Close">
      <Icon name="x" size={15} />
    </button>
  </div>

  <div class="drawer-body">
    <div class="section">
      <div class="sec-title">Presets</div>
      <div class="preset-grid">
        {#each THEME_PRESETS as preset (preset.id)}
          <button
            class="preset-card"
            class:active={theme.presetId === preset.id}
            onclick={() => applyPreset(preset.id)}
          >
            <span
              class="swatch"
              style={`background:${preset.config.bgMode === "solid" ? preset.config.bg1 : `linear-gradient(135deg, ${preset.config.bg1}, ${preset.config.bg2})`};border-color:${preset.config.accent};`}
            >
              <span
                class="swatch-dot"
                style={`background:${preset.config.gradientAccent ? `linear-gradient(90deg, ${preset.config.accent}, ${preset.config.accent2})` : preset.config.accent};`}
              ></span>
            </span>
            <span class="preset-name">{preset.name}</span>
          </button>
        {/each}
      </div>
    </div>

    <div class="section">
      <div class="sec-title">Background & Gradient</div>
      <div class="row-ctrl">
        <span>Mode</span>
        <div class="seg-group">
          {#each ["solid", "linear", "radial"] as mode (mode)}
            <button
              class="seg-btn"
              class:active={theme.bgMode === mode}
              onclick={() => update("bgMode", mode as ThemeConfig["bgMode"])}
            >
              {mode}
            </button>
          {/each}
        </div>
      </div>

      <div class="row-ctrl">
        <span>Primary BG</span>
        <input type="color" value={theme.bg1} oninput={(e) => update("bg1", (e.target as HTMLInputElement).value)} />
      </div>

      {#if theme.bgMode !== "solid"}
        <div class="row-ctrl">
          <span>Gradient BG</span>
          <input type="color" value={theme.bg2} oninput={(e) => update("bg2", (e.target as HTMLInputElement).value)} />
        </div>
      {/if}

      {#if theme.bgMode === "linear"}
        <div class="row-ctrl">
          <span>Angle ({theme.bgAngle}°)</span>
          <input
            type="range"
            min="0"
            max="360"
            value={theme.bgAngle}
            oninput={(e) => update("bgAngle", Number((e.target as HTMLInputElement).value))}
          />
        </div>
      {/if}
    </div>

    <div class="section">
      <div class="sec-title">Accent & Glass</div>
      <div class="row-ctrl">
        <span>Primary Accent</span>
        <input type="color" value={theme.accent} oninput={(e) => update("accent", (e.target as HTMLInputElement).value)} />
      </div>
      <div class="row-ctrl">
        <span>Secondary Accent</span>
        <input type="color" value={theme.accent2} oninput={(e) => update("accent2", (e.target as HTMLInputElement).value)} />
      </div>
      <div class="row-ctrl">
        <span>Surface</span>
        <input type="color" value={theme.surface} oninput={(e) => update("surface", (e.target as HTMLInputElement).value)} />
      </div>
      <div class="row-ctrl">
        <span>Border</span>
        <input type="color" value={theme.border} oninput={(e) => update("border", (e.target as HTMLInputElement).value)} />
      </div>

      <label class="toggle-ctrl">
        <input
          type="checkbox"
          checked={theme.gradientAccent}
          onchange={(e) => update("gradientAccent", (e.target as HTMLInputElement).checked)}
        />
        <span>Gradient Accents</span>
      </label>

      <label class="toggle-ctrl">
        <input
          type="checkbox"
          checked={theme.glow}
          onchange={(e) => update("glow", (e.target as HTMLInputElement).checked)}
        />
        <span>Neon Glow on Selection</span>
      </label>

      <div class="row-ctrl">
        <span>Panel Opacity ({Math.round(theme.surfaceOpacity * 100)}%)</span>
        <input
          type="range"
          min="0.4"
          max="1"
          step="0.02"
          value={theme.surfaceOpacity}
          oninput={(e) => update("surfaceOpacity", Number((e.target as HTMLInputElement).value))}
        />
      </div>

      <div class="row-ctrl">
        <span>Glass Blur ({theme.surfaceBlur}px)</span>
        <input
          type="range"
          min="0"
          max="20"
          step="1"
          value={theme.surfaceBlur}
          oninput={(e) => update("surfaceBlur", Number((e.target as HTMLInputElement).value))}
        />
      </div>
    </div>

    <div class="section">
      <div class="sec-title">Layout & Typography</div>
      <div class="row-ctrl">
        <span>Row Height ({theme.rowHeight}px)</span>
        <input
          type="range"
          min="22"
          max="40"
          step="1"
          value={theme.rowHeight}
          oninput={(e) => update("rowHeight", Number((e.target as HTMLInputElement).value))}
        />
      </div>

      <div class="row-ctrl">
        <span>Font Size ({theme.fontSize}px)</span>
        <input
          type="range"
          min="11"
          max="16"
          step="1"
          value={theme.fontSize}
          oninput={(e) => update("fontSize", Number((e.target as HTMLInputElement).value))}
        />
      </div>

      <div class="row-ctrl">
        <span>Corner Radius ({theme.radius}px)</span>
        <input
          type="range"
          min="0"
          max="10"
          step="1"
          value={theme.radius}
          oninput={(e) => update("radius", Number((e.target as HTMLInputElement).value))}
        />
      </div>

      <div class="row-ctrl">
        <span>Sidebar ({theme.sidebarWidth}px)</span>
        <input
          type="range"
          min="170"
          max="290"
          step="5"
          value={theme.sidebarWidth}
          oninput={(e) => update("sidebarWidth", Number((e.target as HTMLInputElement).value))}
        />
      </div>

      <div class="row-ctrl">
        <span>Font</span>
        <div class="seg-group">
          <button
            class="seg-btn"
            class:active={theme.fontMode === "sans"}
            onclick={() => update("fontMode", "sans")}
          >
            Sans
          </button>
          <button
            class="seg-btn"
            class:active={theme.fontMode === "mono"}
            onclick={() => update("fontMode", "mono")}
          >
            Mono
          </button>
        </div>
      </div>

      <label class="toggle-ctrl">
        <input
          type="checkbox"
          checked={theme.stripedRows}
          onchange={(e) => update("stripedRows", (e.target as HTMLInputElement).checked)}
        />
        <span>Alternating Row Stripes</span>
      </label>
    </div>
  </div>

  <div class="drawer-foot">
    <button class="foot-btn" onclick={copyThemeJson}>
      {copiedJson ? "Copied JSON" : "Copy Theme JSON"}
    </button>
    <button class="foot-btn danger" onclick={reset}>Reset Default</button>
  </div>
</aside>

<style>
  .drawer {
    width: 335px;
    min-width: 335px;
    background: var(--surface);
    backdrop-filter: var(--surface-blur);
    border-left: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .drawer-head {
    height: 44px;
    padding: 0 12px;
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;
  }

  .title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 600;
  }

  .icon-btn {
    color: var(--muted);
    padding: 4px;
  }

  .icon-btn:hover {
    color: var(--text);
  }

  .drawer-body {
    flex: 1;
    overflow-y: auto;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .section {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .sec-title {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--muted);
  }

  .preset-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
  }

  .preset-card {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 8px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--bg);
    text-align: left;
    font-size: 12px;
  }

  .preset-card:hover {
    border-color: var(--accent);
  }

  .preset-card.active {
    border-color: var(--accent);
    background: var(--accent-dim);
    box-shadow: var(--glow);
  }

  .swatch {
    width: 18px;
    height: 18px;
    border: 1px solid;
    border-radius: var(--radius);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .swatch-dot {
    width: 8px;
    height: 8px;
    border-radius: 99px;
  }

  .preset-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .row-ctrl {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 12px;
  }

  .row-ctrl input[type="color"] {
    width: 34px;
    height: 22px;
    padding: 0;
    border: 1px solid var(--border);
    background: transparent;
    cursor: pointer;
  }

  .row-ctrl input[type="range"] {
    width: 120px;
    accent-color: var(--accent);
  }

  .seg-group {
    display: flex;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    overflow: hidden;
  }

  .seg-btn {
    padding: 3px 8px;
    font-size: 11px;
    text-transform: capitalize;
    color: var(--muted);
  }

  .seg-btn.active {
    background: var(--accent-grad);
    color: #0d0d0d;
    font-weight: 600;
  }

  .toggle-ctrl {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    cursor: pointer;
  }

  .toggle-ctrl input {
    accent-color: var(--accent);
  }

  .drawer-foot {
    padding: 10px 12px;
    border-top: 1px solid var(--border);
    display: flex;
    gap: 8px;
    flex-shrink: 0;
  }

  .foot-btn {
    flex: 1;
    padding: 6px 8px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    font-size: 12px;
    background: var(--bg);
  }

  .foot-btn:hover {
    border-color: var(--accent);
  }

  .foot-btn.danger:hover {
    border-color: var(--danger);
    color: var(--danger);
  }
</style>
