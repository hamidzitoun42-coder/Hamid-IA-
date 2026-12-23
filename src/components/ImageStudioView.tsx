import React, { useRef, useState } from 'react';
import { Download, Image as ImageIcon, Loader2, Trash2, Upload, WifiOff } from 'lucide-react';
import { MarkdownRenderer } from './MarkdownRenderer';
import type { Translations } from '../i18n';
import type { Language, SavedImage } from '../types';

interface ImageStudioViewProps {
  t: Translations;
  language: Language;
  isOnline: boolean;
  savedImages: SavedImage[];
  onSaveImage: (img: SavedImage) => void;
  onDeleteImage: (id: string) => void;
  onRecordAnalysis: (tokens: number) => void;
  onRecordGeneration: () => void;
}

export function ImageStudioView({
  t,
  language,
  isOnline,
  savedImages,
  onSaveImage,
  onDeleteImage,
  onRecordAnalysis,
  onRecordGeneration,
}: ImageStudioViewProps) {
  const [tab, setTab] = useState<'analyze' | 'generate'>('analyze');
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [uploadedMime, setUploadedMime] = useState('image/jpeg');
  const [analyzePrompt, setAnalyzePrompt] = useState('');
  const [analysisResult, setAnalysisResult] = useState('');
  const [genPrompt, setGenPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'1:1' | '16:9' | '9:16' | '4:3' | '3:4'>('1:1');
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setError('Image is larger than 10 MB. Please choose a smaller file.');
      return;
    }
    setUploadedMime(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadedPreview(String(reader.result || ''));
      setAnalysisResult('');
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadedPreview || !isOnline) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/image/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: uploadedPreview,
          mimeType: uploadedMime,
          prompt: analyzePrompt,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Image analysis failed.');
      setAnalysisResult(data.analysis || '');
      onRecordAnalysis(data.approxTokens || 100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze image.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!genPrompt.trim() || !isOnline) return;
    setLoading(true);
    setError(null);
    setGeneratedUrl(null);
    try {
      const res = await fetch('/api/image/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: genPrompt.trim(), aspectRatio }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Image generation failed.');
      setGeneratedUrl(data.imageUrl);
      onSaveImage({
        id: `img_${Date.now()}`,
        prompt: genPrompt.trim(),
        imageUrl: data.imageUrl,
        aspectRatio,
        createdAt: Date.now(),
      });
      onRecordGeneration();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate image.');
    } finally {
      setLoading(false);
    }
  };

  const downloadImage = (url: string, label: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = `hamyd-ai-${label.slice(0, 24).replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`;
    a.click();
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 pb-24 lg:pb-12">
      <header className="space-y-1.5">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">{t.imageTitle}</h1>
        <p className="text-sm text-[var(--text-secondary)]">{t.imageSubtitle}</p>
      </header>

      {/* Mode Tabs */}
      <div className="inline-flex items-center p-1 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={() => {
            setTab('analyze');
            setError(null);
          }}
          className={`px-4 py-2 text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
            tab === 'analyze'
              ? 'bg-[var(--accent-gold)] text-[var(--accent-on-gold)] font-semibold'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {t.imageTabAnalyze}
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('generate');
            setError(null);
          }}
          className={`px-4 py-2 text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
            tab === 'generate'
              ? 'bg-[var(--accent-gold)] text-[var(--accent-on-gold)] font-semibold'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {t.imageTabGenerate}
        </button>
      </div>

      {!isOnline && (
        <div className="p-4 rounded-xl border border-[var(--border-gold)] bg-[var(--bg-surface)] flex items-center gap-2.5 text-sm text-[var(--warning)]">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>{t.offlineNoticeTitle}</span>
        </div>
      )}

      {tab === 'analyze' ? (
        <form onSubmit={handleAnalyze} className="space-y-5">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full min-h-[180px] rounded-2xl border border-dashed border-[var(--border-gold)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-alt)] transition-colors flex flex-col items-center justify-center gap-3 p-6 cursor-pointer overflow-hidden"
          >
            {uploadedPreview ? (
              <img
                src={uploadedPreview}
                alt="Uploaded preview"
                className="max-h-72 rounded-xl object-contain"
              />
            ) : (
              <>
                <Upload className="w-7 h-7 text-[var(--accent-gold)]" />
                <span className="text-sm text-[var(--text-secondary)]">{t.imageUploadHint}</span>
              </>
            )}
          </button>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={analyzePrompt}
              onChange={(e) => setAnalyzePrompt(e.target.value)}
              placeholder={t.imagePromptAnalyze}
              className="flex-1 px-4 py-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-gold)]"
            />
            <button
              type="submit"
              disabled={!uploadedPreview || loading || !isOnline}
              className="min-h-[46px] px-6 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-on-gold)] font-semibold text-sm hover:bg-[var(--accent-gold-strong)] disabled:opacity-40 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{t.imageAnalyzeBtn}</span>
            </button>
          </div>

          {error && (
            <div className="p-4 rounded-xl border border-[var(--danger)]/40 bg-[var(--bg-surface)] text-sm text-[var(--danger)]">
              {error}
            </div>
          )}

          {analysisResult && (
            <div className="p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-gold)]">
              <MarkdownRenderer content={analysisResult} />
            </div>
          )}
        </form>
      ) : (
        <form onSubmit={handleGenerate} className="space-y-5">
          <p className="text-xs text-[var(--text-muted)]">{t.imagePaidNote}</p>
          <textarea
            value={genPrompt}
            onChange={(e) => setGenPrompt(e.target.value)}
            rows={3}
            placeholder={t.imagePromptGenerate}
            className="w-full px-4 py-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-gold)]"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              {(['1:1', '16:9', '9:16', '4:3', '3:4'] as const).map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => setAspectRatio(ratio)}
                  className={`px-3 py-1.5 text-xs font-mono rounded-lg border transition-colors cursor-pointer min-h-[38px] ${
                    aspectRatio === ratio
                      ? 'border-[var(--border-gold)] bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] font-semibold'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={!genPrompt.trim() || loading || !isOnline}
              className="min-h-[46px] px-6 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-on-gold)] font-semibold text-sm hover:bg-[var(--accent-gold-strong)] disabled:opacity-40 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <ImageIcon className="w-4 h-4" />
              <span>{t.imageGenerateBtn}</span>
            </button>
          </div>

          {error && (
            <div className="p-4 rounded-xl border border-[var(--danger)]/40 bg-[var(--bg-surface)] text-sm text-[var(--danger)]">
              {error}
            </div>
          )}

          {generatedUrl && (
            <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-gold)] space-y-3">
              <img
                src={generatedUrl}
                alt={genPrompt}
                className="w-full max-h-[480px] object-contain rounded-xl bg-[#0A0A0B]"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[var(--text-muted)] truncate">{genPrompt}</span>
                <button
                  type="button"
                  onClick={() => downloadImage(generatedUrl, genPrompt)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-gold)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t.imageDownload}</span>
                </button>
              </div>
            </div>
          )}
        </form>
      )}

      {/* Local Saved Gallery */}
      {savedImages.length > 0 && (
        <section className="space-y-3 pt-4 border-t border-[var(--border-subtle)]">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Saved locally</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {savedImages.map((img) => (
              <div
                key={img.id}
                className="rounded-xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col"
              >
                <img
                  src={img.imageUrl}
                  alt={img.prompt}
                  className="w-full aspect-square object-cover bg-[#0A0A0B]"
                />
                <div className="p-2.5 flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => downloadImage(img.imageUrl, img.prompt)}
                    className="inline-flex items-center gap-1 text-[var(--accent-gold)] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <span className="truncate text-[var(--text-muted)] flex-1">{img.prompt}</span>
                  <button
                    type="button"
                    onClick={() => onDeleteImage(img.id)}
                    className="text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                    aria-label={t.delete}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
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
