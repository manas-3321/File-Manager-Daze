import type { BreadcrumbSegment } from "./types";

const SIZE_UNITS = ["B", "KB", "MB", "GB", "TB"];

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const i = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    SIZE_UNITS.length - 1,
  );
  const val = bytes / Math.pow(1024, i);
  return `${i === 0 ? val : val.toFixed(1)} ${SIZE_UNITS[i]}`;
}

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatDate(ms: number): string {
  if (!ms) return "—";
  return dateFormatter.format(new Date(ms));
}

export function getBreadcrumbSegments(fullPath: string): BreadcrumbSegment[] {
  if (!fullPath) return [];

  // Windows path e.g. C:\Users\name
  if (/^[A-Za-z]:/.test(fullPath)) {
    const normalized = fullPath.replace(/\//g, "\\");
    const parts = normalized.split("\\").filter(Boolean);
    const segments: BreadcrumbSegment[] = [];
    let acc = "";
    for (let i = 0; i < parts.length; i++) {
      if (i === 0) {
        acc = `${parts[0]}\\`;
        segments.push({ label: parts[0], path: acc });
      } else {
        acc = `${acc}${acc.endsWith("\\") ? "" : "\\"}${parts[i]}`;
        segments.push({ label: parts[i], path: acc });
      }
    }
    return segments;
  }

  // POSIX path e.g. /home/user
  const parts = fullPath.split("/").filter(Boolean);
  const segments: BreadcrumbSegment[] = [{ label: "/", path: "/" }];
  let acc = "";
  for (const part of parts) {
    acc = `${acc}/${part}`;
    segments.push({ label: part, path: acc });
  }
  return segments;
}

const typeLabelCache = new Map<string, string>();

export function getTypeLabel(isDir: boolean, isSymlink: boolean, ext: string): string {
  if (isSymlink) return isDir ? "Junction / Link" : "Symlink";
  if (isDir) return "Folder";
  if (!ext) return "File";
  let cached = typeLabelCache.get(ext);
  if (!cached) {
    cached = `${ext.toUpperCase()} File`;
    typeLabelCache.set(ext, cached);
  }
  return cached;
}

const EXT_ICON_MAP: Record<string, string> = {
  png: "image", jpg: "image", jpeg: "image", gif: "image", webp: "image", svg: "image", bmp: "image", ico: "image", avif: "image",
  mp4: "video", mkv: "video", avi: "video", mov: "video", webm: "video", wmv: "video",
  mp3: "audio", wav: "audio", flac: "audio", ogg: "audio", aac: "audio", m4a: "audio",
  zip: "archive", rar: "archive", "7z": "archive", tar: "archive", gz: "archive", bz2: "archive", xz: "archive",
  rs: "code", ts: "code", js: "code", svelte: "code", py: "code", go: "code", c: "code", cpp: "code", h: "code", java: "code", cs: "code", json: "code", toml: "code", yaml: "code", yml: "code", html: "code", css: "code", sh: "code", ps1: "code", sql: "code", xml: "code",
  pdf: "doc", doc: "doc", docx: "doc", txt: "doc", md: "doc", rtf: "doc", csv: "doc", xlsx: "doc", pptx: "doc", log: "doc",
  exe: "exe", msi: "exe", bat: "exe", cmd: "exe", appimage: "exe", dmg: "exe",
};

export function getFileIcon(isDir: boolean, isSymlink: boolean, ext: string): string {
  if (isSymlink) return "symlink";
  if (isDir) return "folder";
  return EXT_ICON_MAP[ext] ?? "file";
}

export function isImageExt(ext: string): boolean {
  return EXT_ICON_MAP[ext] === "image";
}

export function getIconColor(icon: string): string {
  switch (icon) {
    case "folder":
      return "#FF5A1F";
    case "symlink":
    case "archive":
      return "#FFA31A";
    case "exe":
      return "#E63312";
    case "image":
    case "video":
    case "audio":
    case "code":
    case "doc":
      return "#EDEDED";
    default:
      return "#8A8A8A";
  }
}
