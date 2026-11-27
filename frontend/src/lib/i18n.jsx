import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { setApiLanguage } from './api.js'

// Fixed words of the public website in both languages.
// Content typed in the admin panel has a Hindi field and an English field (e.g. title / title_en);
// tx() below picks the one for the chosen language and falls back to the other when it is empty.
const WORDS = {
  hi: {
    skip: 'सीधे मुख्य सामग्री पर जाएँ',
    menu: 'मेनू',
    home: 'मुख्य पृष्ठ',
    about: 'विद्यालय',
    teachers: 'शिक्षक',
    facilities: 'सुविधाएँ',
    notices: 'सूचनाएँ',
    results: 'परीक्षा परिणाम',
    forms: 'ऑनलाइन फ़ॉर्म',
    toppers: 'मेधावी छात्र',
    gallery: 'फोटो गैलरी',
    contact: 'संपर्क',
    demoRibbon: 'डेमो संस्करण — यहाँ दिखाए गए नाम, फोटो, फ़ोन नंबर और अंक नमूना हैं।',
    established: 'स्थापना',
    noticeBoard: 'सूचना पट्ट',
    allNotices: 'सभी सूचनाएँ देखें',
    noNotices: 'अभी कोई सूचना नहीं है।',
    pinned: 'ज़रूरी',
    seeResult: 'परीक्षा परिणाम देखें',
    seeResultSub: 'रोल नंबर और जन्म तिथि से अंक-पत्र',
    fillForm: 'ऑनलाइन फ़ॉर्म भरें',
    fillFormSub: 'पंजीकरण और आवेदन घर बैठे',
    meetTeachers: 'शिक्षकों को जानिए',
    meetTeachersSub: 'विषय, योग्यता और अनुभव',
    seeGallery: 'फोटो गैलरी',
    seeGallerySub: 'कार्यक्रमों और गतिविधियों की झलक',
    aboutTitle: 'विद्यालय के बारे में',
    readMore: 'पूरा पढ़ें',
    atAGlance: 'विद्यालय एक नज़र में',
    ourFacilities: 'विद्यालय की सुविधाएँ',
    allFacilities: 'सभी सुविधाएँ',
    ourToppers: 'हमारे मेधावी छात्र',
    allToppers: 'पूरी सूची',
    rank: 'स्थान',
    fromGallery: 'गैलरी से',
    allAlbums: 'सभी एल्बम',
    photos: 'फोटो',
    principalMessage: 'प्रधानाध्यापक का संदेश',
    motto: 'ध्येय वाक्य',
    teachersTitle: 'हमारे शिक्षक',
    teachersLead: 'विद्यालय के शिक्षक, उनके विषय और अनुभव।',
    qualification: 'योग्यता',
    subject: 'विषय',
    since: 'से कार्यरत',
    years: 'वर्ष',
    facilitiesLead: 'पढ़ाई, प्रयोग और खेल के लिए विद्यालय में उपलब्ध व्यवस्थाएँ।',
    galleryLead: 'विद्यालय के कार्यक्रमों और गतिविधियों के फोटो।',
    backToGallery: 'सभी एल्बम',
    noticesLead: 'विद्यालय की ताज़ा सूचनाएँ और आदेश।',
    moreNotices: 'और सूचनाएँ दिखाएँ',
    attachment: 'संलग्न फ़ाइल खोलें',
    backToNotices: 'सभी सूचनाएँ',
    formsLead: 'जो फ़ॉर्म अभी खुले हैं, वे नीचे हैं। फ़ॉर्म चुनकर भरें।',
    noForms: 'अभी कोई फ़ॉर्म खुला नहीं है। नई सूचना के लिए सूचना पट्ट देखते रहें।',
    lastDate: 'अंतिम तिथि',
    noLastDate: 'कोई अंतिम तिथि नहीं',
    openForm: 'फ़ॉर्म भरें',
    backToForms: 'सभी फ़ॉर्म',
    required: 'ज़रूरी',
    choose: 'चुनें',
    sendForm: 'फ़ॉर्म जमा करें',
    sending: 'जमा हो रहा है…',
    formClosed: 'यह फ़ॉर्म अब बंद है। इसकी अंतिम तिथि निकल चुकी है या विद्यालय ने इसे बंद कर दिया है।',
    formDone: 'आपका फ़ॉर्म जमा हो गया।',
    formRef: 'रसीद संख्या',
    formRefNote: 'यह संख्या लिखकर रख लें। विद्यालय से पूछताछ में काम आएगी।',
    fillAnother: 'एक और फ़ॉर्म भरें',
    resultsLead: 'परीक्षा चुनें, रोल नंबर और जन्म तिथि डालें।',
    exam: 'परीक्षा',
    noExams: 'अभी कोई परिणाम जारी नहीं हुआ है।',
    rollNo: 'रोल नंबर',
    admissionNo: 'प्रवेश संख्या',
    searchBy: 'किससे खोजें',
    dob: 'जन्म तिथि',
    captchaLabel: 'चित्र में दिखे अक्षर लिखें',
    newCaptcha: 'नया चित्र',
    showResult: 'परिणाम देखें',
    searching: 'खोज रहे हैं…',
    marksheet: 'अंक-पत्र',
    studentName: 'छात्र/छात्रा का नाम',
    fatherName: 'पिता का नाम',
    classLabel: 'कक्षा',
    section: 'वर्ग',
    session: 'सत्र',
    subjectCol: 'विषय',
    maxMarks: 'पूर्णांक',
    obtained: 'प्राप्तांक',
    absent: 'अनुपस्थित',
    total: 'कुल योग',
    percentage: 'प्रतिशत',
    resultLabel: 'परिणाम',
    pass: 'उत्तीर्ण',
    fail: 'अनुत्तीर्ण',
    division: 'श्रेणी',
    rankInClass: 'कक्षा में स्थान',
    print: 'प्रिंट करें',
    searchAgain: 'दूसरा परिणाम देखें',
    marksheetNote: 'यह अंक-पत्र केवल जानकारी के लिए है। मूल अंक-पत्र विद्यालय से प्राप्त करें।',
    toppersLead: 'हर वर्ष सबसे अच्छे अंक लाने वाले छात्र-छात्राएँ।',
    noToppers: 'सूची जल्द जोड़ी जाएगी।',
    contactLead: 'विद्यालय का पता और संपर्क।',
    address: 'पता',
    pin: 'पिन',
    phone: 'फ़ोन',
    email: 'ईमेल',
    officeHours: 'कार्यालय समय',
    openMap: 'नक्शे में देखें',
    quickLinks: 'ज़रूरी लिंक',
    adminLogin: 'व्यवस्थापक लॉगिन',
    rights: 'सर्वाधिकार सुरक्षित',
    builtBy: 'वेबसाइट निर्माण',
    loading: 'लोड हो रहा है…',
    loadError: 'जानकारी लोड नहीं हो पाई।',
    retry: 'दोबारा कोशिश करें',
    notFound: 'यह पृष्ठ नहीं मिला',
    notFoundBody: 'हो सकता है पता गलत हो या पृष्ठ हटा दिया गया हो।',
    goHome: 'मुख्य पृष्ठ पर जाएँ',
    previous: 'पिछला',
    next: 'अगला',
    close: 'बंद करें',
    slide: 'चित्र',
    nothingYet: 'जानकारी जल्द जोड़ी जाएगी।',
  },
  en: {
    skip: 'Skip to main content',
    menu: 'Menu',
    home: 'Home',
    about: 'About',
    teachers: 'Teachers',
    facilities: 'Facilities',
    notices: 'Notices',
    results: 'Exam results',
    forms: 'Online forms',
    toppers: 'Toppers',
    gallery: 'Photo gallery',
    contact: 'Contact',
    demoRibbon: 'Demo version — names, photos, phone numbers and marks shown here are samples.',
    established: 'Established',
    noticeBoard: 'Notice board',
    allNotices: 'See all notices',
    noNotices: 'No notices yet.',
    pinned: 'Important',
    seeResult: 'Check exam result',
    seeResultSub: 'Marksheet by roll number and date of birth',
    fillForm: 'Fill an online form',
    fillFormSub: 'Register and apply from home',
    meetTeachers: 'Know the teachers',
    meetTeachersSub: 'Subject, qualification and experience',
    seeGallery: 'Photo gallery',
    seeGallerySub: 'Events and activities',
    aboutTitle: 'About the school',
    readMore: 'Read more',
    atAGlance: 'School at a glance',
    ourFacilities: 'School facilities',
    allFacilities: 'All facilities',
    ourToppers: 'Our toppers',
    allToppers: 'Full list',
    rank: 'Rank',
    fromGallery: 'From the gallery',
    allAlbums: 'All albums',
    photos: 'photos',
    principalMessage: "Headmaster's message",
    motto: 'Motto',
    teachersTitle: 'Our teachers',
    teachersLead: 'Teachers of the school, their subjects and experience.',
    qualification: 'Qualification',
    subject: 'Subject',
    since: 'Teaching here since',
    years: 'years',
    facilitiesLead: 'What the school offers for study, practicals and sport.',
    galleryLead: 'Photos of school events and activities.',
    backToGallery: 'All albums',
    noticesLead: 'Latest notices and orders from the school.',
    moreNotices: 'Show more notices',
    attachment: 'Open attached file',
    backToNotices: 'All notices',
    formsLead: 'Forms that are open now are listed below. Pick one and fill it.',
    noForms: 'No form is open right now. Watch the notice board for updates.',
    lastDate: 'Last date',
    noLastDate: 'No last date',
    openForm: 'Fill this form',
    backToForms: 'All forms',
    required: 'required',
    choose: 'Choose',
    sendForm: 'Submit form',
    sending: 'Submitting…',
    formClosed: 'This form is closed. Its last date has passed or the school has closed it.',
    formDone: 'Your form has been submitted.',
    formRef: 'Receipt number',
    formRefNote: 'Note this number. It helps when you ask the school about your form.',
    fillAnother: 'Fill another form',
    resultsLead: 'Choose the exam, then enter roll number and date of birth.',
    exam: 'Exam',
    noExams: 'No result has been published yet.',
    rollNo: 'Roll number',
    admissionNo: 'Admission number',
    searchBy: 'Search by',
    dob: 'Date of birth',
    captchaLabel: 'Type the letters shown in the picture',
    newCaptcha: 'New picture',
    showResult: 'Show result',
    searching: 'Searching…',
    marksheet: 'Marksheet',
    studentName: "Student's name",
    fatherName: "Father's name",
    classLabel: 'Class',
    section: 'Section',
    session: 'Session',
    subjectCol: 'Subject',
    maxMarks: 'Full marks',
    obtained: 'Marks obtained',
    absent: 'Absent',
    total: 'Total',
    percentage: 'Percentage',
    resultLabel: 'Result',
    pass: 'Pass',
    fail: 'Fail',
    division: 'Division',
    rankInClass: 'Rank in class',
    print: 'Print',
    searchAgain: 'Check another result',
    marksheetNote: 'This marksheet is for information only. Collect the original from the school.',
    toppersLead: 'Students with the best marks each year.',
    noToppers: 'The list will be added soon.',
    contactLead: 'School address and contact details.',
    address: 'Address',
    pin: 'PIN',
    phone: 'Phone',
    email: 'Email',
    officeHours: 'Office hours',
    openMap: 'Open in maps',
    quickLinks: 'Useful links',
    adminLogin: 'Admin login',
    rights: 'All rights reserved',
    builtBy: 'Website by',
    loading: 'Loading…',
    loadError: 'Could not load this information.',
    retry: 'Try again',
    notFound: 'Page not found',
    notFoundBody: 'The address may be wrong or the page was removed.',
    goHome: 'Go to home page',
    previous: 'Previous',
    next: 'Next',
    close: 'Close',
    slide: 'Photo',
    nothingYet: 'Details will be added soon.',
  },
}

