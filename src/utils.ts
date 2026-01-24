import { LogLevel } from "./types";

export function getBasename(path: string): string {
  const parts = path.split("/");
  const file = parts[parts.length - 1] ?? path;
  return file.replace(/\.md$/i, "");
}

export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

export function isoNow(): string {
  return new Date().toISOString();
}

export function shouldIgnorePath(path: string, ignorePatterns: string[]): boolean {
  return ignorePatterns.some((pattern) => path.includes(pattern));
}

export function stripFrontmatter(content: string): string {
  if (!content.startsWith("---")) {
    return content;
  }
  const endIndex = content.indexOf("\n---", 3);
  if (endIndex === -1) {
    return content;
  }
  return content.slice(endIndex + 4);
}

export function stripCodeBlocks(content: string): string {
  return content.replace(/```[\s\S]*?```/g, "");
}

export function extractHeadings(content: string, limit = 50): string[] {
  const headings: string[] = [];
  const lines = content.split(/\r?\n/);
  for (const line of lines) {
    const match = /^(#{1,3})\s+(.*)$/.exec(line.trim());
    if (match) {
      headings.push(`${match[1]} ${match[2].trim()}`);
    }
    if (headings.length >= limit) {
      break;
    }
  }
  return headings;
}

export function createLogger(level: LogLevel) {
  const levels: Record<LogLevel, number> = { error: 0, info: 1, debug: 2 };
  const current = levels[level] ?? 1;

  return {
    error: (message: string, ...args: unknown[]) => {
      if (current >= 0) {
        console.error(`[obsidian-change-log] ${message}`, ...args);
      }
    },
    info: (message: string, ...args: unknown[]) => {
      if (current >= 1) {
        console.info(`[obsidian-change-log] ${message}`, ...args);
      }
    },
    debug: (message: string, ...args: unknown[]) => {
      if (current >= 2) {
        console.debug(`[obsidian-change-log] ${message}`, ...args);
      }
    },
  };
}

export function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const rand = Math.random() * 16;
    const value = char === "x" ? rand : (rand % 4) + 8;
    return Math.floor(value).toString(16);
  });
}
