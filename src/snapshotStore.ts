import { SnapshotData, SnapshotEntry } from "./types";

export class SnapshotStore {
  private data: SnapshotData;

  constructor(data?: SnapshotData) {
    this.data = data ?? { snapshots: {} };
  }

  getSnapshot(path: string): SnapshotEntry | undefined {
    return this.data.snapshots[path];
  }

  setSnapshot(path: string, entry: SnapshotEntry) {
    this.data.snapshots[path] = entry;
  }

  removeSnapshot(path: string) {
    delete this.data.snapshots[path];
  }

  getData(): SnapshotData {
    return this.data;
  }

  resetSnapshot(path: string, content: string) {
    this.data.snapshots[path] = { content };
  }
}
