export class TFile {
  path: string;

  constructor(path = "") {
    this.path = path;
  }
}

export class Vault {
  getAbstractFileByPath(_path: string): TFile | null {
    return null;
  }

  async read(_file: TFile): Promise<string> {
    return "";
  }

  async create(_path: string, _data: string): Promise<TFile> {
    return new TFile();
  }

  async modify(_file: TFile, _data: string): Promise<void> {
    return;
  }
}

export class Plugin {}
export class PluginSettingTab {}
export class Setting {}
export class Notice {
  constructor(_message?: string) {}
}

export class App {}

export async function requestUrl(): Promise<never> {
  throw new Error("requestUrl is not available in tests.");
}
