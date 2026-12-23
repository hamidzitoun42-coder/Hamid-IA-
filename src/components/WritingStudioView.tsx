import React, { useState } from 'react';
import {
  BookOpen,
  Calculator,
  Check,
  Code2,
  Copy,
  Languages,
  Lightbulb,
  Loader2,
  Mail,
  SpellCheck,
  AlignLeft,
  WifiOff,
} from 'lucide-react';
import { MarkdownRenderer } from './MarkdownRenderer';
import type { Translations } from '../i18n';
import type { Language } from '../types';

interface WritingStudioViewProps {
  t: Translations;
  language: Language;
  isOnline: boolean;
  onRecordUsage: (tokens: number) => void;
}

type WritingTool = 'email' | 'translate' | 'grammar' | 'summarize' | 'ideas' | 'lesson' | 'math' | 'code';

const TOOL_LABELS: Array<{ id: WritingTool; label: string; icon: React.ReactNode }> = [
  { id: 'email', label: 'Emails', icon: <Mail className="w-4 h-4" /> },
  { id: 'translate', label: 'Translate', icon: <Languages className="w-4 h-4" /> },
  { id: 'grammar', label: 'Grammar', icon: <SpellCheck className="w-4 h-4" /> },
  { id: 'summarize', label: 'Summarize', icon: <AlignLeft className="w-4 h-4" /> },
  { id: 'ideas', label: 'Ideas', icon: <Lightbulb className="w-4 h-4" /> },
  { id: 'lesson', label: 'Lessons', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'math', label: 'Math', icon: <Calculator className="w-4 h-4" /> },
  { id: 'code', label: 'Code', icon: <Code2 className="w-4 h-4" /> },
];

export function WritingStudioView({
  t,
  language,
  isOnline,
  onRecordUsage,
}: WritingStudioViewProps) {
  const [tool, setTool] = useState<WritingTool>('email');
  const [input, setInput] = useState('');
  const [targetLanguage, setTargetLanguage] = useState<Language>('fr');
  const [tone, setTone] = useState('professional');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !isOnline) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/writing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tool,
          text: input.trim(),
          targetLanguage,
          tone,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed.');
      setOutput(data.result || '');
      onRecordUsage(data.approxTokens || 80);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate output.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 pb-24 lg:pb-12">
      <header className="space-y-1.5">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">{t.writingTitle}</h1>
        <p className="text-sm text-[var(--text-secondary)]">{t.writingSubtitle}</p>
      </header>

      {!isOnline && (
        <div className="p-4 rounded-xl border border-[var(--border-gold)] bg-[var(--bg-surface)] flex items-center gap-2.5 text-sm text-[var(--warning)]">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>{t.offlineNoticeTitle}</span>
        </div>
      )}

      {/* Tool Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {TOOL_LABELS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTool(item.id);
              setError(null);
            }}
            className={`px-3 py-2.5 rounded-xl border text-xs sm:text-sm flex items-center gap-2 transition-colors cursor-pointer min-h-[44px] whitespace-nowrap ${
              tool === item.id
                ? 'bg-[var(--accent-gold)] text-[var(--accent-on-gold)] border-[var(--accent-gold)] font-semibold'
                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-gold)]'
            }`}
          >
            {item.icon}
            <span className="truncate">{item.label}</span>
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={5}
          placeholder={t.writingPlaceholder}
          className="w-full px-4 py-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-gold)]"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {tool === 'translate' && (
              <select
                value={targetLanguage}
                onChange={(e) => setTargetLanguage(e.target.value as Language)}
                className="px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-gold)]"
              >
                <option value="ary">Moroccan Darija (الدارجة)</option>
                <option value="ar">Arabic (العربية)</option>
                <option value="fr">French (Français)</option>
                <option value="en">English</option>
              </select>
            )}
            {tool === 'email' && (
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-gold)]"
              >
                <option value="professional">Professional</option>
                <option value="friendly">Friendly</option>
                <option value="concise">Concise</option>
                <option value="formal">Formal</option>
              </select>
            )}
          </div>

          <button
            type="submit"
            disabled={!input.trim() || loading || !isOnline}
            className="min-h-[46px] px-6 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-on-gold)] font-semibold text-sm hover:bg-[var(--accent-gold-strong)] disabled:opacity-40 inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{t.writingGenerate}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="p-4 rounded-xl border border-[var(--danger)]/40 bg-[var(--bg-surface)] text-sm text-[var(--danger)]">
          {error}
        </div>
      )}

      {output && (
        <section className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-gold)] space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
            <span className="text-xs font-medium text-[var(--accent-gold)]">
              {TOOL_LABELS.find((x) => x.id === tool)?.label}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--accent-gold)] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[var(--accent-gold)]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? t.copied : t.copy}</span>
            </button>
          </div>
          <MarkdownRenderer content={output} />
        </section>
      )}
    </div>
  );
}
