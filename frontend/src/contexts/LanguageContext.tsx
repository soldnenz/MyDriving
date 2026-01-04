import React, { createContext, useContext, useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import '../i18n' // Import i18n configuration

interface LanguageContextType {
  currentLanguage: string
  changeLanguage: (lang: string) => void
  t: (key: string) => string
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

export const useLanguage = () => {
  const context = useContext(LanguageContext)
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
}

interface LanguageProviderProps {
  children: React.ReactNode
}

export const LanguageProvider: React.FC<LanguageProviderProps> = ({ children }) => {
  const { i18n, t } = useTranslation()
  
  // Normalize language code (kz -> kz, kk -> kz, ru -> ru)
  const normalizeLanguage = (lang: string): string => {
    if (lang === 'kk' || lang === 'kz') return 'kz'
    return 'ru'
  }
  
  const [currentLanguage, setCurrentLanguage] = useState(() => {
    const saved = localStorage.getItem('language')
    const initial = saved || i18n.language
    const normalized = normalizeLanguage(initial)
    console.log('[LanguageContext] Initial state:', { saved, initial, normalized, i18nLanguage: i18n.language })
    return normalized
  })

  const changeLanguage = (lang: string) => {
    console.log('[LanguageContext] changeLanguage called with:', lang)
    console.log('[LanguageContext] Current state before change:', { currentLanguage, i18nLanguage: i18n.language })
    const normalizedLang = normalizeLanguage(lang)
    console.log('[LanguageContext] Normalized language:', normalizedLang)
    
    localStorage.setItem('language', normalizedLang)
    console.log('[LanguageContext] Saved to localStorage:', normalizedLang)
    
    console.log('[LanguageContext] Calling i18n.changeLanguage...')
    i18n.changeLanguage(normalizedLang).then(() => {
      console.log('[LanguageContext] i18n.changeLanguage resolved')
      console.log('[LanguageContext] i18n.language after change:', i18n.language)
      setCurrentLanguage(normalizedLang)
      console.log('[LanguageContext] State updated to:', normalizedLang)
      // Force re-render by updating state
      window.dispatchEvent(new Event('languagechange'))
      console.log('[LanguageContext] languagechange event dispatched')
    }).catch((err) => {
      console.error('[LanguageContext] Failed to change language:', err)
    })
  }

  useEffect(() => {
    console.log('[LanguageContext] Initialization useEffect running')
    const savedLanguage = localStorage.getItem('language')
    console.log('[LanguageContext] Initialization - savedLanguage:', savedLanguage, 'currentLanguage:', currentLanguage, 'i18n.language:', i18n.language)
    
    if (savedLanguage) {
      const normalized = normalizeLanguage(savedLanguage)
      console.log('[LanguageContext] Normalized saved language:', normalized)
      if (normalized !== currentLanguage) {
        console.log('[LanguageContext] Language mismatch, changing...')
        i18n.changeLanguage(normalized).then(() => {
          console.log('[LanguageContext] Language changed in init:', normalized)
          setCurrentLanguage(normalized)
        })
      } else {
        // Ensure i18n is in sync
        console.log('[LanguageContext] Languages match, syncing i18n...')
        i18n.changeLanguage(normalized)
      }
    } else {
      // Initialize with current i18n language
      const normalized = normalizeLanguage(i18n.language)
      console.log('[LanguageContext] No saved language, using i18n:', normalized)
      if (normalized !== currentLanguage) {
        setCurrentLanguage(normalized)
        i18n.changeLanguage(normalized)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Listen to i18n language changes
  useEffect(() => {
    console.log('[LanguageContext] Setting up languageChanged listener')
    const handleLanguageChanged = (lng: string) => {
      console.log('[LanguageContext] languageChanged event received:', lng)
      const normalized = normalizeLanguage(lng)
      console.log('[LanguageContext] Normalized from event:', normalized)
      console.log('[LanguageContext] Current state before update:', currentLanguage)
      setCurrentLanguage(normalized)
      console.log('[LanguageContext] State updated from event to:', normalized)
    }
    
    i18n.on('languageChanged', handleLanguageChanged)
    return () => {
      console.log('[LanguageContext] Cleaning up languageChanged listener')
      i18n.off('languageChanged', handleLanguageChanged)
    }
  }, [i18n, currentLanguage])

  const value = {
    currentLanguage,
    changeLanguage,
    t
  }

  console.log('[LanguageContext] Rendering provider with value:', { currentLanguage, i18nLanguage: i18n.language, testTranslation: t('app.title') })

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  )
}
