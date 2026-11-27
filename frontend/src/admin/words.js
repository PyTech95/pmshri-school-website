import { useCallback } from 'react'
import { useLang } from '../lib/i18n.jsx'
import { ENGLISH } from './words-en.js'

// The admin panel is written in Hindi. h() shows the same text in English when English is chosen:
//
//   h('सेव करें')                        -> "Save"
//   h`कुल ${count} आवेदन आए हैं।`        -> "3 applications received in total."
//
// The English text for each Hindi sentence is in words-en.js. In a sentence with values, the values
// are written {} there, or {0} {1} when English needs them in a different order.
// A sentence that is not in the list is shown as it is.
const warned = new Set()

function english(key) {
  const found = ENGLISH[key]
  if (found !== undefined) return found
  if (import.meta.env.DEV && /[ऀ-ॿ]/.test(key) && !warned.has(key)) {
    warned.add(key)
    console.warn('No English text in words-en.js for:', key)
  }
  return key
}

export function useH() {
  const { lang } = useLang()
  return useCallback(
    (first, ...values) => {
      if (first === undefined || first === null) return ''
      if (typeof first === 'string') return lang === 'en' ? english(first) : first
      const key = first.join('{}') // used as a template tag
      const template = lang === 'en' ? english(key) : key
      let next = 0
      return template.replace(/\{(\d*)\}/g, (_, index) => String(values[index === '' ? next++ : Number(index)] ?? ''))
    },
    [lang],
  )
}
