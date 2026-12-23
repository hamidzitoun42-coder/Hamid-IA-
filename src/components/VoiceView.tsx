import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, VolumeX, WifiOff, Loader2, Radio } from 'lucide-react';
import { MarkdownRenderer } from './MarkdownRenderer';
import type { Translations } from '../i18n';
import type { AppSettings } from '../types';

interface VoiceViewProps {
  t: Translations;
  settings: AppSettings;
  isOnline: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onRecordUsage: (tokens: number) => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type WindowWithSpeech = Window & {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
};

export function VoiceView({
  t,
  settings,
  isOnline,
  onUpdateSettings,
  onRecordUsage,
}: VoiceViewProps) {
  const [status, setStatus] = useState<'idle' | 'listening' | 'transcribing' | 'thinking' | 'speaking'>('idle');
  const [transcript, setTranscript] = useState('');
  const [reply, setReply] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedBrowserVoice, setSelectedBrowserVoice] = useState('');
  const [level, setLevel] = useState<number[]>(() => Array(16).fill(0.15));

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      setAvailableVoices(voices);
      if (!selectedBrowserVoice && voices.length > 0) {
        const matchIdx = voices.findIndex((v) => v.lang.startsWith(settings.speechLocale.slice(0, 2)));
        const idx = matchIdx >= 0 ? matchIdx : 0;
        const chosen = voices[idx];
        setSelectedBrowserVoice(`${chosen.voiceURI || chosen.name}::${chosen.lang}::${idx}`);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      stopAll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopAudioMonitor = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
    setLevel(Array(16).fill(0.15));
  };

