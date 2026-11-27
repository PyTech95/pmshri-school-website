import { formatDate } from '../lib/api.js'

// Each entry describes one list page of the admin panel: its columns and its form.
// Labels are written in Hindi here; CrudPage passes them through h() (see words.js) to show
// them in English when English is chosen. Column render functions get (item, h, lang).
// Text is typed twice: once in Hindi and once in English ("…_en"). The English box is optional;
// when it is empty, a visitor reading the website in English sees the Hindi text.
const today = () => new Date().toISOString().slice(0, 10)
const thumb = (url) => (url ? <img className="a-thumb" src={url} alt="" /> : <span className="a-thumb a-thumb--blank" />)
const yesNo = (h, value, yes, no) => <span className={'a-pill' + (value ? ' a-pill--on' : '')}>{h(value ? yes : no)}</span>
// The text in the chosen language, falling back to Hindi when no English was typed.
const local = (item, key, lang) => (lang === 'en' && item[key + '_en']) || item[key]
// The text in the chosen language first, with the other language in grey below it.
const both = (item, key, lang) => {
  const hindi = item[key]
  const english = item[key + '_en']
  const [main, other] = lang === 'en' && english ? [english, hindi] : [hindi, english]
  return (
    <>
      {main}
      {other && <><br /><span className="a-muted">{other}</span></>}
    </>
  )
}

