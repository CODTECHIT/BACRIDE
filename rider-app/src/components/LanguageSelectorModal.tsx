import React, { useMemo, useState } from 'react';
import { Check, MagnifyingGlass, Translate, X } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { changeAppLanguage } from '../i18n';
import { getLanguageOption, INDIAN_LANGUAGES } from '../i18n/languages';

export const LanguageChip: React.FC<{
  onClick: () => void;
  className?: string;
}> = ({ onClick, className = '' }) => {
  const { i18n } = useTranslation();
  const current = getLanguageOption(i18n.resolvedLanguage || i18n.language);

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/85 hover:bg-white border border-gray-200 text-xs font-bold text-gray-900 shadow-2xs cursor-pointer transition ${className}`}
      aria-label="Change language"
    >
      <Translate size={15} weight="duotone" className="text-amber-600 shrink-0" />
      <span className="truncate max-w-[90px]">{current.nativeName}</span>
    </button>
  );
};

export const LanguageSelectorModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState('');
  const [loadingCode, setLoadingCode] = useState<string | null>(null);

  const activeCode = getLanguageOption(i18n.resolvedLanguage || i18n.language).code;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return INDIAN_LANGUAGES;
    return INDIAN_LANGUAGES.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
    );
  }, [query]);

  if (!open) return null;

  const handleSelect = async (code: string) => {
    setLoadingCode(code);
    try {
      await changeAppLanguage(code);
      onClose();
    } finally {
      setLoadingCode(null);
    }
  };

  return (
    <div className="absolute inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-gray-100 flex flex-col max-h-[85dvh] overflow-hidden">
        <div className="bg-gradient-to-r from-[#ffae2e] to-[#ffbe4d] px-5 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Translate size={20} weight="duotone" className="text-[#111318]" />
            <div>
              <h2 className="text-sm font-black text-[#111318] leading-tight">{t('language.title')}</h2>
              <p className="text-[11px] font-medium text-[#111318]/75">{t('language.subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/70 hover:bg-white flex items-center justify-center text-gray-900 cursor-pointer"
            aria-label={t('common.close')}
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        <div className="p-3 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 focus-within:border-amber-400">
            <MagnifyingGlass size={16} className="text-gray-400 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('language.searchPlaceholder')}
              className="flex-1 bg-transparent text-xs font-semibold text-gray-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 grid grid-cols-2 gap-2 thin-scroll">
          {filtered.map((lang) => {
            const isActive = lang.code === activeCode;
            const isLoading = loadingCode === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                disabled={isLoading}
                onClick={() => void handleSelect(lang.code)}
                className={`p-3 rounded-2xl border text-start flex items-center justify-between gap-2 transition cursor-pointer ${
                  isActive
                    ? 'bg-[#FFF8DC] border-amber-400 shadow-2xs'
                    : 'bg-white border-gray-200 hover:bg-gray-50'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-gray-900 truncate">{lang.nativeName}</div>
                  <div className="text-[11px] font-medium text-gray-500 truncate">{lang.name}</div>
                </div>
                {isActive && (
                  <span className="w-5 h-5 rounded-full bg-[#ffae2e] text-[#111318] flex items-center justify-center shrink-0">
                    <Check size={12} weight="bold" />
                  </span>
                )}
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="col-span-2 py-8 text-center text-xs text-gray-400 font-medium">
              {t('language.noResults')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