const DIVISIONS_EN = { 'प्रथम श्रेणी': 'First division', 'द्वितीय श्रेणी': 'Second division', 'तृतीय श्रेणी': 'Third division' }

const CATEGORIES_EN = { सामान्य: 'General', परीक्षा: 'Exam', नामांकन: 'Admission', छात्रवृत्ति: 'Scholarship', कार्यक्रम: 'Event', बैठक: 'Meeting', अवकाश: 'Holiday' }

// Subject names as they usually appear in result sheets. A sheet typed in either language
// shows correctly in both; a subject that is not listed is shown exactly as typed.
const SUBJECTS = [
  ['हिंदी', 'Hindi'], ['अंग्रेज़ी', 'English'], ['अंग्रेजी', 'English'], ['गणित', 'Mathematics'], ['विज्ञान', 'Science'],
  ['सामाजिक विज्ञान', 'Social Science'], ['संस्कृत', 'Sanskrit'], ['उर्दू', 'Urdu'], ['मैथिली', 'Maithili'],
  ['भौतिकी', 'Physics'], ['भौतिक विज्ञान', 'Physics'], ['रसायन शास्त्र', 'Chemistry'], ['रसायन विज्ञान', 'Chemistry'],
  ['जीव विज्ञान', 'Biology'], ['इतिहास', 'History'], ['भूगोल', 'Geography'], ['राजनीति शास्त्र', 'Political Science'],
  ['राजनीति विज्ञान', 'Political Science'], ['अर्थशास्त्र', 'Economics'], ['लेखाशास्त्र', 'Accountancy'],
  ['व्यवसाय अध्ययन', 'Business Studies'], ['गृह विज्ञान', 'Home Science'], ['कंप्यूटर', 'Computer'], ['शारीरिक शिक्षा', 'Physical Education'],
]
const SUBJECT_TO_EN = Object.fromEntries(SUBJECTS)
const SUBJECT_TO_HI = { maths: 'गणित', math: 'गणित' }
for (const [hindi, english] of SUBJECTS) {
  if (!SUBJECT_TO_HI[english.toLowerCase()]) SUBJECT_TO_HI[english.toLowerCase()] = hindi
}

