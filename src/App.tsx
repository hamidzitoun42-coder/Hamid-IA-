import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Brain,
  FileText,
  Gamepad2,
  Home,
  Image as ImageIcon,
  Menu,
  MessageSquare,
  Mic,
  MoreHorizontal,
  PenTool,
  Plus,
  Settings,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { LANGUAGE_META, TRANSLATIONS } from './i18n';
import {
  clearAllLocalStorage,
  clearConversationStorage,
  DEFAULT_SETTINGS,
  DEFAULT_USAGE,
  loadConversations,
  loadMemories,
  loadSavedImages,
  loadSettings,
  loadUsage,
  recordUsage,
  saveConversations,
  saveMemories,
  saveSavedImages,
  saveSettings,
} from './storage';
import type {
  AppSettings,
  AppView,
  Conversation,
  MemoryItem,
  Message,
  SavedImage,
  ServerStatus,
  UsageStats,
} from './types';
import { BrandMark } from './components/BrandMark';
import { HomeView } from './components/HomeView';
import { ChatView } from './components/ChatView';
import { VoiceView } from './components/VoiceView';
import { ImageStudioView } from './components/ImageStudioView';
import { DocumentView } from './components/DocumentView';
import { WritingStudioView } from './components/WritingStudioView';
import { MemoryView } from './components/MemoryView';
import { RoyalDamaGame } from './components/RoyalDamaGame';
import { SettingsView } from './components/SettingsView';

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [conversations, setConversations] = useState<Conversation[]>(() => loadConversations());
  const [memories, setMemories] = useState<MemoryItem[]>(() => loadMemories());
  const [savedImages, setSavedImages] = useState<SavedImage[]>(() => loadSavedImages());
  const [usage, setUsage] = useState<UsageStats>(() => loadUsage());

  const [view, setView] = useState<AppView>('home');
  const [activeConvId, setActiveConvId] = useState<string | null>(
    () => loadConversations()[0]?.id || null
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);

  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [serverStatus, setServerStatus] = useState<ServerStatus | null>(null);

  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const t = TRANSLATIONS[settings.language];
  const dir = LANGUAGE_META[settings.language].dir;

  // Sync theme and RTL/LTR direction on document root
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', settings.theme === 'dark');
    root.dir = dir;
    root.lang = settings.language === 'ary' ? 'ar' : settings.language;
    saveSettings(settings);
  }, [settings, dir]);

  // Persist local collections
  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    saveMemories(memories);
  }, [memories]);

  useEffect(() => {
    saveSavedImages(savedImages);
  }, [savedImages]);

  // Monitor network connectivity and backend status
  useEffect(() => {
    const checkServer = async () => {
      try {
        const res = await fetch('/api/status');
        if (res.ok) {
          const data = (await res.json()) as ServerStatus;
          setServerStatus(data);
        } else {
          setServerStatus(null);
        }
      } catch {
        setServerStatus(null);
      }
    };
    checkServer();

    const handleOnline = () => {
      setIsOnline(true);
      checkServer();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConvId) || null,
    [conversations, activeConvId]
  );

  const activeMemories = useMemo(
    () => (settings.useMemoryInChat ? memories.filter((m) => m.enabled).map((m) => m.text) : []),
    [memories, settings.useMemoryInChat]
  );

  const createNewChat = useCallback(
    (navigateToChat = true) => {
      const id = `conv_${Date.now()}`;
      const newConv: Conversation = {
        id,
        title: t.newChat,
        messages: [],
        language: settings.language,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      setConversations((prev) => [newConv, ...prev]);
      setActiveConvId(id);
      if (navigateToChat) setView('chat');
      setMobileMenuOpen(false);
      return id;
    },
    [settings.language, t.newChat]
  );

  const streamReply = useCallback(
    async (convId: string, historyForServer: Message[]) => {
      if (!isOnline) {
        const offlineMsg: Message = {
          id: `msg_${Date.now()}_off`,
          role: 'assistant',
          content: t.offlineNoticeBody,
          createdAt: Date.now(),
          error: true,
        };
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? { ...c, messages: [...c.messages, offlineMsg], updatedAt: Date.now() }
              : c
          )
        );
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsStreaming(true);
      setStreamingText('');
      let accumulated = '';

      try {
        const res = await fetch('/api/chat/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            messages: historyForServer
              .filter((m) => !m.error && !m.stopped && m.content.trim() && m.content.trim() !== '(Empty response)')
              .map((m) => ({ role: m.role, content: m.content })),
            language: settings.language,
            memories: activeMemories,
            thinkingLevel: settings.thinkingLevel,
            model: settings.chatModel,
          }),
        });

        if (!res.ok || !res.body) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error(errBody.error || `Request failed (${res.status}).`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let approxTokens = 0;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const blocks = buffer.split('\n\n');
          buffer = blocks.pop() || '';
          for (const block of blocks) {
            const lines = block.split('\n');
            const evt = lines.find((l) => l.startsWith('event:'))?.slice(6).trim();
            const raw = lines.find((l) => l.startsWith('data:'))?.slice(5).trim();
            if (!raw) continue;
            const parsed = JSON.parse(raw);
            if (evt === 'delta' && parsed.text) {
              accumulated += parsed.text;
              setStreamingText(accumulated);
            } else if (evt === 'done') {
              approxTokens = parsed.approxTokens || Math.round(accumulated.length / 4);
            } else if (evt === 'error') {
              throw new Error(parsed.message || 'AI streaming error.');
            }
          }
        }

        if (!accumulated.trim()) {
          throw new Error('The AI service returned no response text. Please try again.');
        }

        const assistantMsg: Message = {
          id: `msg_${Date.now()}_a`,
          role: 'assistant',
          content: accumulated,
          createdAt: Date.now(),
          model: settings.chatModel,
        };
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? { ...c, messages: [...c.messages, assistantMsg], updatedAt: Date.now() }
              : c
          )
        );
        setUsage(recordUsage({ chatMessages: 1, approxTokens: Math.max(1, approxTokens) }));
      } catch (err) {
        const aborted = (err as Error)?.name === 'AbortError';
        const fallbackMsg: Message = {
          id: `msg_${Date.now()}_e`,
          role: 'assistant',
          content: aborted
            ? accumulated || 'Generation stopped.'
            : err instanceof Error
            ? err.message
            : 'Unable to connect to the AI service.',
          createdAt: Date.now(),
          error: !aborted,
          stopped: aborted,
        };
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? { ...c, messages: [...c.messages, fallbackMsg], updatedAt: Date.now() }
              : c
          )
        );
      } finally {
        setIsStreaming(false);
        setStreamingText('');
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [
      activeMemories,
      isOnline,
      settings.chatModel,
      settings.language,
      settings.thinkingLevel,
      t.offlineNoticeBody,
    ]
  );

  const handleSendMessage = useCallback(
    async (text: string, targetConvId?: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;

      let convId = targetConvId ?? activeConvId;
      let existingMessages: Message[] = [];

      if (!convId || !conversations.some((c) => c.id === convId)) {
        convId = `conv_${Date.now()}`;
        const fresh: Conversation = {
          id: convId,
          title: cleaned.slice(0, 46),
          messages: [],
          language: settings.language,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        setConversations((prev) => [fresh, ...prev]);
        setActiveConvId(convId);
      } else {
        existingMessages = conversations.find((c) => c.id === convId)?.messages || [];
      }

      const userMsg: Message = {
        id: `msg_${Date.now()}_u`,
        role: 'user',
        content: cleaned,
        createdAt: Date.now(),
      };

      const nextHistory = [...existingMessages, userMsg];
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                title: c.messages.length === 0 ? cleaned.slice(0, 46) : c.title,
                messages: nextHistory,
                updatedAt: Date.now(),
              }
            : c
        )
      );
      setView('chat');
      await streamReply(convId, nextHistory);
    },
    [activeConvId, conversations, settings.language, streamReply]
  );

  const handleRegenerateLast = useCallback(async () => {
    if (!activeConversation || isStreaming) return;
    const msgs = [...activeConversation.messages];
    if (msgs.length === 0) return;
    if (msgs[msgs.length - 1].role === 'assistant') {
      msgs.pop();
    }
    setConversations((prev) =>
      prev.map((c) => (c.id === activeConversation.id ? { ...c, messages: msgs } : c))
    );
    await streamReply(activeConversation.id, msgs);
  }, [activeConversation, isStreaming, streamReply]);

  const handleStopStreaming = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const handleSpeakText = useCallback(
    (text: string, messageId: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      if (speakingMessageId === messageId) {
        window.speechSynthesis.cancel();
        setSpeakingMessageId(null);
        return;
      }
      window.speechSynthesis.cancel();
      const plain = text.replace(/[#*`>_~]/g, '').slice(0, 900);
      const utter = new SpeechSynthesisUtterance(plain);
      utter.lang = settings.speechLocale;
      utter.rate = settings.speechRate;
      utter.onend = () => setSpeakingMessageId(null);
      utter.onerror = () => setSpeakingMessageId(null);
      setSpeakingMessageId(messageId);
      window.speechSynthesis.speak(utter);
    },
    [settings.speechLocale, settings.speechRate, speakingMessageId]
  );

  const handleRenameConversation = (id: string, title: string) => {
    setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, title } : c)));
  };

  const handleDeleteConversation = (id: string) => {
    setConversations((prev) => {
      const filtered = prev.filter((c) => c.id !== id);
      if (activeConvId === id) {
        setActiveConvId(filtered[0]?.id || null);
      }
      return filtered;
    });
  };

  const navItems: Array<{ id: AppView; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: t.navHome, icon: <Home className="w-[18px] h-[18px]" /> },
    { id: 'chat', label: t.navChat, icon: <MessageSquare className="w-[18px] h-[18px]" /> },
    { id: 'voice', label: t.navVoice, icon: <Mic className="w-[18px] h-[18px]" /> },
    { id: 'images', label: t.navImages, icon: <ImageIcon className="w-[18px] h-[18px]" /> },
    { id: 'docs', label: t.navDocs, icon: <FileText className="w-[18px] h-[18px]" /> },
    { id: 'writing', label: t.navWriting, icon: <PenTool className="w-[18px] h-[18px]" /> },
    { id: 'memory', label: t.navMemory, icon: <Brain className="w-[18px] h-[18px]" /> },
    { id: 'game', label: t.navGame, icon: <Gamepad2 className="w-[18px] h-[18px]" /> },
    { id: 'settings', label: t.navSettings, icon: <Settings className="w-[18px] h-[18px]" /> },
  ];

  const navigate = (next: AppView) => {
    setView(next);
    setMobileMenuOpen(false);
    setMoreSheetOpen(false);
  };

  return (
    <div className="min-h-dvh flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-e border-[var(--border-subtle)] bg-[var(--bg-surface)] h-dvh sticky top-0">
        <div className="p-4 flex items-center justify-between border-b border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <BrandMark size="sm" />
            <span className="font-display text-base font-semibold tracking-wider text-[var(--text-primary)] whitespace-nowrap shrink-0">
              {t.appName}
            </span>
          </button>
        </div>

        <div className="p-3">
          <button
            type="button"
            onClick={() => createNewChat(true)}
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-on-gold)] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[var(--accent-gold-strong)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.newChat}</span>
          </button>
        </div>

        <nav className="px-2.5 space-y-0.5 shrink-0">
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full min-h-[40px] px-3 rounded-lg flex items-center gap-3 text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-alt)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Conversation History */}
        <div className="mt-4 flex-1 overflow-y-auto px-3 border-t border-[var(--border-subtle)] pt-3 space-y-1">
          <p className="px-2 pb-1 text-xs font-medium text-[var(--text-muted)]">{t.recentChats}</p>
          {conversations.length === 0 ? (
            <p className="px-2 py-2 text-xs text-[var(--text-muted)]">—</p>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.id}
                className={`group flex items-center justify-between gap-1 rounded-lg px-2 py-1.5 text-xs transition-colors ${
                  activeConvId === conv.id && view === 'chat'
                    ? 'bg-[var(--bg-surface-alt)] text-[var(--text-primary)] font-medium'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-alt)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveConvId(conv.id);
                    setView('chat');
                  }}
                  className="flex-1 text-start truncate py-1 cursor-pointer"
                >
                  {conv.title}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteConversation(conv.id)}
                  aria-label={t.delete}
                  className="opacity-0 group-hover:opacity-100 p-1 text-[var(--text-muted)] hover:text-[var(--danger)] transition-opacity cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Clean Connection Status Footer */}
        <div className="p-3.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            {isOnline ? (
              <Wifi className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-[var(--warning)]" />
            )}
            <span>{isOnline ? t.statusOnline : t.statusOffline}</span>
          </span>
          <span>{LANGUAGE_META[settings.language].label}</span>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top App Bar (56px) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-3 flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="font-display text-sm font-semibold tracking-wider text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.appName}
          </button>
          <button
            type="button"
            onClick={() => createNewChat(true)}
            aria-label={t.newChat}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--accent-gold)] cursor-pointer"
          >
            <Plus className="w-5 h-5" />
          </button>
        </header>

        {/* Active View */}
        <main className="flex-1 min-w-0">
          {view === 'home' && (
            <HomeView
              t={t}
              language={settings.language}
              isOnline={isOnline}
              serverStatus={serverStatus}
              recentConversations={conversations}
              onQuickPrompt={(p) => handleSendMessage(p, '')}
              onNavigate={navigate}
              onOpenConversation={(id) => {
                setActiveConvId(id);
                setView('chat');
              }}
            />
          )}

          {view === 'chat' && (
            <ChatView
              t={t}
              conversation={activeConversation}
              settings={settings}
              isOnline={isOnline}
              serverStatus={serverStatus}
              isStreaming={isStreaming}
              streamingText={streamingText}
              onSendMessage={(text) => handleSendMessage(text)}
              onStopStreaming={handleStopStreaming}
              onRegenerateLast={handleRegenerateLast}
              onNewChat={() => createNewChat(true)}
              onRenameConversation={handleRenameConversation}
              onDeleteConversation={handleDeleteConversation}
              onUpdateSettings={updateSettings}
              onSpeakText={handleSpeakText}
              speakingMessageId={speakingMessageId}
              activeMemoryCount={memories.filter((m) => m.enabled).length}
            />
          )}

          {view === 'voice' && (
            <VoiceView
              t={t}
              settings={settings}
              isOnline={isOnline}
              onUpdateSettings={updateSettings}
              onRecordUsage={(tokens) => setUsage(recordUsage({ approxTokens: tokens }))}
            />
          )}

          {view === 'images' && (
            <ImageStudioView
              t={t}
              language={settings.language}
              isOnline={isOnline}
              savedImages={savedImages}
              onSaveImage={(img) => setSavedImages((prev) => [img, ...prev].slice(0, 12))}
              onDeleteImage={(id) => setSavedImages((prev) => prev.filter((i) => i.id !== id))}
              onRecordAnalysis={(tokens) =>
                setUsage(recordUsage({ imagesAnalyzed: 1, approxTokens: tokens }))
              }
              onRecordGeneration={() => setUsage(recordUsage({ imagesGenerated: 1 }))}
            />
          )}

          {view === 'docs' && (
            <DocumentView
              t={t}
              language={settings.language}
              isOnline={isOnline}
              onRecordDoc={(tokens) =>
                setUsage(recordUsage({ docsAnalyzed: 1, approxTokens: tokens }))
              }
            />
          )}

          {view === 'writing' && (
            <WritingStudioView
              t={t}
              language={settings.language}
              isOnline={isOnline}
              onRecordUsage={(tokens) => setUsage(recordUsage({ approxTokens: tokens }))}
            />
          )}

          {view === 'memory' && (
            <MemoryView
              t={t}
              memories={memories}
              useMemoryInChat={settings.useMemoryInChat}
              onToggleGlobalMemory={(enabled) => updateSettings({ useMemoryInChat: enabled })}
              onAddMemory={(text, category) =>
                setMemories((prev) => [
                  { id: `mem_${Date.now()}`, text, category, enabled: true, createdAt: Date.now() },
                  ...prev,
                ])
              }
              onToggleMemory={(id) =>
                setMemories((prev) =>
                  prev.map((m) => (m.id === id ? { ...m, enabled: !m.enabled } : m))
                )
              }
              onDeleteMemory={(id) => setMemories((prev) => prev.filter((m) => m.id !== id))}
              onClearAllMemories={() => setMemories([])}
            />
          )}

          {view === 'game' && <RoyalDamaGame />}

          {view === 'settings' && (
            <SettingsView
              t={t}
              settings={settings}
              isOnline={isOnline}
              serverStatus={serverStatus}
              usage={usage}
              conversationCount={conversations.length}
              memoryCount={memories.length}
              onUpdateSettings={updateSettings}
              onClearHistory={() => {
                clearConversationStorage();
                setConversations([]);
                setActiveConvId(null);
              }}
              onClearAllData={() => {
                clearAllLocalStorage();
                setConversations([]);
                setMemories([]);
                setSavedImages([]);
                setUsage(DEFAULT_USAGE);
                setSettings(DEFAULT_SETTINGS);
                setActiveConvId(null);
              }}
              onResetUsage={() => setUsage({ ...DEFAULT_USAGE, lastResetAt: Date.now() })}
            />
          )}
        </main>

        {/* Mobile Bottom Thumb-Zone Navigation (64px) */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 pb-safe border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md grid grid-cols-5 items-center">
          {(
            [
              { id: 'home', label: t.navHome, icon: <Home className="w-5 h-5" /> },
              { id: 'chat', label: t.navChat, icon: <MessageSquare className="w-5 h-5" /> },
              { id: 'voice', label: t.navVoice, icon: <Mic className="w-5 h-5" /> },
              { id: 'docs', label: t.navDocs, icon: <FileText className="w-5 h-5" /> },
            ] as Array<{ id: AppView; label: string; icon: React.ReactNode }>
          ).map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  active ? 'text-[var(--accent-gold)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {item.icon}
                <span className="text-[11px] font-medium truncate max-w-full px-1">
                  {item.label}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreSheetOpen(true)}
            className={`h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
              ['images', 'writing', 'memory', 'game', 'settings'].includes(view)
                ? 'text-[var(--accent-gold)]'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <MoreHorizontal className="w-5 h-5" />
            <span className="text-[11px] font-medium">{t.navMore}</span>
          </button>
        </nav>
      </div>

      {/* Mobile Side Drawer (Conversations & Full Nav) */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[82vw] bg-[var(--bg-surface)] h-full flex flex-col border-e border-[var(--border-subtle)] p-4">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2.5">
                <BrandMark size="sm" />
                <span className="font-display font-semibold tracking-wider">{t.appName}</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-2 text-[var(--text-muted)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-3 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`w-full min-h-[44px] px-3 rounded-lg flex items-center gap-3 text-sm cursor-pointer ${
                    view === item.id
                      ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] font-semibold'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto border-t border-[var(--border-subtle)] pt-3 space-y-1">
              <p className="text-xs text-[var(--text-muted)] px-2 pb-1">{t.recentChats}</p>
              {conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setActiveConvId(c.id);
                    navigate('chat');
                  }}
                  className="w-full text-start px-2 py-2.5 text-xs text-[var(--text-primary)] truncate rounded-lg hover:bg-[var(--bg-surface-alt)] cursor-pointer"
                >
                  {c.title}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mobile More Bottom Sheet */}
      {moreSheetOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex items-end">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMoreSheetOpen(false)}
          />
          <div className="relative z-10 w-full rounded-t-3xl bg-[var(--bg-surface)] border-t border-[var(--border-gold)] p-4 pb-8 space-y-2">
            <div className="w-10 h-1.5 rounded-full bg-[var(--border-subtle)] mx-auto mb-3" />
            {(
              [
                { id: 'images', label: t.navImages, icon: <ImageIcon className="w-5 h-5" /> },
                { id: 'writing', label: t.navWriting, icon: <PenTool className="w-5 h-5" /> },
                { id: 'memory', label: t.navMemory, icon: <Brain className="w-5 h-5" /> },
                { id: 'game', label: t.navGame, icon: <Gamepad2 className="w-5 h-5" /> },
                { id: 'settings', label: t.navSettings, icon: <Settings className="w-5 h-5" /> },
              ] as Array<{ id: AppView; label: string; icon: React.ReactNode }>
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full min-h-[50px] px-4 rounded-xl flex items-center gap-3 text-sm cursor-pointer ${
                  view === item.id
                    ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] font-semibold'
                    : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
