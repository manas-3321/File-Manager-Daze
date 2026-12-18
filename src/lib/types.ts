export interface DriveInfo {
  name: string;
  mountPoint: string;
  driveType: string;
  totalBytes: number;
  freeBytes: number;
}

export interface QuickAccessItem {
  label: string;
  path: string;
  icon: string;
}

export interface PinnedItem {
  label: string;
  path: string;
}

export interface FileEntry {
  name: string;
  path: string;
  isDir: boolean;
  isSymlink: boolean;
  isHidden: boolean;
  size: number;
  modifiedMs: number;
  extension: string;
}

export interface DirBatch {
  requestId: number;
  entries: FileEntry[];
  done: boolean;
  totalCount: number;
  error: string | null;
  isSystemDir: boolean;
}

export type SortField = "name" | "size" | "modified" | "type";
export type SortDir = "asc" | "desc";
export type ViewMode = "list" | "grid-md" | "grid-lg";

export interface BreadcrumbSegment {
  label: string;
  path: string;
}
