// The files of an export that the browser saves. With the File System Access API (Chrome, Edge) the person picks the place
// first, and the MP4 goes to disk while it grows. Other browsers keep the MP4 in memory and download it at the end.

interface FilePickers {
  showSaveFilePicker?: (o: { id: string; startIn: string; suggestedName: string; types: { description: string; accept: Record<string, string[]> }[] }) => Promise<FileSystemFileHandle>;
  showDirectoryPicker?: (o: { id: string; startIn: string; mode: 'readwrite' }) => Promise<FileSystemDirectoryHandle>;
}

export interface SaveFile {
  name: string;
  /** Makes or opens the file on disk. Null: the browser downloads the file at the end. */
  open: (() => Promise<FileSystemFileHandle>) | null;
}

/**
 * Asks where the files `names` go: a save dialog for one file, a folder dialog for more. Call it in the click that starts the
 * export: the dialogs need one. Null: the person closed the dialog.
 */
export async function pickSaveFiles(names: string[]): Promise<SaveFile[] | null> {
  const pickers = window as unknown as FilePickers;
  const at = { id: 'pve-export', startIn: 'videos' };
  try {
    if (names.length === 1 && pickers.showSaveFilePicker) {
      const handle = await pickers.showSaveFilePicker({ ...at, suggestedName: names[0]!, types: [{ description: 'MP4 video', accept: { 'video/mp4': ['.mp4'] } }] });
      return [{ name: handle.name, open: async () => handle }];
    }
    if (names.length > 1 && pickers.showDirectoryPicker) {
      const dir = await pickers.showDirectoryPicker({ ...at, mode: 'readwrite' });
      return names.map((name) => ({ name, open: () => dir.getFileHandle(name, { create: true }) }));
    }
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return null;
    throw e;
  }
  return names.map((name) => ({ name, open: null }));
}

/** Downloads `blob` as `name`. */
export function download(blob: Blob, name: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  // (the browser reads the URL after the click)
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}