const LangContext = createContext(null)

export function LangProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem('school_lang') === 'en' ? 'en' : 'hi'
    } catch {
      return 'hi'
    }
  })

  setApiLanguage(lang) // before any page asks the server for something

  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem('school_lang', lang)
    } catch {
      /* ignore */
    }
  }, [lang])

  const t = useCallback((key) => WORDS[lang][key] ?? WORDS.hi[key] ?? key, [lang])
  // pick(site, 'name') -> site.name_hi or site.name_en, whichever matches the chosen language
  const pick = useCallback(
    (obj, base) => {
      if (!obj) return ''
      const other = lang === 'hi' ? 'en' : 'hi'
      return obj[`${base}_${lang}`] || obj[`${base}_${other}`] || ''
    },
    [lang],
  )
  // tx(notice, 'title') -> notice.title (Hindi) or notice.title_en (English)
  const tx = useCallback(
    (obj, base) => {
      if (!obj) return ''
      const hindi = obj[base] || ''
      const english = obj[`${base}_en`] || ''
      return lang === 'en' ? english || hindi : hindi || english
    },
    [lang],
  )
  const division = useCallback((value) => (lang === 'en' ? DIVISIONS_EN[value] || value : value), [lang])
  const category = useCallback((value) => (lang === 'en' ? CATEGORIES_EN[value] || value : value), [lang])
  const subject = useCallback(
    (value) => {
      const name = String(value || '').trim()
      return lang === 'en' ? SUBJECT_TO_EN[name] || name : SUBJECT_TO_HI[name.toLowerCase()] || name
    },
    [lang],
  )

  const value = useMemo(
    () => ({ lang, setLang, t, pick, tx, division, category, subject }),
    [lang, t, pick, tx, division, category, subject],
  )
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}

export const useLang = () => useContext(LangContext)
