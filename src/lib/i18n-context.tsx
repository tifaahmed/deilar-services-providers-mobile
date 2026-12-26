import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { I18nManager, Platform, type TextStyle, type ViewStyle } from 'react-native'
import { dict, type Lang } from './i18n'
import { storage } from './storage'

const KEY = 'merchant_lang'
type Key = keyof typeof dict.ar

type Ctx = {
  lang: Lang; ar: boolean
  setLang: (l: Lang) => void
  t: (k: Key) => string
  /** Inline pair for texts that are not in the shared dictionary. */
  tr: (ar: string, en: string) => string
  locale: string
  /** Layout helpers: the app flips by itself, whatever the phone's own direction is. */
  row: ViewStyle['flexDirection']
  align: TextStyle['textAlign']
  chevron: 'chevron-forward' | 'chevron-back'
  back: 'arrow-back' | 'arrow-forward'
}
const C = createContext<Ctx | null>(null)

function build(lang: Lang, setLang: (l: Lang) => void): Ctx {
  const ar = lang === 'ar'
  // The platform already mirrors "row" when it is right-to-left (a phone set to Arabic, or the web page we set to rtl); compensate so the result depends only on the chosen language.
  const phoneRtl = Platform.OS === 'web' ? ar : I18nManager.isRTL
  const flip = ar !== phoneRtl
  return {
    lang, ar, setLang, locale: ar ? 'ar-EG' : 'en-US',
    t: (k) => dict[lang][k] ?? dict.ar[k] ?? String(k),
    tr: (a, e) => (ar ? a : e),
    row: flip ? 'row-reverse' : 'row',
    align: ar ? 'right' : 'left',
    chevron: ar ? 'chevron-back' : 'chevron-forward',
    back: ar ? 'arrow-forward' : 'arrow-back',
  }
}
// Used when a crash screen is drawn outside the provider: Arabic, so the error card can still be read.
const FALLBACK = build('ar', () => undefined)

export function I18nProvider({ children, initial }: { children: React.ReactNode; initial: Lang }) {
  const [lang, setLangState] = useState<Lang>(initial)
  const ar = lang === 'ar'
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') { document.documentElement.lang = lang; document.documentElement.dir = ar ? 'rtl' : 'ltr' }
  }, [lang, ar])
  const setLang = useCallback((l: Lang) => { setLangState(l); void storage.set(KEY, l) }, [])
  const value = useMemo<Ctx>(() => build(lang, setLang), [lang, setLang])
  return <C.Provider value={value}>{children}</C.Provider>
}
export function useI18n() {
  return useContext(C) ?? FALLBACK
}
export async function loadLang(): Promise<Lang> { return ((await storage.get(KEY)) as Lang) === 'en' ? 'en' : 'ar' }
