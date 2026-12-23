import React, { useEffect, useState } from 'react';
import {
  Cpu,
  Download,
  HardDrive,
  Moon,
  Shield,
  Smartphone,
  Sun,
  Trash2,
  Wifi,
  WifiOff,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { LANGUAGE_META, type Translations } from '../i18n';
import { formatBytes, getLocalStorageBytes } from '../storage';
import { ANDROID_BLUEPRINT_FILES, downloadAndroidBlueprintBundle } from '../androidBlueprints';
import { BrandMark } from './BrandMark';
import type { AppSettings, Language, ServerStatus, UsageStats } from '../types';

interface SettingsViewProps {
  t: Translations;
  settings: AppSettings;
  isOnline: boolean;
  serverStatus: ServerStatus | null;
  usage: UsageStats;
  conversationCount: number;
  memoryCount: number;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onClearHistory: () => void;
  onClearAllData: () => void;
  onResetUsage: () => void;
}

export function SettingsView({
  t,
  settings,
  isOnline,
  serverStatus,
  usage,
  conversationCount,
  memoryCount,
  onUpdateSettings,
  onClearHistory,
  onClearAllData,
  onResetUsage,
}: SettingsViewProps) {
  const [storageInfo, setStorageInfo] = useState<{ quota?: number; usage?: number } | null>(null);
  const [webGpuAvailable, setWebGpuAvailable] = useState<boolean | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [expandedFile, setExpandedFile] = useState<string | null>(null);
  const [localBytes, setLocalBytes] = useState(() => getLocalStorageBytes());

  useEffect(() => {
    setLocalBytes(getLocalStorageBytes());
    if (navigator.storage?.estimate) {
      navigator.storage
        .estimate()
        .then((est) => setStorageInfo({ quota: est.quota, usage: est.usage }))
        .catch(() => {});
    }
    const navWithGpu = navigator as Navigator & { gpu?: unknown };
    setWebGpuAvailable(Boolean(navWithGpu.gpu));
  }, [conversationCount, memoryCount, usage]);

  const deviceRam = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8 pb-24 lg:pb-12">
      <header className="space-y-1.5">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">{t.settingsTitle}</h1>
        <p className="text-sm text-[var(--text-secondary)]">{t.settingsSubtitle}</p>
      </header>

      {/* Language */}
      <section className="space-y-3 border-b border-[var(--border-subtle)] pb-6">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">{t.settingsLanguage}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {(['ary', 'ar', 'fr', 'en'] as Language[]).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() =>
                onUpdateSettings({
                  language: lang,
                  speechLocale: LANGUAGE_META[lang].speechLocale,
                })
              }
              className={`px-3 py-2.5 rounded-xl border text-sm transition-colors cursor-pointer min-h-[46px] ${
                settings.language === lang
                  ? 'bg-[var(--accent-gold)] text-[var(--accent-on-gold)] border-[var(--accent-gold)] font-semibold'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-gold)]'
              }`}
            >
              {LANGUAGE_META[lang].native}
            </button>
          ))}
        </div>
      </section>

      {/* Appearance */}
      <section className="space-y-3 border-b border-[var(--border-subtle)] pb-6">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">{t.settingsTheme}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onUpdateSettings({ theme: 'dark' })}
            className={`px-4 py-3 rounded-xl border flex items-center gap-3 transition-colors cursor-pointer min-h-[48px] ${
              settings.theme === 'dark'
                ? 'bg-[var(--accent-gold-soft)] border-[var(--border-gold)] text-[var(--accent-gold)] font-semibold'
                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            <Moon className="w-4 h-4 shrink-0" />
            <span>{t.settingsDark}</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ theme: 'light' })}
            className={`px-4 py-3 rounded-xl border flex items-center gap-3 transition-colors cursor-pointer min-h-[48px] ${
              settings.theme === 'light'
                ? 'bg-[var(--accent-gold-soft)] border-[var(--border-gold)] text-[var(--accent-gold)] font-semibold'
                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            <Sun className="w-4 h-4 shrink-0" />
            <span>{t.settingsLight}</span>
          </button>
        </div>
      </section>

      {/* AI Model & Connection */}
      <section className="space-y-4 border-b border-[var(--border-subtle)] pb-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[var(--accent-gold)]" />
            <span>{t.settingsOfflineMode}</span>
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            {isOnline ? (
              <>
                <Wifi className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                <span>{t.statusOnline}</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-[var(--warning)]" />
                <span>{t.statusOffline}</span>
              </>
            )}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
            <p className="text-xs text-[var(--text-muted)]">Cloud model</p>
            <select
              value={settings.chatModel}
              onChange={(e) =>
                onUpdateSettings({
                  chatModel: e.target.value as AppSettings['chatModel'],
                })
              }
              className="w-full mt-1 px-2.5 py-2 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
            >
              <option value="gemini-helium">Gemini Helium (Balanced & Fast)</option>
              <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash Lite (Lightweight)</option>
            </select>
          </div>
          <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
            <p className="text-xs text-[var(--text-muted)]">Server API status</p>
            <p className="text-sm font-medium text-[var(--text-primary)] pt-2">
              {serverStatus?.configured ? 'Configured on server' : serverStatus ? 'Not configured' : 'Checking...'}
            </p>
          </div>
        </div>

        {/* Genuine Local Hardware & Offline LLM Honesty Card */}
        <div className="p-4 sm:p-5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-gold)] space-y-3">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            On-Device Offline AI Compatibility
          </p>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            No local LLM weights are installed or auto-downloaded. Cloud Gemini responses always
            require internet. For true offline text chat on Android, download a compatible quantized
            model (such as Gemma 2B int4, ~1.5 GB) via LiteRT-LM / MediaPipe Tasks GenAI in the
            native Android app.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs pt-1">
            <div>
              <span className="text-[var(--text-muted)] block">WebGPU</span>
              <span className="font-mono text-[var(--text-primary)]">
                {webGpuAvailable === null ? 'Checking' : webGpuAvailable ? 'Supported' : 'Not detected'}
              </span>
            </div>
            <div>
              <span className="text-[var(--text-muted)] block">Memory hint</span>
              <span className="font-mono text-[var(--text-primary)] tabular-nums">
                {deviceRam ? `${deviceRam} GB RAM` : 'Unknown'}
              </span>
            </div>
            <div>
              <span className="text-[var(--text-muted)] block">Browser storage free</span>
              <span className="font-mono text-[var(--text-primary)] tabular-nums">
                {storageInfo?.quota && storageInfo.usage !== undefined
                  ? formatBytes(storageInfo.quota - storageInfo.usage)
                  : 'N/A'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Storage & Usage */}
      <section className="space-y-4 border-b border-[var(--border-subtle)] pb-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-[var(--accent-gold)]" />
            <span>{t.settingsStorage}</span>
          </h2>
          <button
            type="button"
            onClick={onResetUsage}
            className="text-xs text-[var(--text-muted)] hover:text-[var(--accent-gold)] cursor-pointer"
          >
            Reset counters
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <span className="text-xs text-[var(--text-muted)] block">Requests</span>
            <span className="text-lg font-semibold tabular-nums">{usage.totalRequests}</span>
          </div>
          <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <span className="text-xs text-[var(--text-muted)] block">Docs analyzed</span>
            <span className="text-lg font-semibold tabular-nums">{usage.docsAnalyzed}</span>
          </div>
          <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <span className="text-xs text-[var(--text-muted)] block">Approx tokens</span>
            <span className="text-lg font-semibold tabular-nums">{usage.approxTokens.toLocaleString()}</span>
          </div>
          <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <span className="text-xs text-[var(--text-muted)] block">Local data</span>
            <span className="text-lg font-semibold tabular-nums">{formatBytes(localBytes)}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          {!confirmClearHistory ? (
            <button
              type="button"
              onClick={() => setConfirmClearHistory(true)}
              className="min-h-[42px] px-4 rounded-xl border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] hover:border-[var(--danger)] hover:text-[var(--danger)] inline-flex items-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t.clearHistory}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClearHistory(false);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-[var(--danger)] text-white text-sm font-medium cursor-pointer"
              >
                Confirm clear ({conversationCount})
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearHistory(false)}
                className="min-h-[42px] px-3 text-sm text-[var(--text-muted)] cursor-pointer"
              >
                {t.cancel}
              </button>
            </div>
          )}

          {!confirmClearAll ? (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="min-h-[42px] px-4 rounded-xl border border-[var(--danger)]/40 text-sm text-[var(--danger)] hover:bg-[var(--danger)]/10 inline-flex items-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t.clearAllData}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClearAll(false);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-[var(--danger)] text-white text-sm font-medium cursor-pointer"
              >
                Confirm delete all
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="min-h-[42px] px-3 text-sm text-[var(--text-muted)] cursor-pointer"
              >
                {t.cancel}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Native Android Blueprint */}
      <section className="space-y-4 border-b border-[var(--border-subtle)] pb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[var(--accent-gold)]" />
              <span>{t.settingsAndroidBlueprint}</span>
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              APK/AAB compilation runs in Android Studio. Download the Kotlin + Jetpack Compose +
              Room + DataStore + LiteRT-LM starter blueprint wired to this backend.
            </p>
          </div>
          <button
            type="button"
            onClick={downloadAndroidBlueprintBundle}
            className="min-h-[42px] px-4 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-on-gold)] font-semibold text-xs inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Blueprint (.md)</span>
          </button>
        </div>

        <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
          {ANDROID_BLUEPRINT_FILES.map((file) => {
            const isOpen = expandedFile === file.path;
            return (
              <div key={file.path}>
                <button
                  type="button"
                  onClick={() => setExpandedFile(isOpen ? null : file.path)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 text-start hover:bg-[var(--bg-surface-alt)] transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-[var(--accent-gold)] truncate">{file.path}</p>
                    <p className="text-xs text-[var(--text-secondary)] truncate">{file.description}</p>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <pre
                    dir="ltr"
                    className="p-4 overflow-x-auto text-xs font-mono bg-[#0C0C0E] text-[#F4F1EA] border-t border-[var(--border-subtle)]"
                  >
                    <code>{file.content}</code>
                  </pre>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Privacy Policy */}
      <section className="space-y-2 border-b border-[var(--border-subtle)] pb-6">
        <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
          <Shield className="w-4 h-4 text-[var(--accent-gold)]" />
          <span>{t.settingsPrivacy}</span>
        </h2>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          Your conversation history, personal memories, saved images, and preferences are stored
          locally in this device’s browser storage. All cloud AI calls are routed through our
          server-side backend so API keys are never exposed in client code. Microphone, camera, and
          file access are requested only when you tap those tools. Stateless requests opt out of
          server retention (`store: false`). You can erase every local record above at any time.
        </p>
      </section>

      {/* About */}
      <section className="flex items-center gap-4 pt-1">
        <BrandMark size="md" />
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">{t.settingsAbout}</h2>
          <p className="text-xs text-[var(--text-secondary)]">{t.tagline}</p>
          <p className="text-xs text-[var(--text-muted)]">
            HAMYD AI · Conversations: {conversationCount} · Memories: {memoryCount}
          </p>
        </div>
      </section>
    </div>
  );
}
