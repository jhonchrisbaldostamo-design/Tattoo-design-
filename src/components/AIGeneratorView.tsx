import React, { useState } from 'react';
import { Loader2, Printer, Sliders, Wand2 } from 'lucide-react';
import type { Language, TattooDesign, TattooStyle } from '../types/studio';
import { getCopy } from '../data/i18n';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface AIGeneratorViewProps {
  language: Language;
  history: TattooDesign[];
  onGenerated: (design: TattooDesign) => void;
  onSendToStudio: (design: TattooDesign) => void;
  onPrintDirect: (design: TattooDesign) => void;
}

const AI_STYLES: Exclude<TattooStyle, 'All' | '2026 Trends' | 'Saved'>[] = [
  'Cybersigilism',
  'Fine Line',
  'Japanese',
  'Traditional',
  'Geometric',
  'Blackwork',
  'Minimalist',
];

const PLACEMENTS = ['Forearm', 'Upper Arm / Bicep', 'Calf / Shin', 'Chest / Sternum', 'Full Back', 'Wrist / Ankle'];

const COMPLEXITIES = ['Simple', 'Balanced', 'Intricate'] as const;

const PROMPT_IDEAS_FIL = [
  '2026 Cybersigilism wings na may sharp thorns at star sigil',
  'Ornamental sternum diamond na may hanging chains at moon',
  'Sumi-e abstract koi fish na may brushstroke waves para sa forearm',
  'Y2K cyber flame heart na may four-point star halo',
];

const PROMPT_IDEAS_EN = [
  '2026 Cybersigilism wings with razor-sharp thorns and star sigil',
  'Ornamental diamond sternum piece with hanging chains and crescent moons',
  'Abstract sumi-e brushstroke koi fish flowing up the forearm',
  'Neo-tribal Y2K flame heart wrapped in a four-point star halo',
];

