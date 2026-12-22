import React, { useMemo, useRef, useState } from 'react';
import { Printer, Sliders, Trash2, Upload, X } from 'lucide-react';
import type { Language, TattooDesign, TattooStyle } from '../types/studio';
import { getCopy } from '../data/i18n';

interface GalleryViewProps {
  language: Language;
  builtinDesigns: TattooDesign[];
  savedDesigns: TattooDesign[];
  onSelectEdit: (design: TattooDesign) => void;
  onSelectPrint: (design: TattooDesign) => void;
  onDeleteSaved: (id: string) => void;
  onUploadFile: (file: File) => void;
  onGoStudio: () => void;
}

const STYLE_FILTERS: TattooStyle[] = [
  'All',
  '2026 Trends',
  'Cybersigilism',
  'Fine Line',
  'Japanese',
  'Traditional',
  'Geometric',
  'Blackwork',
  'Minimalist',
  'Saved',
];

const QUICK_SEARCH_TERMS = [
  '2026',
  '2027',
  'Cybersigil',
  'Y2K',
  'Hannya',
  'Koi',
  'Sternum',
  'Butterfly',
  '888',
  'Pinoy',
];

export const GalleryView: React.FC<GalleryViewProps> = ({
  language,
  builtinDesigns,
  savedDesigns,
  onSelectEdit,
  onSelectPrint,
  onDeleteSaved,
  onUploadFile,
  onGoStudio,
}) => {
  const t = getCopy(language);
  const [filter, setFilter] = useState<TattooStyle>('2026 Trends');
  const [search, setSearch] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const visibleDesigns = useMemo(() => {
    const allPool = [...savedDesigns, ...builtinDesigns];
    const pool =
      filter === 'Saved'
        ? savedDesigns
        : filter === '2026 Trends'
          ? builtinDesigns.filter((d) => d.trending || d.yearTag === '2026' || d.yearTag === '2027')
          : filter === 'All'
            ? allPool
            : allPool.filter((d) => d.style === filter);

    const q = search.trim().toLowerCase();
    if (!q) return pool;
    const searchPool = allPool; // Search across entire library so users always find what they type
    return searchPool.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.style.toLowerCase().includes(q) ||
        (d.yearTag?.toLowerCase().includes(q) ?? false) ||
        (d.description?.toLowerCase().includes(q) ?? false) ||
        (d.tags?.some((tag) => tag.toLowerCase().includes(q)) ?? false)
    );
  }, [filter, search, savedDesigns, builtinDesigns]);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onUploadFile(file);
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
            {t.galleryTitle}
          </h1>
          <p className="mt-1.5 text-sm text-zinc-600 max-w-2xl">
            {language === 'fil'
              ? 'Koleksyon ng astig at sikat na 2026–2027 tattoo designs — pwede i-search, i-edit, at diretsong i-print kahit offline.'
              : 'Curated 2026–2027 trending tattoo designs — searchable, customizable, and ready to print offline.'}
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              language === 'fil'
                ? 'I-search: 2026, cybersigil, koi, hannya...'
                : 'Search: 2026, cybersigil, koi, hannya...'
            }
            aria-label={language === 'fil' ? 'Maghanap ng design' : 'Search designs'}
            className="w-full rounded-md border border-zinc-300 bg-white pl-3 pr-8 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#254EDB] focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label={language === 'fil' ? 'Burahin search' : 'Clear search'}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Quick Search Keyword Row */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {QUICK_SEARCH_TERMS.map((term) => {
            const active = search.toLowerCase() === term.toLowerCase();
            return (
              <button
                key={term}
                type="button"
                onClick={() => setSearch(active ? '' : term)}
                className={`rounded border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-[#254EDB] bg-[#254EDB] text-white'
                    : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                {term}
              </button>
            );
          })}
        </div>
        <span className="text-xs font-mono text-zinc-500 tabular-nums whitespace-nowrap">
          {visibleDesigns.length} {visibleDesigns.length === 1 ? 'design' : 'designs'}
        </span>
      </div>

      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`mt-5 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-lg border border-dashed p-4 transition-colors ${
          isDragging
            ? 'border-[#254EDB] bg-[#254EDB]/5'
            : 'border-zinc-300 bg-white'
        }`}
      >
        <div className="flex items-center gap-3 text-center sm:text-left">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-zinc-100 text-zinc-700">
            <Upload className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-900">{t.uploadDropTitle}</p>
            <p className="text-xs text-zinc-500">{t.uploadDropHint}</p>
          </div>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUploadFile(file);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="rounded-md bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {t.uploadBtn}
        </button>
      </div>

      {/* Filter Bar */}
      <div className="mt-5 flex items-center gap-1 p-1 bg-zinc-200/70 rounded-lg overflow-x-auto">
        {STYLE_FILTERS.map((s) => {
          const active = !search.trim() && filter === s;
          const label = s === 'Saved' ? `${s} (${savedDesigns.length})` : s;
          return (
            <button
              key={s}
              type="button"
              onClick={() => {
                setSearch('');
                setFilter(s);
              }}
              aria-pressed={active}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Grid */}
      {visibleDesigns.length === 0 ? (
        <div className="mt-10 rounded-lg border border-zinc-200 bg-white py-14 px-6 text-center">
          <h2 className="text-base font-semibold text-zinc-900">
            {search.trim()
              ? language === 'fil'
                ? `Walang design na tumugma sa "${search}"`
                : `No designs matched "${search}"`
              : t.savedEmptyTitle}
          </h2>
          <p className="mt-1.5 text-sm text-zinc-600 max-w-md mx-auto">
            {search.trim()
              ? language === 'fil'
                ? 'Subukan ang ibang keyword tulad ng 2026, cybersigil, hannya, koi, o butterfly.'
                : 'Try another keyword like 2026, cybersigil, hannya, koi, or butterfly.'
              : t.savedEmptyDesc}
          </p>
          {search.trim() ? (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setFilter('All');
              }}
              className="mt-5 rounded-md bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 cursor-pointer"
            >
              {language === 'fil' ? 'Ipakita Lahat ng Design' : 'Show All Designs'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onGoStudio}
              className="mt-5 rounded-md bg-[#254EDB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D3FAD] cursor-pointer"
            >
              {t.goToStudio}
            </button>
          )}
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {visibleDesigns.map((design) => (
            <article
              key={design.id}
              className="group flex flex-col rounded-lg border border-zinc-200 bg-white overflow-hidden"
            >
              <div className="relative aspect-[4/5] bg-white p-4 border-b border-zinc-100 flex items-center justify-center overflow-hidden">
                <img
                  src={design.src}
                  alt={design.title}
                  referrerPolicy="no-referrer"
                  className="max-h-full max-w-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
                />
              </div>

              <div className="p-4 flex flex-col flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-zinc-900 truncate">{design.title}</h3>
                    <p className="mt-0.5 text-xs text-zinc-500 font-mono tabular-nums truncate">
                      {design.style} · {design.defaultWidthCm} cm
                      {design.yearTag === '2026' || design.yearTag === '2027'
                        ? ` · ${design.yearTag}`
                        : design.source === 'ai'
                          ? ' · AI'
                          : design.source === 'upload'
                            ? ' · Upload'
                            : design.source === 'svg'
                              ? ' · Vector'
                              : ''}
                    </p>
                  </div>
                  {(design.source === 'upload' || design.source === 'ai' || savedDesigns.some((s) => s.id === design.id)) && (
                    <button
                      type="button"
                      onClick={() => onDeleteSaved(design.id)}
                      aria-label={`${t.deleteLabel} ${design.title}`}
                      className="p-1 text-zinc-400 hover:text-red-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-zinc-100 flex items-center gap-2 mt-auto">
                  <button
                    type="button"
                    onClick={() => onSelectEdit(design)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.editInStudio}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectPrint(design)}
                    title={t.quickPrint}
                    aria-label={`${t.quickPrint} ${design.title}`}
                    className="inline-flex items-center justify-center rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