  const stopAll = () => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    recorderRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    stopAudioMonitor();
    setStatus('idle');
  };

  const speakResponse = async (text: string) => {
    const plain = text.replace(/[#*`>_~]/g, '').slice(0, 900);
    if (!plain.trim()) {
      setStatus('idle');
      return;
    }
    setStatus('speaking');

    if (settings.ttsEngine === 'cloud' && isOnline) {
      try {
        const res = await fetch('/api/voice/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: plain,
            voice: settings.cloudVoice,
            language: settings.speechLocale,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'TTS request failed.');
        const audio = new Audio(data.audioUrl);
        audio.playbackRate = settings.speechRate;
        audioRef.current = audio;
        audio.onended = () => {
          setStatus('idle');
          if (settings.handsFreeVoice) startListening();
        };
        audio.onerror = () => setStatus('idle');
        await audio.play();
        return;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Cloud voice unavailable — falling back to device voice.');
      }
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(plain);
      utter.lang = settings.speechLocale;
      utter.rate = settings.speechRate;
      const chosen = availableVoices.find(
        (v, idx) => `${v.voiceURI || v.name}::${v.lang}::${idx}` === selectedBrowserVoice
      );
      if (chosen) utter.voice = chosen;
      utter.onend = () => {
        setStatus('idle');
        if (settings.handsFreeVoice && isOnline) {
          startListening();
        }
      };
      utter.onerror = () => setStatus('idle');
      window.speechSynthesis.speak(utter);
    } else {
      setStatus('idle');
    }
  };

  const askAssistant = async (spokenText: string) => {
    if (!spokenText.trim()) {
      setStatus('idle');
      return;
    }
    if (!isOnline) {
      setError(t.offlineNoticeBody);
      setStatus('idle');
      return;
    }
    setStatus('thinking');
    setReply('');
    setError(null);
    try {
      const res = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: spokenText }],
          language: settings.language,
          thinkingLevel: 'minimal',
          model: settings.chatModel,
        }),
      });
      if (!res.ok || !res.body) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Voice response failed.');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let full = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';
        for (const raw of events) {
          const lines = raw.split('\n');
          const evtType = lines.find((l) => l.startsWith('event:'))?.slice(6).trim();
          const dataLine = lines.find((l) => l.startsWith('data:'))?.slice(5).trim();
          if (!dataLine) continue;
          const parsed = JSON.parse(dataLine);
          if (evtType === 'delta' && parsed.text) {
            full += parsed.text;
            setReply(full);
          } else if (evtType === 'error') {
            throw new Error(parsed.message || 'AI error');
          }
        }
      }
      onRecordUsage(Math.max(1, Math.round(full.length / 4)));
      await speakResponse(full);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach the assistant.');
      setStatus('idle');
    }
  };

  const startWaveform = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (!streamRef.current) {
          ctx.close().catch(() => {});
          return;
        }
        analyser.getByteFrequencyData(data);
        const bars = Array.from({ length: 16 }, (_, i) =>
          Math.max(0.12, (data[i] || 0) / 255)
        );
        setLevel(bars);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
      return stream;
    } catch {
      return null;
    }
  };

  const startListening = async () => {
    setError(null);
    const SpeechRec =
      (window as WindowWithSpeech).SpeechRecognition ||
      (window as WindowWithSpeech).webkitSpeechRecognition;

    if (SpeechRec) {
      setTranscript('');
      setStatus('listening');
      await startWaveform();
      const rec = new SpeechRec();
      rec.lang = settings.speechLocale;
      rec.continuous = false;
      rec.interimResults = true;
      let latest = '';
      rec.onresult = (e) => {
        const parts: string[] = [];
        for (let i = 0; i < e.results.length; i++) {
          parts.push(e.results[i][0].transcript);
        }
        latest = parts.join(' ');
        setTranscript(latest);
      };
      rec.onerror = (e) => {
        stopAudioMonitor();
        if (e.error === 'not-allowed') {
          setError('Microphone permission denied. Please allow microphone access in your browser settings.');
        } else {
          setError(`Speech recognition error: ${e.error}`);
        }
        setStatus('idle');
      };
      rec.onend = () => {
        stopAudioMonitor();
        if (latest.trim()) {
          askAssistant(latest.trim());
        } else {
          setStatus('idle');
        }
      };
      recognitionRef.current = rec;
      rec.start();
      return;
    }

    // Fallback: record audio and send to Gemini transcribe on the server
    if (!isOnline) {
      setError('Speech recognition is unavailable in this browser offline.');
      return;
    }
    const stream = await startWaveform();
    if (!stream) {
      setError('Microphone permission is required for voice input.');
      return;
    }
    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(stream);
    recorderRef.current = recorder;
    setStatus('listening');
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = async () => {
      stopAudioMonitor();
      const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
      const reader = new FileReader();
      reader.onloadend = async () => {
        setStatus('transcribing');
        try {
          const res = await fetch('/api/voice/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64: String(reader.result || ''),
              mimeType: blob.type || 'audio/webm',
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Transcription failed');
          setTranscript(data.text || '');
          await askAssistant(data.text || '');
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Transcription failed');
          setStatus('idle');
        }
      };
      reader.readAsDataURL(blob);
    };
    recorder.start();
  };

  const isActive = status === 'listening' || status === 'transcribing' || status === 'thinking' || status === 'speaking';

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8 pb-24 lg:pb-12">
      <header className="space-y-1.5">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">{t.voiceTitle}</h1>
        <p className="text-sm text-[var(--text-secondary)]">{t.voiceSubtitle}</p>
        <p className="text-xs text-[var(--text-muted)]">
          {t.voiceOfflineNote} · {t.voiceOnlineNote}
        </p>
      </header>

      {/* Center Voice Console */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-gold)] p-6 sm:p-10 flex flex-col items-center gap-6 text-center">
        {/* Audio Visualizer Bars */}
        <div className="h-20 flex items-center justify-center gap-1.5 w-full max-w-xs" aria-hidden="true">
          {level.map((val, idx) => (
            <div
              key={idx}
              className="w-1.5 rounded-full bg-[var(--accent-gold)] transition-transform duration-100"
              style={{
                height: '100%',
                transform: `scaleY(${status === 'speaking' ? 0.35 + ((idx * 17) % 10) * 0.05 : val})`,
                opacity: status === 'idle' ? 0.3 : 0.95,
              }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => (isActive ? stopAll() : startListening())}
          className={`w-20 h-20 rounded-full flex items-center justify-center transition-transform active:scale-95 cursor-pointer border ${
            status === 'listening'
              ? 'bg-[var(--danger)] text-white border-[var(--danger)]'
              : 'bg-[var(--accent-gold)] text-[var(--accent-on-gold)] border-[var(--accent-gold)] hover:bg-[var(--accent-gold-strong)]'
          }`}
          aria-label={isActive ? t.voiceStop : t.voiceStart}
        >
          {status === 'thinking' || status === 'transcribing' ? (
            <Loader2 className="w-8 h-8 animate-spin" />
          ) : status === 'listening' ? (
            <MicOff className="w-8 h-8" />
          ) : status === 'speaking' ? (
            <VolumeX className="w-8 h-8" />
          ) : (
            <Mic className="w-8 h-8" />
          )}
        </button>

        <div className="space-y-1">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            {status === 'idle'
              ? t.voiceStart
              : status === 'listening'
              ? t.voiceListening
              : status === 'transcribing'
              ? 'Transcribing...'
              : status === 'thinking'
              ? t.voiceThinking
              : t.stopSpeaking}
          </p>
          {!isOnline && (
            <p className="inline-flex items-center gap-1.5 text-xs text-[var(--warning)]">
              <WifiOff className="w-3.5 h-3.5" />
              <span>{t.statusOffline}</span>
            </p>
          )}
        </div>

        {/* Hands-free toggle */}
        <button
          type="button"
          onClick={() => onUpdateSettings({ handsFreeVoice: !settings.handsFreeVoice })}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer min-h-[40px] ${
            settings.handsFreeVoice
              ? 'border-[var(--border-gold)] bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
              : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
          }`}
        >
          <Radio className="w-3.5 h-3.5" />
          <span>{t.voiceHandsFree}</span>
        </button>
      </section>

      {error && (
        <div className="p-4 rounded-xl border border-[var(--danger)]/40 bg-[var(--bg-surface)] text-sm text-[var(--danger)]">
          {error}
        </div>
      )}

      {/* Transcript & Response */}
      {(transcript || reply) && (
        <section className="space-y-4">
          {transcript && (
            <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
              <p className="text-xs text-[var(--text-muted)]">You</p>
              <p className="text-sm sm:text-base text-[var(--text-primary)]">{transcript}</p>
            </div>
          )}
          {reply && (
            <div className="p-4 sm:p-5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-gold)] space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs text-[var(--accent-gold)] font-medium">HAMYD AI</p>
                <button
                  type="button"
                  onClick={() => speakResponse(reply)}
                  className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--accent-gold)] cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{t.speak}</span>
                </button>
              </div>
              <MarkdownRenderer content={reply} />
            </div>
          )}
        </section>
      )}

      {/* Voice Settings Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-subtle)]">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[var(--text-secondary)]">
            Recognition & Speech Locale
          </label>
          <select
            value={settings.speechLocale}
            onChange={(e) => onUpdateSettings({ speechLocale: e.target.value })}
            className="w-full px-3 py-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-gold)]"
          >
            <option value="ar-MA">Arabic / Darija (ar-MA)</option>
            <option value="ar-SA">Arabic (ar-SA)</option>
            <option value="fr-FR">Français (fr-FR)</option>
            <option value="en-US">English (en-US)</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[var(--text-secondary)]">
            Speech Engine
          </label>
          <select
            value={settings.ttsEngine}
            onChange={(e) => onUpdateSettings({ ttsEngine: e.target.value as 'browser' | 'cloud' })}
            className="w-full px-3 py-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-gold)]"
          >
            <option value="browser">Device Voice (Works offline)</option>
            <option value="cloud">Cloud Studio TTS (Online)</option>
          </select>
        </div>

        {settings.ttsEngine === 'browser' && availableVoices.length > 0 && (
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Device Voice</label>
            <select
              value={selectedBrowserVoice}
              onChange={(e) => setSelectedBrowserVoice(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-gold)]"
            >
              {availableVoices.map((v, idx) => {
                const voiceKey = `${v.voiceURI || v.name}::${v.lang}::${idx}`;
                return (
                  <option key={voiceKey} value={voiceKey}>
                    {v.name} ({v.lang})
                  </option>
                );
              })}
            </select>
          </div>
        )}

        {settings.ttsEngine === 'cloud' && (
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Cloud Voice</label>
            <select
              value={settings.cloudVoice}
              onChange={(e) =>
                onUpdateSettings({
                  cloudVoice: e.target.value as AppSettings['cloudVoice'],
                })
              }
              className="w-full px-3 py-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-gold)]"
            >
              <option value="Kore">Kore (Warm & clear)</option>
              <option value="Puck">Puck (Bright)</option>
              <option value="Charon">Charon (Deep & calm)</option>
              <option value="Fenrir">Fenrir (Grounded)</option>
              <option value="Zephyr">Zephyr (Airy)</option>
            </select>
          </div>
        )}

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
            <label htmlFor="speech-rate">Speed</label>
            <span className="tabular-nums">{settings.speechRate.toFixed(2)}x</span>
          </div>
          <input
            id="speech-rate"
            type="range"
            min="0.7"
            max="1.5"
            step="0.05"
            value={settings.speechRate}
            onChange={(e) => onUpdateSettings({ speechRate: parseFloat(e.target.value) })}
            className="w-full accent-[#D4AF37]"
          />
        </div>
      </section>
    </div>
  );
}