export const AIGeneratorView: React.FC<AIGeneratorViewProps> = ({
  language,
  history,
  onGenerated,
  onSendToStudio,
  onPrintDirect,
}) => {
  const t = getCopy(language);
  const isOnline = useOnlineStatus();

  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState<Exclude<TattooStyle, 'All' | '2026 Trends' | 'Saved'>>('Cybersigilism');
  const [placement, setPlacement] = useState(PLACEMENTS[0]);
  const [complexity, setComplexity] = useState<(typeof COMPLEXITIES)[number]>('Balanced');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeResult, setActiveResult] = useState<TattooDesign | null>(history[0] ?? null);

  const ideas = language === 'fil' ? PROMPT_IDEAS_FIL : PROMPT_IDEAS_EN;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (prompt.trim().length < 3) {
      setError(
        language === 'fil'
          ? 'Maglagay muna ng description ng tattoo design (hindi bababa sa 3 letra).'
          : 'Please enter a tattoo design description first (at least 3 characters).'
      );
      return;
    }

    if (!isOnline) {
      setError(t.aiOfflineWarn);
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/ai/generate-tattoo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          style,
          placement,
          complexity,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate tattoo stencil.');
      }

      const w = Number(data.suggestedWidthCm) || 12;
      const h = Number(data.suggestedHeightCm) || 14;
      const newDesign: TattooDesign = {
        id: `ai-${Date.now()}`,
        title: data.title || prompt.trim().slice(0, 32),
        style,
        src: data.svgDataUrl,
        aspectRatio: Number((w / h).toFixed(2)) || 1,
        defaultWidthCm: w,
        source: 'ai',
        description: data.description,
        stencilTip: data.stencilTip,
        epsonTip: data.epsonTip,
        createdAt: Date.now(),
      };

      setActiveResult(newDesign);
      onGenerated(newDesign);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : language === 'fil'
            ? 'May error sa pag-generate. Pakisubukan muli.'
            : 'Generation failed. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-8">
      <div className="pb-6 border-b border-zinc-200">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
          {t.aiTitle}
        </h1>
        <p className="mt-1.5 text-sm text-zinc-600 max-w-2xl">{t.aiSubtitle}</p>
      </div>

      {!isOnline && (
        <div className="mt-5 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
          {t.aiOfflineWarn}
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-[420px_1fr] gap-6 items-start">
        {/* Composer Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-zinc-200 bg-white p-5 flex flex-col gap-4"
        >
          <div>
            <label htmlFor="ai-prompt" className="block text-xs font-semibold text-zinc-900 mb-1.5">
              {t.aiPromptLabel}
            </label>
            <textarea
              id="ai-prompt"
              rows={4}
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                if (error) setError(null);
              }}
              placeholder={t.aiPromptPlaceholder}
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#254EDB] focus:outline-none resize-none"
            />
            {error && (
              <p role="alert" className="mt-2 text-xs font-medium text-red-700">
                {error}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ideas.map((idea) => (
              <button
                key={idea}
                type="button"
                onClick={() => {
                  setPrompt(idea);
                  setError(null);
                }}
                className="rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-left text-[11px] text-zinc-700 hover:bg-zinc-100 cursor-pointer"
              >
                {idea}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ai-style" className="block text-xs font-medium text-zinc-700 mb-1">
                {t.aiStyleLabel}
              </label>
              <select
                id="ai-style"
                value={style}
                onChange={(e) => setStyle(e.target.value as Exclude<TattooStyle, 'All' | '2026 Trends' | 'Saved'>)}
                className="w-full rounded-md border border-zinc-300 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-[#254EDB] focus:outline-none"
              >
                {AI_STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ai-placement" className="block text-xs font-medium text-zinc-700 mb-1">
                {t.aiPlacementLabel}
              </label>
              <select
                id="ai-placement"
                value={placement}
                onChange={(e) => setPlacement(e.target.value)}
                className="w-full rounded-md border border-zinc-300 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-[#254EDB] focus:outline-none"
              >
                {PLACEMENTS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-zinc-700 mb-1">
              {t.aiComplexityLabel}
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-100 rounded-md">
              {COMPLEXITIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setComplexity(c)}
                  aria-pressed={complexity === c}
                  className={`rounded py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    complexity === c
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="mt-1 flex w-full items-center justify-center gap-2 rounded-md bg-[#254EDB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D3FAD] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                {t.aiGenerating}
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4" aria-hidden="true" />
                {t.aiGenerateBtn}
              </>
            )}
          </button>

          <p className="text-[11px] text-zinc-500 leading-relaxed">
            {language === 'fil'
              ? 'Gumagawa ng crisp pure-black vector SVG stencil — walang pixelation kahit i-zoom sa full sleeve o A4 sa Epson L3210.'
              : 'Generates crisp pure-black vector SVG stencils with zero blur at any size on Epson L3210 or thermal printers.'}
          </p>
        </form>

        {/* Live Result Preview */}
        <div className="flex flex-col gap-6">
          <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
            {isLoading ? (
              <div className="flex aspect-[4/3] flex-col items-center justify-center p-8 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-[#254EDB]" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-zinc-800">{t.aiGenerating}</p>
              </div>
            ) : activeResult ? (
              <>
                <div className="drafting-surface flex items-center justify-center p-6 sm:p-10 min-h-[340px]">
                  <div className="bg-white p-5 shadow-md ring-1 ring-zinc-300/80 max-w-[380px] w-full aspect-square flex items-center justify-center">
                    <img
                      src={activeResult.src}
                      alt={activeResult.title}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                </div>
                <div className="p-5 border-t border-zinc-200">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <h2 className="text-lg font-semibold text-zinc-900">{activeResult.title}</h2>
                      <p className="text-xs text-zinc-500 font-mono tabular-nums mt-0.5">
                        {activeResult.style} · Suggested {activeResult.defaultWidthCm} cm · Vector SVG
                      </p>
                      {activeResult.description && (
                        <p className="mt-2 text-sm text-zinc-600">{activeResult.description}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSendToStudio(activeResult)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
                      >
                        <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.aiSendToStudio}
                      </button>
                      <button
                        type="button"
                        onClick={() => onPrintDirect(activeResult)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#254EDB] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1D3FAD] cursor-pointer whitespace-nowrap"
                      >
                        <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.aiPrintDirect}
                      </button>
                    </div>
                  </div>

                  {(activeResult.stencilTip || activeResult.epsonTip) && (
                    <div className="mt-4 pt-4 border-t border-zinc-100 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      {activeResult.stencilTip && (
                        <div>
                          <span className="font-semibold text-zinc-900">{t.tipTitle}</span>
                          <p className="mt-0.5 text-zinc-600 leading-relaxed">{activeResult.stencilTip}</p>
                        </div>
                      )}
                      {activeResult.epsonTip && (
                        <div>
                          <span className="font-semibold text-zinc-900">Epson L3210</span>
                          <p className="mt-0.5 text-zinc-600 leading-relaxed">{activeResult.epsonTip}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex aspect-[4/3] flex-col items-center justify-center p-10 text-center">
                <Wand2 className="h-8 w-8 text-zinc-300" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-zinc-700">{t.aiHistoryEmpty}</p>
              </div>
            )}
          </div>

          {/* Offline AI History */}
          {history.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-zinc-900 mb-3">{t.aiHistoryTitle}</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveResult(item)}
                    className={`rounded-md border bg-white p-2 text-left transition-colors cursor-pointer ${
                      activeResult?.id === item.id
                        ? 'border-[#254EDB] ring-1 ring-[#254EDB]'
                        : 'border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    <div className="aspect-square bg-white flex items-center justify-center p-1">
                      <img src={item.src} alt={item.title} className="max-h-full max-w-full object-contain" />
                    </div>
                    <p className="mt-1.5 text-[11px] font-medium text-zinc-900 truncate">{item.title}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
