import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  Copy,
  Edit3,
  RotateCcw,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  WifiOff,
  Brain,
  Plus,
} from 'lucide-react';
import { MarkdownRenderer } from './MarkdownRenderer';
import { BrandMark } from './BrandMark';
import type { Translations } from '../i18n';
import type {
  AppSettings,
  Conversation,
  Message,
  ServerStatus,
  ThinkingLevel,
} from '../types';

interface ChatViewProps {
  t: Translations;
  conversation: Conversation | null;
  settings: AppSettings;
  isOnline: boolean;
  serverStatus: ServerStatus | null;
  isStreaming: boolean;
  streamingText: string;
  onSendMessage: (text: string) => void;
  onStopStreaming: () => void;
  onRegenerateLast: () => void;
  onNewChat: () => void;
  onRenameConversation: (id: string, title: string) => void;
  onDeleteConversation: (id: string) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onSpeakText: (text: string, messageId: string) => void;
  speakingMessageId: string | null;
  activeMemoryCount: number;
}

export function ChatView({
  t,
  conversation,
  settings,
  isOnline,
  serverStatus,
  isStreaming,
  streamingText,
  onSendMessage,
  onStopStreaming,
  onRegenerateLast,
  onNewChat,
  onRenameConversation,
  onDeleteConversation,
  onUpdateSettings,
  onSpeakText,
  speakingMessageId,
  activeMemoryCount,
}: ChatViewProps) {
  const [draft, setDraft] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  const messages: Message[] = conversation?.messages || [];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, streamingText]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || isStreaming) return;
    onSendMessage(cleaned);
    setDraft('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleCopy = async (msg: Message) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const startRename = () => {
    if (!conversation) return;
    setRenameValue(conversation.title);
    setIsRenaming(true);
  };

  const commitRename = () => {
    if (conversation && renameValue.trim()) {
      onRenameConversation(conversation.id, renameValue.trim());
    }
    setIsRenaming(false);
  };

  const lastAssistantMsg = [...messages].reverse().find((m) => m.role === 'assistant');

  const thinkingOptions: Array<{ value: ThinkingLevel; label: string }> = [
    { value: 'minimal', label: t.thinkingFast },
    { value: 'low', label: t.thinkingBalanced },
    { value: 'high', label: t.thinkingDeep },
  ];

  return (
    <div className="flex flex-col h-[calc(100dvh-56px-64px)] lg:h-[100dvh] max-w-4xl mx-auto w-full">
      {/* Compact Workspace Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] shrink-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {isRenaming && conversation ? (
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <input
                type="text"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitRename();
                  if (e.key === 'Escape') setIsRenaming(false);
                }}
                autoFocus
                className="flex-1 min-w-0 px-2.5 py-1 text-sm rounded-md bg-[var(--bg-surface)] border border-[var(--border-gold)] text-[var(--text-primary)] focus:outline-none"
              />
              <button
                type="button"
                onClick={commitRename}
                className="text-xs font-medium text-[var(--accent-gold)] px-2 py-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                {t.save}
              </button>
              <button
                type="button"
                onClick={() => setIsRenaming(false)}
                className="text-xs text-[var(--text-muted)] px-2 py-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                {t.cancel}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-sm sm:text-base font-semibold text-[var(--text-primary)] truncate">
                {conversation ? conversation.title : t.newChat}
              </h1>
              {conversation && (
                <>
                  <button
                    type="button"
                    onClick={startRename}
                    aria-label={t.rename}
                    className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--accent-gold)] transition-colors cursor-pointer shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteConversation(conversation.id)}
                    aria-label={t.delete}
                    className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--danger)] transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Thinking depth segmented control */}
          <div className="flex items-center p-0.5 rounded-lg bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]">
            {thinkingOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onUpdateSettings({ thinkingLevel: opt.value })}
                className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  settings.thinkingLevel === opt.value
                    ? 'bg-[var(--accent-gold)] text-[var(--accent-on-gold)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onUpdateSettings({ useMemoryInChat: !settings.useMemoryInChat })}
            title={`${t.memoryTitle} (${activeMemoryCount})`}
            className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              settings.useMemoryInChat
                ? 'border-[var(--border-gold)] text-[var(--accent-gold)] bg-[var(--accent-gold-soft)]'
                : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            <span className="tabular-nums">{activeMemoryCount}</span>
          </button>

          <button
            type="button"
            onClick={onNewChat}
            aria-label={t.newChat}
            className="hidden sm:inline-flex items-center justify-center p-1.5 rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-gold)] hover:border-[var(--border-gold)] transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Offline / Key Missing Notice */}
      {(!isOnline || (serverStatus && !serverStatus.configured)) && (
        <div className="mx-4 sm:mx-6 mt-3 px-4 py-3 rounded-xl border border-[var(--border-gold)] bg-[var(--bg-surface)] flex items-start gap-2.5 text-xs sm:text-sm text-[var(--text-secondary)]">
          <WifiOff className="w-4 h-4 text-[var(--warning)] shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-[var(--warning)]">
              {!isOnline ? t.offlineNoticeTitle : t.statusNoKey}
            </span>
            <span className="mx-1.5">·</span>
            <span>
              {!isOnline
                ? t.offlineNoticeBody
                : 'Please verify your API key in Settings > Secrets.'}
            </span>
          </div>
        </div>
      )}

      {/* Message Feed */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-6">
        {messages.length === 0 && !isStreaming && (
          <div className="h-full flex flex-col items-center justify-center text-center gap-4 py-12">
            <BrandMark size="xl" />
            <div className="space-y-1.5 max-w-md">
              <h2 className="text-xl font-semibold text-[var(--text-primary)]">{t.chatEmptyTitle}</h2>
              <p className="text-sm text-[var(--text-secondary)]">{t.chatEmptyBody}</p>
              <p className="text-xs text-[var(--text-muted)] pt-1">
                {settings.chatModel} · {settings.thinkingLevel} ·{' '}
                {settings.useMemoryInChat ? t.memoryActive : t.memoryPaused}
              </p>
            </div>
          </div>
        )}

        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const isSpeaking = speakingMessageId === msg.id;
          return (
            <div
              key={msg.id}
              className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && <BrandMark size="sm" className="mt-1" />}
              <div
                className={`max-w-[88%] sm:max-w-[80%] space-y-2 ${
                  isUser ? 'items-end flex flex-col' : 'flex-1 min-w-0'
                }`}
              >
                <div
                  className={`rounded-2xl px-4 py-3 text-sm sm:text-[15px] ${
                    isUser
                      ? 'bg-[var(--accent-gold-soft)] border border-[var(--border-gold)] text-[var(--text-primary)]'
                      : msg.error
                      ? 'bg-[var(--bg-surface)] border border-[var(--danger)]/40 text-[var(--danger)]'
                      : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)]'
                  }`}
                >
                  {isUser ? (
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                  ) : (
                    <MarkdownRenderer content={msg.content || (msg.stopped ? '…' : '')} />
                  )}
                </div>

                {/* Message Action Row */}
                <div className="flex items-center gap-3 px-1 text-xs text-[var(--text-muted)]">
                  <span className="tabular-nums">
                    {new Date(msg.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(msg)}
                    className="inline-flex items-center gap-1 hover:text-[var(--accent-gold)] transition-colors cursor-pointer"
                  >
                    {copiedId === msg.id ? (
                      <Check className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedId === msg.id ? t.copied : t.copy}</span>
                  </button>

                  {!isUser && !msg.error && msg.content && (
                    <button
                      type="button"
                      onClick={() => onSpeakText(msg.content, msg.id)}
                      className="inline-flex items-center gap-1 hover:text-[var(--accent-gold)] transition-colors cursor-pointer"
                    >
                      {isSpeaking ? (
                        <VolumeX className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      <span>{isSpeaking ? t.stopSpeaking : t.speak}</span>
                    </button>
                  )}

                  {!isUser && lastAssistantMsg?.id === msg.id && !isStreaming && (
                    <button
                      type="button"
                      onClick={onRegenerateLast}
                      className="inline-flex items-center gap-1 hover:text-[var(--accent-gold)] transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t.regenerate}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Active Live Streaming Turn */}
        {isStreaming && (
          <div className="flex gap-3 justify-start">
            <BrandMark size="sm" className="mt-1" />
            <div className="flex-1 min-w-0 max-w-[88%] sm:max-w-[80%]">
              <div className="rounded-2xl px-4 py-3 bg-[var(--bg-surface)] border border-[var(--border-gold)]">
                {streamingText ? (
                  <MarkdownRenderer content={streamingText} />
                ) : (
                  <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
                    <span className="inline-block w-2 h-2 rounded-full bg-[var(--accent-gold)] animate-pulse" />
                    <span>{t.voiceThinking}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="px-4 sm:px-6 pt-2 pb-4 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] shrink-0"
      >
        <div className="flex items-end gap-2 p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus-within:border-[var(--border-gold)] transition-colors">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder={t.chatPlaceholder}
            className="flex-1 resize-none max-h-36 bg-transparent px-3 py-2 text-sm sm:text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none min-w-0"
          />
          {isStreaming ? (
            <button
              type="button"
              onClick={onStopStreaming}
              className="min-h-[44px] px-4 flex items-center gap-1.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-gold)] text-sm font-medium hover:bg-[var(--bg-surface-alt)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>{t.stop}</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label={t.send}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg bg-[var(--accent-gold)] text-[var(--accent-on-gold)] hover:bg-[var(--accent-gold-strong)] disabled:opacity-40 transition-colors cursor-pointer shrink-0"
            >
              <ArrowUp className="w-5 h-5" />
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
