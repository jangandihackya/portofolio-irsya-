import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export type PortfolioLang = 'id' | 'en';

interface LanguageContextValue {
  lang: PortfolioLang;
  setLang: (next: PortfolioLang) => void;
  toggleLang: () => void;
  t: (idText: string, enText: string) => string;
}

const STORAGE_KEY = 'irsya_portfolio_lang';

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<PortfolioLang>(() => {
    if (typeof window === 'undefined') return 'id';
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === 'en' ? 'en' : 'id';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, lang);
      document.documentElement.lang = lang;

      const title =
        lang === 'en'
          ? 'Irsya Wahyudi Rangkuti — Web Developer'
          : 'Irsya Wahyudi Rangkuti — Web Developer';
      const description =
        lang === 'en'
          ? 'Modern web developer portfolio of Irsya Wahyudi Rangkuti featuring interactive case studies for ClipForge AI, Nusakala, and Aman QR.'
          : 'Portofolio web developer modern Irsya Wahyudi Rangkuti menampilkan studi kasus interaktif ClipForge AI, Nusakala, dan Aman QR.';

      document.title = title;

      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) metaDesc.setAttribute('content', description);

      const ogTitle = document.querySelector('meta[property="og:title"]');
      if (ogTitle) ogTitle.setAttribute('content', title);

      const ogDesc = document.querySelector('meta[property="og:description"]');
      if (ogDesc) ogDesc.setAttribute('content', description);
    }
  }, [lang]);

  const setLang = useCallback((next: PortfolioLang) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'id' ? 'en' : 'id'));
  }, []);

  const t = useCallback(
    (idText: string, enText: string) => (lang === 'en' ? enText : idText),
    [lang],
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: 'id',
      setLang: () => {},
      toggleLang: () => {},
      t: (idText: string) => idText,
    };
  }
  return ctx;
}
