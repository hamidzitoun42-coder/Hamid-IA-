import type { AppSettings, Conversation, MemoryItem, SavedImage, UsageStats } from './types';

const KEYS = {
  conversations: 'hamyd_conversations_v1',
  memories: 'hamyd_memories_v1',
  settings: 'hamyd_settings_v1',
  images: 'hamyd_images_v1',
  usage: 'hamyd_usage_v1',
};

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'ary',
  theme: 'dark',
  chatModel: 'gemini-helium',
  thinkingLevel: 'minimal',
  connectionPreference: 'auto',
  useMemoryInChat: true,
  ttsEngine: 'browser',
  cloudVoice: 'Kore',
  speechRate: 1.0,
  speechLocale: 'ar-MA',
  handsFreeVoice: false,
};

export const DEFAULT_USAGE: UsageStats = {
  totalRequests: 0,
  chatMessages: 0,
  docsAnalyzed: 0,
  imagesAnalyzed: 0,
  imagesGenerated: 0,
  approxTokens: 0,
  lastResetAt: Date.now(),
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Handle storage quota gracefully
  }
}

export const loadConversations = (): Conversation[] =>
  safeRead<Conversation[]>(KEYS.conversations, []);

export const saveConversations = (items: Conversation[]): void =>
  safeWrite(KEYS.conversations, items);

export const loadMemories = (): MemoryItem[] =>
  safeRead<MemoryItem[]>(KEYS.memories, []);

export const saveMemories = (items: MemoryItem[]): void =>
  safeWrite(KEYS.memories, items);

export const loadSettings = (): AppSettings => ({
  ...DEFAULT_SETTINGS,
  ...safeRead<Partial<AppSettings>>(KEYS.settings, {}),
});

export const saveSettings = (settings: AppSettings): void =>
  safeWrite(KEYS.settings, settings);

export const loadSavedImages = (): SavedImage[] =>
  safeRead<SavedImage[]>(KEYS.images, []);

export const saveSavedImages = (items: SavedImage[]): void =>
  safeWrite(KEYS.images, items.slice(0, 12));

export const loadUsage = (): UsageStats => ({
  ...DEFAULT_USAGE,
  ...safeRead<Partial<UsageStats>>(KEYS.usage, {}),
});

export const saveUsage = (stats: UsageStats): void =>
  safeWrite(KEYS.usage, stats);

export function recordUsage(patch: Partial<Omit<UsageStats, 'lastResetAt'>>): UsageStats {
  const current = loadUsage();
  const updated: UsageStats = {
    ...current,
    totalRequests: current.totalRequests + (patch.totalRequests ?? 1),
    chatMessages: current.chatMessages + (patch.chatMessages ?? 0),
    docsAnalyzed: current.docsAnalyzed + (patch.docsAnalyzed ?? 0),
    imagesAnalyzed: current.imagesAnalyzed + (patch.imagesAnalyzed ?? 0),
    imagesGenerated: current.imagesGenerated + (patch.imagesGenerated ?? 0),
    approxTokens: current.approxTokens + (patch.approxTokens ?? 0),
  };
  saveUsage(updated);
  return updated;
}

export function getLocalStorageBytes(): number {
  let total = 0;
  try {
    for (const key of Object.values(KEYS)) {
      const value = localStorage.getItem(key);
      if (value) {
        total += (key.length + value.length) * 2;
      }
    }
  } catch {
    return 0;
  }
  return total;
}

export function clearConversationStorage(): void {
  localStorage.removeItem(KEYS.conversations);
}

export function clearAllLocalStorage(): void {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
