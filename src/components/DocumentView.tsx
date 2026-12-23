import React, { useRef, useState } from 'react';
import { Check, Copy, FileText, Loader2, Upload, WifiOff, X } from 'lucide-react';
import { MarkdownRenderer } from './MarkdownRenderer';
import { formatBytes } from '../storage';
import type { Translations } from '../i18n';
import type { Language } from '../types';

interface DocumentViewProps {
  t: Translations;
  language: Language;
  isOnline: boolean;
  onRecordDoc: (tokens: number) => void;
}

type DocAction = 'summary' | 'extract' | 'letter' | 'qa';

export function DocumentView({ t, language, isOnline, onRecordDoc }: DocumentViewProps) {
  const [file, setFile] = useState<{ name: string; size: number; mimeType: string; base64: string } | null>(null);
  const [action, setAction] = useState<DocAction>('summary');
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    if (picked.size > 18 * 1024 * 1024) {
      setError('File exceeds 18 MB limit. Please upload a smaller document.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setFile({
        name: picked.name,
        size: picked.size,
        mimeType: picked.type || 'application/octet-stream',
        base64: String(reader.result || ''),
      });
      setResult('');
      setError(null);
    };
    reader.readAsDataURL(picked);
  };

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !isOnline) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/docs/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.mimeType,
          dataBase64: file.base64,
          action,
          question,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Document analysis failed.');
      setResult(data.result || '');
      onRecordDoc(data.approxTokens || 150);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze document.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  const actions: Array<{ id: DocAction; label: string }> = [
    { id: 'summary', label: t.docsActionSummary },
    { id: 'extract', label: t.docsActionExtract },
    { id: 'letter', label: t.docsActionLetter },
    { id: 'qa', label: t.docsActionQA },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 pb-24 lg:pb-12">
      <header className="space-y-1.5">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">{t.docsTitle}</h1>
        <p className="text-sm text-[var(--text-secondary)]">{t.docsSubtitle}</p>
      </header>

      {!isOnline && (
        <div className="p-4 rounded-xl border border-[var(--border-gold)] bg-[var(--bg-surface)] flex items-center gap-2.5 text-sm text-[var(--warning)]">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>{t.offlineNoticeTitle}</span>
        </div>
      )}

      <form onSubmit={handleRun} className="space-y-5">
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,.xlsx,.pptx,.txt,.csv,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.presentationml.presentation,text/plain,text/csv"
          onChange={handleFile}
          className="hidden"
        />

        {file ? (
          <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-gold)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="w-6 h-6 text-[var(--accent-gold)] shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-[var(--text-primary)] truncate">{file.name}</p>
                <p className="text-xs text-[var(--text-muted)] tabular-nums">
                  {formatBytes(file.size)} · {file.mimeType}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setResult('');
                if (inputRef.current) inputRef.current.value = '';
              }}
              aria-label="Remove file"
              className="p-2 text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="w-full min-h-[160px] rounded-2xl border border-dashed border-[var(--border-gold)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-alt)] transition-colors flex flex-col items-center justify-center gap-3 p-6 text-center cursor-pointer"
          >
            <Upload className="w-7 h-7 text-[var(--accent-gold)]" />
            <span className="text-sm text-[var(--text-secondary)] max-w-md">{t.docsUploadHint}</span>
            <span className="text-xs text-[var(--text-muted)] font-mono">
              PDF · DOCX · XLSX · PPTX · TXT · CSV · MD
            </span>
          </button>
        )}

        {/* Action Segmented Buttons */}
        <div className="flex flex-wrap gap-2">
          {actions.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setAction(item.id)}
              className={`px-3.5 py-2 text-xs sm:text-sm rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                action === item.id
                  ? 'bg-[var(--accent-gold)] text-[var(--accent-on-gold)] border-[var(--accent-gold)] font-semibold'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-gold)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {action === 'qa' && (
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={t.docsQuestionPlaceholder}
            className="w-full px-4 py-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-gold)]"
          />
        )}

        <button
          type="submit"
          disabled={!file || loading || !isOnline || (action === 'qa' && !question.trim())}
          className="min-h-[46px] px-6 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-on-gold)] font-semibold text-sm hover:bg-[var(--accent-gold-strong)] disabled:opacity-40 inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{t.docsRunBtn}</span>
        </button>
      </form>

      {error && (
        <div className="p-4 rounded-xl border border-[var(--danger)]/40 bg-[var(--bg-surface)] text-sm text-[var(--danger)]">
          {error}
        </div>
      )}

      {result && (
        <section className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-gold)] space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
            <span className="text-xs font-medium text-[var(--accent-gold)]">
              {file?.name} · {actions.find((a) => a.id === action)?.label}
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
          <MarkdownRenderer content={result} />
        </section>
      )}
    </div>
  );
}
