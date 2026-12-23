import React, { useState } from 'react';
import {
  ArrowUp,
  FileText,
  Gamepad2,
  Image as ImageIcon,
  MessageSquare,
  Mic,
  PenTool,
  Wifi,
  WifiOff,
  AlertTriangle,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import type { Translations } from '../i18n';
import type { AppView, Conversation, Language, ServerStatus } from '../types';
import { LANGUAGE_META } from '../i18n';

interface HomeViewProps {
  t: Translations;
  language: Language;
  isOnline: boolean;
  serverStatus: ServerStatus | null;
  recentConversations: Conversation[];
  onQuickPrompt: (prompt: string) => void;
  onNavigate: (view: AppView) => void;
  onOpenConversation: (id: string) => void;
}

const STARTER_PROMPTS: Record<Language, string[]> = {
  ary: [
    'شرح ليا الذكاء الاصطناعي بالدارجة المغربية بطريقة ساهلة',
    'كتب ليا إيميل مهني كنطلب فيه اجتماع عمل',
    'عطيني خطة أسبوعية باش نتعلم البرمجة من الصفر',
    'لخص ليا الفرق بين التطبيقات المحلية والسحابية',
  ],
  ar: [
    'اشرح لي كيف يعمل الذكاء الاصطناعي بأسلوب مبسط',
    'اكتب بريداً إلكترونياً رسمياً لطلب اجتماع عمل',
    'ضع خطة عملية لتعلم البرمجة خلال 30 يوماً',
    'ما الفرق بين المعالجة المحلية والسحابية للبيانات؟',
  ],
  fr: [
    'Explique-moi l’IA de manière simple avec des exemples concrets',
    'Rédige un e-mail professionnel pour proposer un partenariat',
    'Crée un plan hebdomadaire pour apprendre Kotlin et Compose',
    'Compare le traitement IA local (hors ligne) et cloud',
  ],
  en: [
    'Explain how on-device vs cloud AI works in plain terms',
    'Draft a crisp professional email requesting a project review',
    'Create a focused 7-day plan to learn Kotlin and Jetpack Compose',
    'Help me brainstorm 5 practical productivity app ideas',
  ],
};

export function HomeView({
  t,
  language,
  isOnline,
  serverStatus,
  recentConversations,
  onQuickPrompt,
  onNavigate,
  onOpenConversation,
}: HomeViewProps) {
  const [prompt, setPrompt] = useState('');
  const [backdropFailed, setBackdropFailed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = prompt.trim();
    if (!cleaned) return;
    onQuickPrompt(cleaned);
    setPrompt('');
  };

  const statusLabel = !isOnline
    ? t.statusOffline
    : serverStatus && !serverStatus.configured
    ? t.statusNoKey
    : t.statusOnline;

  const statusIcon = !isOnline ? (
    <WifiOff className="w-3.5 h-3.5 text-[var(--warning)]" />
  ) : serverStatus && !serverStatus.configured ? (
    <AlertTriangle className="w-3.5 h-3.5 text-[var(--warning)]" />
  ) : (
    <Wifi className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
  );

  const shortcuts: Array<{
    view: AppView;
    title: string;
    desc: string;
    icon: React.ReactNode;
    meta: string;
  }> = [
    {
      view: 'voice',
      title: t.shortcutVoice,
      desc: t.shortcutVoiceDesc,
      icon: <Mic className="w-5 h-5 text-[var(--accent-gold)]" />,
      meta: 'STT / TTS',
    },
    {
      view: 'images',
      title: t.shortcutImages,
      desc: t.shortcutImagesDesc,
      icon: <ImageIcon className="w-5 h-5 text-[var(--accent-gold)]" />,
      meta: 'Analyze · Create',
    },
    {
      view: 'docs',
      title: t.shortcutDocs,
      desc: t.shortcutDocsDesc,
      icon: <FileText className="w-5 h-5 text-[var(--accent-gold)]" />,
      meta: 'PDF · DOCX · XLSX · PPTX',
    },
    {
      view: 'writing',
      title: t.shortcutWriting,
      desc: t.shortcutWritingDesc,
      icon: <PenTool className="w-5 h-5 text-[var(--accent-gold)]" />,
      meta: '8 tools',
    },
    {
      view: 'game',
      title: t.shortcutGame,
      desc: t.shortcutGameDesc,
      icon: <Gamepad2 className="w-5 h-5 text-[var(--accent-gold)]" />,
      meta: 'Offline ready',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8 pb-24 lg:pb-12">
      {/* Hero Banner with Architectural Obsidian Backdrop */}
      <section className="relative rounded-2xl overflow-hidden border border-[var(--border-gold)] bg-[#0C0C0E] text-[#F4F1EA]">
        {!backdropFailed && (
          <img
            src="/src/assets/images/hamyd_dashboard_backdrop_1798054004746.jpg"
            alt="Obsidian Moroccan architectural wall relief"
            referrerPolicy="no-referrer"
            onError={() => setBackdropFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(10,10,11,0.58) 0%, rgba(10,10,11,0.88) 70%, rgba(10,10,11,0.96) 100%)',
          }}
        />
        <div className="relative z-10 p-6 sm:p-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <BrandMark size="lg" />
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-[#C7BFA9]">
                  <span className="inline-flex items-center gap-1.5">
                    {statusIcon}
                    <span>{statusLabel}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{LANGUAGE_META[language].native}</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F1EA]">
                  {t.welcomeTitle}
                </h1>
              </div>
            </div>
          </div>

          <p className="text-sm sm:text-base text-[#D4CEC0] max-w-2xl leading-relaxed">
            {t.welcomeSubtitle}
          </p>

          {/* Main Chat Input */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex items-center gap-2 p-2 rounded-xl bg-[#141417]/95 border border-[var(--border-gold)] focus-within:ring-2 focus-within:ring-[#D4AF37]/40 transition-shadow">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={t.homePromptPlaceholder}
                className="flex-1 bg-transparent px-3 py-2.5 text-sm sm:text-base text-[#F4F1EA] placeholder:text-[#8E8779] focus:outline-none min-w-0"
              />
              <button
                type="button"
                onClick={() => onNavigate('voice')}
                aria-label={t.shortcutVoice}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#D4AF37] hover:bg-white/8 transition-colors cursor-pointer shrink-0"
              >
                <Mic className="w-5 h-5" />
              </button>
              <button
                type="submit"
                disabled={!prompt.trim()}
                aria-label={t.send}
                className="min-h-[44px] min-w-[44px] px-4 flex items-center justify-center gap-2 rounded-lg bg-[#D4AF37] text-[#0A0A0B] font-semibold text-sm hover:bg-[#E4C358] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowUp className="w-4 h-4" />
                <span className="hidden sm:inline">{t.send}</span>
              </button>
            </div>
          </form>

          {/* Starter suggestions (plain clickable prompts) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {STARTER_PROMPTS[language].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => onQuickPrompt(sample)}
                className="text-start px-3.5 py-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-xs sm:text-sm text-[#DFD9CB] transition-colors cursor-pointer min-h-[44px]"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Honest Offline Banner when disconnected */}
      {!isOnline && (
        <div className="p-4 sm:p-5 rounded-xl border border-[var(--border-gold)] bg-[var(--bg-surface)] space-y-1.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--warning)]">
            <WifiOff className="w-4 h-4" />
            <span>{t.offlineNoticeTitle}</span>
          </div>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{t.offlineNoticeBody}</p>
        </div>
      )}

      {/* Workspace Shortcuts */}
      <section className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {shortcuts.map((item) => (
            <button
              key={item.view}
              type="button"
              onClick={() => onNavigate(item.view)}
              className="group text-start p-5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-gold)] transition-colors flex flex-col justify-between gap-4 min-h-[128px] cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                {item.icon}
                <span className="text-xs text-[var(--text-muted)] font-mono">{item.meta}</span>
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-gold)] transition-colors">
                  {item.title}
                </h2>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-snug">
                  {item.desc}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Recent Conversations */}
      <section className="space-y-3">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">{t.recentChats}</h2>
          <button
            type="button"
            onClick={() => onNavigate('chat')}
            className="text-xs font-medium text-[var(--accent-gold)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.navChat}
          </button>
        </div>

        {recentConversations.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)] py-4">{t.noRecentChats}</p>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {recentConversations.slice(0, 5).map((conv) => (
              <button
                key={conv.id}
                type="button"
                onClick={() => onOpenConversation(conv.id)}
                className="w-full py-3.5 flex items-center justify-between gap-4 text-start hover:bg-[var(--bg-surface-alt)] px-2 rounded-lg transition-colors cursor-pointer min-h-[52px]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <MessageSquare className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
                  <span className="text-sm font-medium text-[var(--text-primary)] truncate">
                    {conv.title}
                  </span>
                </div>
                <span className="text-xs text-[var(--text-muted)] tabular-nums whitespace-nowrap shrink-0">
                  {conv.messages.length} msg ·{' '}
                  {new Date(conv.updatedAt).toLocaleDateString(
                    language === 'fr' ? 'fr-FR' : language === 'en' ? 'en-US' : 'ar-MA',
                    { month: 'short', day: 'numeric' }
                  )}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
