import { Check } from 'lucide-react'
import { useLang } from '../lib/i18n.jsx'
import { useH } from './words.js'

// Each choice is written in its own language, so a person can find theirs whichever one is showing now.
const CHOICES = [
  { code: 'hi', letter: 'अ', name: 'हिंदी', note: 'पूरा सॉफ्टवेयर हिंदी में दिखेगा' },
  { code: 'en', letter: 'A', name: 'English', note: 'Show the whole software in English' },
]

/** The two-option language picker. `compact` is the small version used on the login screen. */
export function LanguageChooser({ compact = false }) {
  const { lang, setLang } = useLang()
  return (
    <div className={'a-lang' + (compact ? ' a-lang--compact' : '')} role="radiogroup" aria-label="भाषा / Language">
      {CHOICES.map((choice) => (
        <button
          key={choice.code}
          type="button"
          role="radio"
          aria-checked={lang === choice.code}
          className={lang === choice.code ? 'is-on' : ''}
          onClick={() => setLang(choice.code)}
          lang={choice.code}
        >
          <span className="a-lang__letter" aria-hidden="true">{choice.letter}</span>
          <span className="a-lang__text">
            <strong>{choice.name}</strong>
            {!compact && <small>{choice.note}</small>}
          </span>
          <span className="a-lang__mark" aria-hidden="true">{lang === choice.code && <Check size={16} strokeWidth={3} />}</span>
        </button>
      ))}
    </div>
  )
}

export default function LanguagePage() {
  const h = useH()
  return (
    <>
      <div className="a-head">
        <div>
          <h1>{h`भाषा`}</h1>
          <p>{h`सॉफ्टवेयर की भाषा चुनें। व्यवस्थापन और वेबसाइट, दोनों चुनी हुई भाषा में दिखेंगे।`}</p>
        </div>
      </div>
      <section className="a-card a-card--narrow">
        <LanguageChooser />
      </section>
      <p className="a-help">{h`यह पसंद इसी मोबाइल या कंप्यूटर में याद रहती है। वेबसाइट देखने वाला हर व्यक्ति ऊपर के “हिंदी / English” बटन से अपनी भाषा खुद चुनता है।`}</p>
    </>
  )
}
