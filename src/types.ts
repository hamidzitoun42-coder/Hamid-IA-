export type Language = 'ary' | 'ar' | 'fr' | 'en';
export type ThemeMode = 'dark' | 'light';
export type AppView =
  | 'home'
  | 'chat'
  | 'voice'
  | 'images'
  | 'docs'
  | 'writing'
  | 'memory'
  | 'game'
  | 'settings';

export type ThinkingLevel = 'minimal' | 'low' | 'medium' | 'high';
export type ChatModelId = 'gemini-helium' | 'gemini-3.5-flash-lite';
export type ConnectionPreference = 'auto' | 'online' | 'offline';
export type TtsEngine = 'browser' | 'cloud';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  error?: boolean;
  stopped?: boolean;
  model?: string;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  language: Language;
  createdAt: number;
  updatedAt: number;
}

export interface MemoryItem {
  id: string;
  text: string;
  category: 'preference' | 'fact' | 'style' | 'goal';
  enabled: boolean;
  createdAt: number;
}

export interface SavedImage {
  id: string;
  prompt: string;
  imageUrl: string;
  aspectRatio: string;
  createdAt: number;
}

export interface UsageStats {
  totalRequests: number;
  chatMessages: number;
  docsAnalyzed: number;
  imagesAnalyzed: number;
  imagesGenerated: number;
  approxTokens: number;
  lastResetAt: number;
}

export interface AppSettings {
  language: Language;
  theme: ThemeMode;
  chatModel: ChatModelId;
  thinkingLevel: ThinkingLevel;
  connectionPreference: ConnectionPreference;
  useMemoryInChat: boolean;
  ttsEngine: TtsEngine;
  cloudVoice: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';
  speechRate: number;
  speechLocale: string;
  handsFreeVoice: boolean;
}

export interface ServerStatus {
  online: boolean;
  configured: boolean;
  models: {
    chat: string;
    imageAnalyze: string;
    imageGenerate: string;
    documents: string;
    transcribe: string;
    tts: string;
  };
  timestamp?: string;
}
