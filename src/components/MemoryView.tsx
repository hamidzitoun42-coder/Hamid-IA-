import React, { useState } from 'react';
import { Brain, Plus, Trash2 } from 'lucide-react';
import type { Translations } from '../i18n';
import type { MemoryItem } from '../types';

interface MemoryViewProps {
  t: Translations;
  memories: MemoryItem[];
  useMemoryInChat: boolean;
  onToggleGlobalMemory: (enabled: boolean) => void;
  onAddMemory: (text: string, category: MemoryItem['category']) => void;
  onToggleMemory: (id: string) => void;
  onDeleteMemory: (id: string) => void;
  onClearAllMemories: () => void;
}

const CATEGORIES: Array<{ id: MemoryItem['category']; label: string }> = [
  { id: 'preference', label: 'Preference' },
  { id: 'style', label: 'Style' },
  { id: 'fact', label: 'Fact' },
  { id: 'goal', label: 'Goal' },
];

export function MemoryView({
  t,
  memories,
  useMemoryInChat,
  onToggleGlobalMemory,
  onAddMemory,
  onToggleMemory,
  onDeleteMemory,
  onClearAllMemories,
}: MemoryViewProps) {
  const [text, setText] = useState('');
  const [category, setCategory] = useState<MemoryItem['category']>('preference');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = text.trim();
    if (!cleaned) return;
    onAddMemory(cleaned, category);
    setText('');
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 pb-24 lg:pb-12">
      <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">{t.memoryTitle}</h1>
          <p className="text-sm text-[var(--text-secondary)]">{t.memorySubtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => onToggleGlobalMemory(!useMemoryInChat)}
          className={`px-4 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
            useMemoryInChat
              ? 'border-[var(--border-gold)] bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
              : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
          }`}
        >
          {useMemoryInChat ? t.memoryActive : t.memoryPaused}
        </button>
      </header>

      <form onSubmit={handleAdd} className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={2}
          placeholder={t.memoryAddPlaceholder}
          className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-gold)]"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`px-3 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer min-h-[34px] ${
                  category === c.id
                    ? 'border-[var(--border-gold)] bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] font-medium'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
          <button
            type="submit"
            disabled={!text.trim()}
            className="min-h-[42px] px-5 rounded-lg bg-[var(--accent-gold)] text-[var(--accent-on-gold)] font-semibold text-sm hover:bg-[var(--accent-gold-strong)] disabled:opacity-40 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.memoryAddBtn}</span>
          </button>
        </div>
      </form>

      {memories.length === 0 ? (
        <div className="p-8 rounded-2xl border border-dashed border-[var(--border-subtle)] text-center space-y-2">
          <Brain className="w-6 h-6 text-[var(--text-muted)] mx-auto" />
          <p className="text-sm text-[var(--text-muted)]">{t.memoryEmpty}</p>
        </div>
      ) : (
        <section className="space-y-3">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)] border-b border-[var(--border-subtle)] pb-2">
            <span className="tabular-nums">{memories.length} saved locally</span>
            <button
              type="button"
              onClick={onClearAllMemories}
              className="text-[var(--danger)] hover:underline cursor-pointer"
            >
              {t.clear}
            </button>
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {memories.map((item) => (
              <div key={item.id} className="py-3.5 flex items-start justify-between gap-4">
                <div className="space-y-1 min-w-0 flex-1">
                  <p
                    className={`text-sm leading-relaxed ${
                      item.enabled ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)] line-through'
                    }`}
                  >
                    {item.text}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {item.category} · {new Date(item.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleMemory(item.id)}
                    className={`px-2.5 py-1 rounded-md text-xs border transition-colors cursor-pointer min-h-[34px] ${
                      item.enabled
                        ? 'border-[var(--border-gold)] text-[var(--accent-gold)]'
                        : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                    }`}
                  >
                    {item.enabled ? 'On' : 'Off'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteMemory(item.id)}
                    aria-label={t.delete}
                    className="p-2 text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