export const RESOURCES = {
  slides: {
    resource: 'slides',
    title: 'मुख्य पृष्ठ की स्लाइडर फोटो',
    intro: 'मुख्य पृष्ठ पर सबसे ऊपर बारी-बारी से दिखने वाली फोटो। 4–5 फोटो रखना अच्छा रहता है।',
    addLabel: 'नई फोटो जोड़ें',
    nameOf: (i, lang) => local(i, 'caption', lang) || 'फोटो',
    blank: () => ({ image: '', caption: '', caption_en: '', active: true, order: 1 }),
    columns: [
      { label: 'फोटो', render: (i) => thumb(i.image) },
      { label: 'फोटो पर लिखी पंक्ति', render: (i, h, lang) => both(i, 'caption', lang) },
      { label: 'क्रम', render: (i) => i.order },
      { label: 'वेबसाइट पर', render: (i, h) => yesNo(h, i.active, 'दिख रही है', 'छिपी है') },
    ],
    fields: [
      { key: 'image', label: 'फोटो', type: 'image', required: true },
      { key: 'caption', label: 'फोटो पर लिखी जाने वाली पंक्ति (हिंदी)', maxLength: 200 },
      { key: 'caption_en', label: 'वही पंक्ति English में', maxLength: 200, english: true },
      { key: 'order', label: 'क्रम (छोटी संख्या पहले दिखेगी)', type: 'number', min: 0 },
      { key: 'active', label: 'वेबसाइट पर दिखाएँ', type: 'checkbox' },
    ],
  },
  notices: {
    resource: 'notices',
    title: 'सूचनाएँ',
    intro: 'यहाँ जोड़ी गई सूचना तुरंत वेबसाइट के सूचना पट्ट पर दिखती है।',
    addLabel: 'नई सूचना जोड़ें',
    wide: true,
    nameOf: (i, lang) => local(i, 'title', lang),
    blank: () => ({ title: '', title_en: '', body: '', body_en: '', category: 'सामान्य', date: today(), attachment: '', pinned: false, published: true }),
    columns: [
      { label: 'तारीख', render: (i, h, lang) => formatDate(i.date, lang, { day: 'numeric', month: 'short', year: 'numeric' }), className: 'a-nowrap' },
      { label: 'शीर्षक', render: (i, h, lang) => <>{both(i, 'title', lang)} {i.pinned && <span className="a-pill a-pill--hot">{h('ज़रूरी')}</span>}</> },
      { label: 'श्रेणी', render: (i, h) => h(i.category) },
      { label: 'वेबसाइट पर', render: (i, h) => yesNo(h, i.published, 'दिख रही है', 'छिपी है') },
    ],
    fields: [
      { key: 'title', label: 'शीर्षक (हिंदी)', required: true, maxLength: 300 },
      { key: 'title_en', label: 'शीर्षक English में', maxLength: 300, english: true },
      { key: 'date', label: 'तारीख', type: 'date', required: true },
      { key: 'category', label: 'श्रेणी', type: 'select', options: ['सामान्य', 'परीक्षा', 'नामांकन', 'छात्रवृत्ति', 'कार्यक्रम', 'बैठक', 'अवकाश'] },
      { key: 'body', label: 'पूरी सूचना (हिंदी)', type: 'textarea', rows: 5 },
      { key: 'body_en', label: 'पूरी सूचना English में', type: 'textarea', rows: 5, english: true },
      { key: 'attachment', label: 'संलग्न फ़ाइल (आदेश की PDF आदि)', type: 'file' },
      { key: 'pinned', label: 'ज़रूरी सूचना — सबसे ऊपर रखें', type: 'checkbox' },
      { key: 'published', label: 'वेबसाइट पर दिखाएँ', type: 'checkbox' },
    ],
  },
  teachers: {
    resource: 'teachers',
    title: 'शिक्षक',
    intro: 'शिक्षक के जाने पर “हटाएँ” दबाएँ या “वेबसाइट पर दिखाएँ” हटा दें। नए शिक्षक को “नया शिक्षक जोड़ें” से जोड़ें।',
    addLabel: 'नया शिक्षक जोड़ें',
    wide: true,
    nameOf: (i, lang) => local(i, 'name', lang),
    blank: () => ({
      name: '', name_en: '', designation: 'शिक्षक', designation_en: 'Teacher', qualification: '', qualification_en: '',
      subjects: '', subjects_en: '', since_year: '', photo: '', order: 10, active: true,
    }),
    columns: [
      { label: 'फोटो', render: (i) => thumb(i.photo) },
      { label: 'नाम', render: (i, h, lang) => <strong>{both(i, 'name', lang)}</strong> },
      { label: 'पद', render: (i, h, lang) => local(i, 'designation', lang) },
      { label: 'विषय', render: (i, h, lang) => local(i, 'subjects', lang) },
      { label: 'योग्यता', render: (i, h, lang) => local(i, 'qualification', lang) },
      { label: 'कब से', render: (i) => i.since_year || '—' },
      { label: 'वेबसाइट पर', render: (i, h) => yesNo(h, i.active, 'दिख रहे हैं', 'छिपे हैं') },
    ],
    fields: [
      { key: 'name', label: 'नाम (हिंदी)', required: true, maxLength: 120 },
      { key: 'name_en', label: 'नाम English में', maxLength: 120, english: true },
      { key: 'designation', label: 'पद (हिंदी)', placeholder: 'जैसे: प्रधानाध्यापक, शिक्षक' },
      { key: 'designation_en', label: 'पद English में', placeholder: 'Headmaster, Teacher', english: true },
      { key: 'subjects', label: 'कौन-सा विषय पढ़ाते हैं (हिंदी)' },
      { key: 'subjects_en', label: 'विषय English में', english: true },
      { key: 'qualification', label: 'योग्यता (हिंदी)', placeholder: 'जैसे: एम.ए., बी.एड.' },
      { key: 'qualification_en', label: 'योग्यता English में', placeholder: 'M.A., B.Ed.', english: true },
      { key: 'since_year', label: 'इस विद्यालय में किस वर्ष से पढ़ा रहे हैं', type: 'number', min: 1950, max: 2100, optional: true, placeholder: 'जैसे: 2012' },
      { key: 'order', label: 'क्रम (छोटी संख्या पहले दिखेगी)', type: 'number', min: 0 },
      { key: 'photo', label: 'फोटो', type: 'image', full: true },
      { key: 'active', label: 'वेबसाइट पर दिखाएँ', type: 'checkbox' },
    ],
  },
  facilities: {
    resource: 'facilities',
    title: 'सुविधाएँ',
    intro: 'विद्यालय में उपलब्ध सुविधाएँ, फोटो के साथ।',
    addLabel: 'नई सुविधा जोड़ें',
    wide: true,
    nameOf: (i, lang) => local(i, 'title', lang),
    blank: () => ({ title: '', title_en: '', description: '', description_en: '', image: '', order: 10 }),
    columns: [
      { label: 'फोटो', render: (i) => thumb(i.image) },
      { label: 'सुविधा', render: (i, h, lang) => <strong>{both(i, 'title', lang)}</strong> },
      { label: 'विवरण', render: (i, h, lang) => local(i, 'description', lang) },
      { label: 'क्रम', render: (i) => i.order },
    ],
    fields: [
      { key: 'title', label: 'सुविधा का नाम (हिंदी)', required: true, maxLength: 120 },
      { key: 'title_en', label: 'नाम English में', maxLength: 120, english: true },
      { key: 'description', label: 'विवरण (हिंदी)', type: 'textarea' },
      { key: 'description_en', label: 'विवरण English में', type: 'textarea', english: true },
      { key: 'image', label: 'फोटो', type: 'image', full: true },
      { key: 'order', label: 'क्रम (छोटी संख्या पहले दिखेगी)', type: 'number', min: 0 },
    ],
  },
  toppers: {
    resource: 'toppers',
    title: 'मेधावी छात्र',
    intro: 'हर वर्ष प्रथम, द्वितीय, तृतीय आने वाले छात्र। मुख्य पृष्ठ पर सबसे नए वर्ष के छात्र दिखते हैं।',
    addLabel: 'नया छात्र जोड़ें',
    wide: true,
    nameOf: (i, lang) => local(i, 'name', lang),
    blank: () => ({ name: '', name_en: '', year: String(new Date().getFullYear()), class_name: '10', exam: '', exam_en: '', rank: 1, score: '', photo: '' }),
    columns: [
      { label: 'फोटो', render: (i) => thumb(i.photo) },
      { label: 'नाम', render: (i, h, lang) => <strong>{both(i, 'name', lang)}</strong> },
      { label: 'वर्ष', render: (i) => i.year },
      { label: 'परीक्षा', render: (i, h, lang) => local(i, 'exam', lang) },
      { label: 'स्थान', render: (i) => i.rank },
      { label: 'अंक', render: (i) => i.score },
    ],
    fields: [
      { key: 'name', label: 'छात्र/छात्रा का नाम (हिंदी)', required: true, maxLength: 120 },
      { key: 'name_en', label: 'नाम English में', maxLength: 120, english: true },
      { key: 'exam', label: 'परीक्षा (हिंदी)', placeholder: 'जैसे: मैट्रिक परीक्षा 2025' },
      { key: 'exam_en', label: 'परीक्षा English में', placeholder: 'Matric examination 2025', english: true },
      { key: 'year', label: 'वर्ष / सत्र', required: true, maxLength: 20, placeholder: 'जैसे: 2025' },
      { key: 'class_name', label: 'कक्षा', maxLength: 20 },
      { key: 'rank', label: 'स्थान (1, 2, 3…)', type: 'number', min: 1, max: 100 },
      { key: 'score', label: 'अंक या प्रतिशत', placeholder: 'जैसे: 91.2%' },
      { key: 'photo', label: 'फोटो', type: 'image', full: true },
    ],
  },
  albums: {
    resource: 'albums',
    title: 'फोटो गैलरी',
    intro: 'हर कार्यक्रम का एक एल्बम बनाएँ और उसमें फोटो डालें।',
    addLabel: 'नया एल्बम बनाएँ',
    wide: true,
    nameOf: (i, lang) => local(i, 'title', lang),
    blank: () => ({ title: '', title_en: '', date: today(), description: '', description_en: '', cover: '', photos: [] }),
    columns: [
      { label: 'मुख्य फोटो', render: (i) => thumb(i.cover || i.photos?.[0]?.url) },
      { label: 'एल्बम', render: (i, h, lang) => <strong>{both(i, 'title', lang)}</strong> },
      { label: 'तारीख', render: (i, h, lang) => formatDate(i.date, lang, { day: 'numeric', month: 'short', year: 'numeric' }), className: 'a-nowrap' },
      { label: 'फोटो', render: (i) => i.photos?.length || 0 },
    ],
    fields: [
      { key: 'title', label: 'कार्यक्रम / एल्बम का नाम (हिंदी)', required: true, maxLength: 200 },
      { key: 'title_en', label: 'नाम English में', maxLength: 200, english: true },
      { key: 'description', label: 'छोटा विवरण (हिंदी)', type: 'textarea', rows: 2 },
      { key: 'description_en', label: 'विवरण English में', type: 'textarea', rows: 2, english: true },
      { key: 'date', label: 'तारीख', type: 'date', required: true, full: true },
      { key: 'photos', label: 'फोटो', type: 'photos', full: true },
      { key: 'cover', label: 'मुख्य फोटो (खाली छोड़ने पर पहली फोटो दिखेगी)', type: 'image', full: true },
    ],
  },
}
