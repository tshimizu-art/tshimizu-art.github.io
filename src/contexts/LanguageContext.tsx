import React, { createContext, useContext, useState } from 'react';
import enResource from '../locales/en.json';
import jaResource from '../locales/ja.json';

export type Language = 'ja' | 'en';

type Resources = typeof enResource;

const resources: Record<Language, Resources> = {
  en: enResource,
  ja: jaResource,
};

const LANGUAGE_STORAGE_KEY = 'scoreboard_language_v1';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved === 'ja' || saved === 'en') {
        return saved;
      }
    } catch (e) {
      console.error('Failed to load language setting:', e);
    }
    return 'en';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch (e) {
      console.error('Failed to save language setting:', e);
    }
  };

  const t = (key: string, params?: Record<string, string | number>): string => {
    const keys = key.split('.');
    let obj: any = resources[language] || resources.en;

    for (const k of keys) {
      if (obj && typeof obj === 'object' && k in obj) {
        obj = obj[k];
      } else {
        // キーが見つからない場合はフォールバックとして英語を参照
        let fallbackObj: any = resources.en;
        for (const fk of keys) {
          if (fallbackObj && typeof fallbackObj === 'object' && fk in fallbackObj) {
            fallbackObj = fallbackObj[fk];
          } else {
            return key;
          }
        }
        obj = fallbackObj;
        break;
      }
    }

    if (typeof obj !== 'string') {
      return key;
    }

    let result = obj;
    if (params) {
      Object.entries(params).forEach(([pKey, pValue]) => {
        result = result.replace(new RegExp(`\\{${pKey}\\}`, 'g'), String(pValue));
      });
    }

    return result;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
