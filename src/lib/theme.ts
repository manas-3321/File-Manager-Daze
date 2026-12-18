export interface ThemeConfig {
  presetId: string;
  bgMode: "solid" | "linear" | "radial";
  bg1: string;
  bg2: string;
  bgAngle: number;
  surface: string;
  surfaceOpacity: number;
  surfaceBlur: number;
  border: string;
  accent: string;
  accent2: string;
  gradientAccent: boolean;
  text: string;
  muted: string;
  glow: boolean;
  rowHeight: number;
  fontSize: number;
  fontMode: "sans" | "mono";
  radius: number;
  sidebarWidth: number;
  stripedRows: boolean;
}

export const DEFAULT_THEME: ThemeConfig = {
  presetId: "blaze",
  bgMode: "solid",
  bg1: "#0d0d0d",
  bg2: "#1f0d07",
  bgAngle: 135,
  surface: "#161616",
  surfaceOpacity: 1,
  surfaceBlur: 0,
  border: "#262626",
  accent: "#ff5a1f",
  accent2: "#ffa31a",
  gradientAccent: false,
  text: "#ededed",
  muted: "#8a8a8a",
  glow: false,
  rowHeight: 30,
  fontSize: 14,
  fontMode: "sans",
  radius: 0,
  sidebarWidth: 232,
  stripedRows: false,
};

export interface ThemePreset {
  id: string;
  name: string;
  config: ThemeConfig;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "blaze",
    name: "Blaze (Default)",
    config: { ...DEFAULT_THEME },
  },
  {
    id: "solar-flare",
    name: "Solar Flare",
    config: {
      ...DEFAULT_THEME,
      presetId: "solar-flare",
      bgMode: "linear",
      bg1: "#0d0806",
      bg2: "#2a0e05",
      bgAngle: 140,
      surface: "#1a0f0b",
      surfaceOpacity: 0.85,
      surfaceBlur: 8,
      border: "#3b1d12",
      accent: "#ff5a1f",
      accent2: "#ffc300",
      gradientAccent: true,
      glow: true,
      radius: 4,
    },
  },
  {
    id: "magma-glass",
    name: "Magma Glass",
    config: {
      ...DEFAULT_THEME,
      presetId: "magma-glass",
      bgMode: "radial",
      bg1: "#290c06",
      bg2: "#08080a",
      bgAngle: 135,
      surface: "#141010",
      surfaceOpacity: 0.68,
      surfaceBlur: 14,
      border: "#35211c",
      accent: "#ff4d1a",
      accent2: "#ff9900",
      gradientAccent: true,
      glow: true,
      radius: 6,
    },
  },
  {
    id: "cyber-neon",
    name: "Cyber Neon",
    config: {
      ...DEFAULT_THEME,
      presetId: "cyber-neon",
      bgMode: "linear",
      bg1: "#070814",
      bg2: "#180b2e",
      bgAngle: 135,
      surface: "#0f1021",
      surfaceOpacity: 0.84,
      surfaceBlur: 10,
      border: "#25264a",
      accent: "#00f0ff",
      accent2: "#ff2a85",
      gradientAccent: true,
      glow: true,
      radius: 4,
    },
  },
  {
    id: "toxic-acid",
    name: "Toxic Acid",
    config: {
      ...DEFAULT_THEME,
      presetId: "toxic-acid",
      bgMode: "linear",
      bg1: "#061009",
      bg2: "#0c2212",
      bgAngle: 150,
      surface: "#0b180f",
      surfaceOpacity: 0.88,
      surfaceBlur: 6,
      border: "#1b3a23",
      accent: "#39ff14",
      accent2: "#c8ff00",
      gradientAccent: true,
      glow: true,
      fontMode: "mono",
      radius: 2,
    },
  },
  {
    id: "arctic-frost",
    name: "Arctic Frost",
    config: {
      ...DEFAULT_THEME,
      presetId: "arctic-frost",
      bgMode: "linear",
      bg1: "#091018",
      bg2: "#122438",
      bgAngle: 130,
      surface: "#0e1926",
      surfaceOpacity: 0.82,
      surfaceBlur: 12,
      border: "#1e354d",
      accent: "#38bdf8",
      accent2: "#818cf8",
      gradientAccent: true,
      glow: true,
      radius: 6,
    },
  },
  {
    id: "blood-moon",
    name: "Blood Moon",
    config: {
      ...DEFAULT_THEME,
      presetId: "blood-moon",
      bgMode: "radial",
      bg1: "#2a070d",
      bg2: "#090406",
      bgAngle: 135,
      surface: "#15090c",
      surfaceOpacity: 0.8,
      surfaceBlur: 8,
      border: "#36131b",
      accent: "#ff2442",
      accent2: "#ff7a00",
      gradientAccent: true,
      glow: true,
      radius: 4,
    },
  },
];

const THEME_STORAGE_KEY = "daze.theme.v2";

export function loadTheme(): ThemeConfig {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_THEME };
    return { ...DEFAULT_THEME, ...(JSON.parse(raw) as Partial<ThemeConfig>) };
  } catch {
    return { ...DEFAULT_THEME };
  }
}

export function saveTheme(theme: ThemeConfig): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(theme));
  } catch {
    // ignore storage errors
  }
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return `rgba(22, 22, 22, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function applyThemeToDom(t: ThemeConfig): void {
  const root = document.documentElement.style;

  const bgImage =
    t.bgMode === "linear"
      ? `linear-gradient(${t.bgAngle}deg, ${t.bg1} 0%, ${t.bg2} 100%)`
      : t.bgMode === "radial"
        ? `radial-gradient(circle at 25% 20%, ${t.bg1} 0%, ${t.bg2} 85%)`
        : "none";

  const accentGrad = t.gradientAccent
    ? `linear-gradient(90deg, ${t.accent} 0%, ${t.accent2} 100%)`
    : t.accent;

  const accentDim = t.gradientAccent
    ? `linear-gradient(90deg, ${hexToRgba(t.accent, 0.22)} 0%, ${hexToRgba(t.accent2, 0.14)} 100%)`
    : hexToRgba(t.accent, 0.15);

  root.setProperty("--bg", t.bg1);
  root.setProperty("--bg-image", bgImage);
  root.setProperty("--surface", hexToRgba(t.surface, t.surfaceOpacity));
  root.setProperty("--surface-solid", t.surface);
  root.setProperty("--surface-hover", hexToRgba(t.text, 0.06));
  root.setProperty("--surface-blur", t.surfaceBlur > 0 ? `blur(${t.surfaceBlur}px)` : "none");
  root.setProperty("--border", t.border);
  root.setProperty("--accent", t.accent);
  root.setProperty("--accent2", t.accent2);
  root.setProperty("--accent-grad", accentGrad);
  root.setProperty("--accent-dim", accentDim);
  root.setProperty("--text", t.text);
  root.setProperty("--muted", t.muted);
  root.setProperty("--glow", t.glow ? `0 0 12px ${hexToRgba(t.accent, 0.35)}` : "none");
  root.setProperty("--row-h", `${t.rowHeight}px`);
  root.setProperty("--font-size", `${t.fontSize}px`);
  root.setProperty(
    "--font-active",
    t.fontMode === "mono" ? "var(--font-mono)" : "var(--font-sans)",
  );
  root.setProperty("--radius", `${t.radius}px`);
  root.setProperty("--sidebar-w", `${t.sidebarWidth}px`);
  root.setProperty("--stripe", t.stripedRows ? hexToRgba(t.text, 0.025) : "transparent");
}
