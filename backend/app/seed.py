"""First-run setup and demo content.

    python -m app.seed            # add demo content if the site is empty
    python -m app.seed --reset    # wipe content and load the demo again (admin login is kept)

Only the school's name, year of establishment, motto, board codes and streams are real.
Teachers, students, notices, phone numbers and photos are samples to be replaced.

Every piece of content is stored in Hindi (`title`) and English (`title_en`).
"""
import logging
import random
import secrets
import sys
from datetime import date, timedelta

from . import config, demo_art
from .db import get_db, init_indexes, now_iso
from .results_service import compute, recompute_ranks
from .security import hash_password

log = logging.getLogger("school")

CONTENT_COLLECTIONS = ["slides", "notices", "teachers", "facilities", "toppers", "albums", "forms", "submissions", "exams", "results"]

DEFAULT_SETTINGS = {
    "name_hi": "पीएम श्री राजकीयकृत महावीर उच्च माध्यमिक विद्यालय",
    "name_en": "PM SHRI Rajkiyakrit Mahavir Senior Secondary School",
    "place_hi": "मटिहानी, औराई, मुजफ्फरपुर (बिहार)",
    "place_en": "Matihani, Aurai, Muzaffarpur (Bihar)",
    "motto": "सा विद्या या विमुक्तये",
    "motto_en": "Sa Vidya Ya Vimuktaye",
    "motto_meaning_hi": "विद्या वही है जो मुक्त करे",
    "motto_meaning_en": "Knowledge is that which liberates",
    "established": "1953",
    "address_hi": "ग्राम + पोस्ट – मटिहानी, थाना – औराई, ज़िला – मुजफ्फरपुर, बिहार",
    "address_en": "Village + Post – Matihani, P.S. – Aurai, District – Muzaffarpur, Bihar",
    "pin": "843116",
    "phones": [
        {"label": "प्रधानाध्यापक", "label_en": "Headmaster", "number": "00000 00000"},
        {"label": "कार्यालय / हेल्पलाइन", "label_en": "Office / Helpline", "number": "00000 00000"},
    ],
    "email": "vidyalaya@example.com",
    "office_hours_hi": "सोमवार से शनिवार, सुबह 9:30 से शाम 4:00",
    "office_hours_en": "Monday to Saturday, 9:30 am to 4:00 pm",
    "about_hi": (
        "पीएम श्री राजकीयकृत महावीर उच्च माध्यमिक विद्यालय, मटिहानी की स्थापना वर्ष 1953 में हुई। "
        "सात दशकों से अधिक समय से यह विद्यालय औराई प्रखंड के गाँवों के बच्चों को माध्यमिक और उच्च माध्यमिक शिक्षा दे रहा है।\n\n"
        "विद्यालय बिहार विद्यालय परीक्षा समिति (BSEB) से संबद्ध सह-शिक्षा सरकारी विद्यालय है। "
        "उच्च माध्यमिक स्तर पर कला, विज्ञान और वाणिज्य — तीनों संकायों में पढ़ाई होती है।\n\n"
        "विद्यालय भारत सरकार की पीएम श्री (PM Schools for Rising India) योजना के अंतर्गत चयनित है, "
        "जिसका उद्देश्य राष्ट्रीय शिक्षा नीति 2020 के अनुरूप आदर्श विद्यालय विकसित करना है।"
    ),
    "about_en": (
        "PM SHRI Rajkiyakrit Mahavir Senior Secondary School, Matihani was established in 1953. "
        "For more than seven decades it has given secondary and senior secondary education to children from the villages of Aurai block.\n\n"
        "It is a co-educational government school affiliated to the Bihar School Examination Board (BSEB), "
        "with Arts, Science and Commerce streams at the senior secondary level.\n\n"
        "The school is selected under the Government of India's PM SHRI (PM Schools for Rising India) scheme, "
        "which develops model schools in line with the National Education Policy 2020."
    ),
    "principal_name": "प्रधानाध्यापक का नाम",
    "principal_name_en": "Headmaster's name",
    "principal_title": "प्रधानाध्यापक",
    "principal_title_en": "Headmaster",
    "principal_message_hi": (
        "हमारा प्रयास है कि गाँव का हर बच्चा अच्छी शिक्षा, अनुशासन और आत्मविश्वास के साथ आगे बढ़े। "
        "इस वेबसाइट पर विद्यालय की सूचनाएँ, परीक्षा परिणाम और फ़ॉर्म अब घर बैठे मोबाइल पर उपलब्ध हैं। "
        "(यह नमूना संदेश है — प्रधानाध्यापक का वास्तविक संदेश यहाँ आएगा।)"
    ),
    "principal_message_en": (
        "We work so that every child of the village grows with good education, discipline and confidence. "
        "Notices, exam results and forms are now available on this website from a phone at home. "
        "(Sample message — the Headmaster's own message will appear here.)"
    ),
    "principal_photo": "/uploads/demo/person-1.svg",
    "facts": [
        {"label_hi": "स्थापना", "label_en": "Established", "value": "1953", "value_en": "1953"},
        {"label_hi": "बोर्ड", "label_en": "Board", "value": "बिहार विद्यालय परीक्षा समिति (BSEB)", "value_en": "Bihar School Examination Board (BSEB)"},
        {"label_hi": "विद्यालय", "label_en": "School type", "value": "सरकारी, सह-शिक्षा", "value_en": "Government, co-educational"},
        {"label_hi": "संकाय", "label_en": "Streams", "value": "कला, विज्ञान, वाणिज्य", "value_en": "Arts, Science, Commerce"},
        {"label_hi": "मैट्रिक कोड", "label_en": "Matric code", "value": "51010", "value_en": "51010"},
        {"label_hi": "इंटर कोड", "label_en": "Inter code", "value": "31127", "value_en": "31127"},
    ],
    "demo_mode": True,
    "demo_hint": "डेमो के लिए — रोल नंबर: 1001, जन्म तिथि: 15-08-2011",
    "demo_hint_en": "For the demo — Roll number: 1001, Date of birth: 15-08-2011",
    "credit_name": "Pytech Digital Pvt. Ltd.",
    "credit_url": "https://www.pytechdigital.com",
}


def ensure_admin(db) -> None:
    if db.admins.count_documents({}) > 0:
        return
    password = config.ADMIN_PASSWORD
    if not password:
        password = secrets.token_urlsafe(9)
        log.warning("ADMIN_PASSWORD is not set. Created admin '%s' with password: %s", config.ADMIN_USERNAME, password)
    db.admins.insert_one({
        "username": config.ADMIN_USERNAME.lower(),
        "password_hash": hash_password(password),
        "created_at": now_iso(),
    })


def ensure_settings(db) -> None:
    if not db.settings.find_one({"_id": "site"}):
        db.settings.insert_one({"_id": "site", **DEFAULT_SETTINGS})


def _d(days_ago: int) -> str:
    return (date.today() - timedelta(days=days_ago)).isoformat()


def _img(name: str) -> str:
    return f"/uploads/demo/{name}.svg"


def _portrait_for(order: int, bun: bool) -> int:
    """Pick one of the 14 demo silhouettes (those with index % 3 == 1 have a hair bun)."""
    with_bun = [2, 5, 8, 11, 14]
    without = [1, 3, 4, 6, 7, 9, 10, 12, 13]
    return with_bun[order % len(with_bun)] if bun else without[order % len(without)]


def seed_demo(db, reset: bool = False) -> bool:
    """Returns True when demo content was written."""
    if reset:
        for name in CONTENT_COLLECTIONS:
            db[name].delete_many({})
        db.settings.delete_many({"_id": "site"})
    elif any(db[name].count_documents({}) for name in CONTENT_COLLECTIONS):
        return False

    ensure_settings(db)
    demo_art.write_all(config.UPLOAD_DIR / "demo")
    stamp = now_iso()

    slides = [
        ("building", "विद्यालय भवन — शिक्षा की 70 से अधिक वर्षों की परंपरा", "The school building — over 70 years of teaching"),
        ("assembly", "प्रार्थना सभा — हर दिन की शुरुआत अनुशासन के साथ", "Morning assembly — every day begins with discipline"),
        ("lab", "विज्ञान प्रयोगशाला — करके सीखने का अवसर", "Science laboratory — learning by doing"),
        ("sports", "वार्षिक खेलकूद प्रतियोगिता", "Annual sports meet"),
    ]
    db.slides.insert_many([
        {"image": _img(name), "caption": hi, "caption_en": en, "active": True, "order": i}
        for i, (name, hi, en) in enumerate(slides, start=1)
    ])

    # (days ago, category, pinned, Hindi title, English title, Hindi body, English body)
    notices = [
        (1, "परीक्षा", True,
         "अर्धवार्षिक परीक्षा 2026-27 का परिणाम जारी", "Half-yearly examination 2026-27 result published",
         "कक्षा 10 की अर्धवार्षिक परीक्षा का परिणाम वेबसाइट के “परीक्षा परिणाम” पृष्ठ पर उपलब्ध है। छात्र अपना रोल नंबर और जन्म तिथि डालकर अंक-पत्र देख सकते हैं।",
         "The Class 10 half-yearly examination result is available on the “Exam results” page of this website. Students can see their marksheet by entering their roll number and date of birth."),
        (3, "कार्यक्रम", False,
         "विज्ञान प्रदर्शनी हेतु ऑनलाइन पंजीकरण शुरू", "Online registration open for the science exhibition",
         "विद्यालय स्तरीय विज्ञान प्रदर्शनी में भाग लेने के इच्छुक छात्र-छात्राएँ वेबसाइट के “ऑनलाइन फ़ॉर्म” पृष्ठ पर पंजीकरण करें।",
         "Students who wish to take part in the school science exhibition should register on the “Online forms” page of this website."),
        (6, "बैठक", False,
         "अभिभावक–शिक्षक बैठक शनिवार को", "Parent–teacher meeting on Saturday",
         "सभी अभिभावकों से अनुरोध है कि शनिवार सुबह 11 बजे विद्यालय में उपस्थित होकर अपने बच्चों की प्रगति पर चर्चा करें।",
         "All parents are requested to come to the school on Saturday at 11 am to discuss their children's progress."),
        (10, "छात्रवृत्ति", False,
         "छात्रवृत्ति के लिए बैंक खाता एवं आधार विवरण जमा करें", "Submit bank account and Aadhaar details for scholarship",
         "जिन छात्रों ने अब तक बैंक खाता और आधार की छायाप्रति कार्यालय में जमा नहीं की है, वे इस सप्ताह के भीतर जमा कर दें।",
         "Students who have not yet given photocopies of their bank account and Aadhaar to the office should do so within this week."),
        (15, "नामांकन", False,
         "कक्षा 9 एवं 11 में नामांकन संबंधी जानकारी", "Information about admission to Classes 9 and 11",
         "नामांकन से जुड़ी पूछताछ के लिए “ऑनलाइन फ़ॉर्म” पृष्ठ पर नामांकन पूछताछ फ़ॉर्म भरें या कार्यालय समय में संपर्क करें।",
         "For admission enquiries, fill the admission enquiry form on the “Online forms” page or contact the office during office hours."),
        (21, "सामान्य", False,
         "शीतकालीन समय-सारणी लागू", "Winter timetable in effect",
         "अगले आदेश तक विद्यालय का संचालन शीतकालीन समय-सारणी के अनुसार होगा।",
         "Until further notice the school will run on the winter timetable."),
    ]
    db.notices.insert_many([
        {"title": hi, "title_en": en, "body": body, "body_en": body_en, "category": category, "date": _d(days),
         "pinned": pinned, "published": True, "attachment": "", "created_at": stamp}
        for days, category, pinned, hi, en, body, body_en in notices
    ])

    facilities = [
        ("classroom", "स्मार्ट क्लास", "Smart classroom",
         "प्रोजेक्टर और डिजिटल सामग्री के साथ पढ़ाई, ताकि कठिन विषय चित्र और वीडियो से समझ आएँ।",
         "Lessons with a projector and digital material, so that hard topics become clear through pictures and video."),
        ("lab", "विज्ञान प्रयोगशाला", "Science laboratory",
         "भौतिकी, रसायन और जीव विज्ञान के प्रयोग छात्र खुद करके सीखते हैं।",
         "Students learn Physics, Chemistry and Biology by doing the experiments themselves."),
        ("library", "पुस्तकालय", "Library",
         "पाठ्य-पुस्तकों के साथ प्रतियोगी परीक्षाओं, साहित्य और सामान्य ज्ञान की किताबें।",
         "Textbooks along with books for competitive exams, literature and general knowledge."),
        ("computer", "कंप्यूटर (ICT) लैब", "Computer (ICT) lab",
         "कंप्यूटर की बुनियादी शिक्षा और इंटरनेट से सीखने की सुविधा।",
         "Basic computer education and learning with the internet."),
        ("sports", "खेल मैदान", "Playground",
         "कबड्डी, फ़ुटबॉल, दौड़ और वार्षिक खेलकूद प्रतियोगिता के लिए मैदान।",
         "A ground for kabaddi, football, races and the annual sports meet."),
        ("event", "सभा मंच एवं सांस्कृतिक कार्यक्रम", "Stage and cultural programmes",
         "राष्ट्रीय पर्व, वार्षिकोत्सव और सांस्कृतिक कार्यक्रमों के लिए मंच।",
         "A stage for national festivals, the annual day and cultural programmes."),
    ]
    db.facilities.insert_many([
        {"title": hi, "title_en": en, "description": text, "description_en": text_en, "image": _img(name), "order": i}
        for i, (name, hi, en, text, text_en) in enumerate(facilities, start=1)
    ])

    # (Hindi name, English name, designation, designation_en, qualification, qualification_en, subject, subject_en, since, bun)
    teachers = [
        ("श्री रामनरेश प्रसाद", "Shri Ramnaresh Prasad", "प्रधानाध्यापक", "Headmaster", "एम.ए., बी.एड.", "M.A., B.Ed.", "हिंदी", "Hindi", 2012, False),
        ("श्रीमती सुनीता कुमारी", "Smt. Sunita Kumari", "वरीय शिक्षिका", "Senior teacher", "एम.एससी., बी.एड.", "M.Sc., B.Ed.", "गणित", "Mathematics", 2014, True),
        ("श्री अजय कुमार सिंह", "Shri Ajay Kumar Singh", "शिक्षक", "Teacher", "एम.एससी., बी.एड.", "M.Sc., B.Ed.", "भौतिकी", "Physics", 2016, False),
        ("श्रीमती रेखा देवी", "Smt. Rekha Devi", "शिक्षिका", "Teacher", "एम.ए., बी.एड.", "M.A., B.Ed.", "सामाजिक विज्ञान", "Social Science", 2018, True),
        ("श्री मनोज कुमार ठाकुर", "Shri Manoj Kumar Thakur", "शिक्षक", "Teacher", "एम.एससी., बी.एड.", "M.Sc., B.Ed.", "रसायन शास्त्र", "Chemistry", 2019, False),
        ("श्री विकास कुमार", "Shri Vikas Kumar", "शिक्षक", "Teacher", "एम.ए., बी.एड.", "M.A., B.Ed.", "अंग्रेज़ी", "English", 2020, False),
        ("श्रीमती प्रियंका कुमारी", "Smt. Priyanka Kumari", "शिक्षिका", "Teacher", "एम.कॉम., बी.एड.", "M.Com., B.Ed.", "वाणिज्य", "Commerce", 2021, True),
        ("श्री संजय कुमार झा", "Shri Sanjay Kumar Jha", "शिक्षक", "Teacher", "आचार्य, बी.एड.", "Acharya, B.Ed.", "संस्कृत", "Sanskrit", 2022, False),
    ]
    db.teachers.insert_many([
        {"name": name, "name_en": name_en, "designation": role, "designation_en": role_en, "qualification": degree,
         "qualification_en": degree_en, "subjects": subject, "subjects_en": subject_en, "since_year": since, "order": order,
         "photo": _img(f"person-{_portrait_for(order, bun)}"), "active": True, "created_at": stamp}
        for order, (name, name_en, role, role_en, degree, degree_en, subject, subject_en, since, bun) in enumerate(teachers, start=1)
    ])

    toppers = [
        ("अंजलि कुमारी", "Anjali Kumari", "2025", 1, "91.2%", 2),
        ("रोहित कुमार", "Rohit Kumar", "2025", 2, "89.6%", 3),
        ("नेहा कुमारी", "Neha Kumari", "2025", 3, "88.0%", 5),
        ("आदित्य राज", "Aditya Raj", "2024", 1, "90.4%", 4),
        ("खुशबू कुमारी", "Khushboo Kumari", "2024", 2, "88.8%", 8),
        ("सौरभ कुमार", "Saurabh Kumar", "2024", 3, "87.2%", 6),
    ]
    db.toppers.insert_many([
        {"name": name, "name_en": name_en, "year": year, "class_name": "10", "exam": f"मैट्रिक परीक्षा {year}",
         "exam_en": f"Matric examination {year}", "rank": rank, "score": score, "photo": _img(f"person-{portrait}"), "created_at": stamp}
        for name, name_en, year, rank, score, portrait in toppers
    ])

    def photo(name: str, hi: str, en: str) -> dict:
        return {"url": _img(name), "caption": hi, "caption_en": en}

    db.albums.insert_many([
        {"title": "स्वतंत्रता दिवस समारोह", "title_en": "Independence Day celebration", "date": _d(104),
         "description": "झंडोत्तोलन, देशभक्ति गीत और सांस्कृतिक कार्यक्रम।", "description_en": "Flag hoisting, patriotic songs and a cultural programme.",
         "cover": _img("event"), "created_at": stamp,
         "photos": [photo("event", "मंच पर सांस्कृतिक कार्यक्रम", "Cultural programme on stage"),
                    photo("assembly", "झंडोत्तोलन के समय छात्र", "Students at the flag hoisting"),
                    photo("building", "सजा हुआ विद्यालय भवन", "The decorated school building")]},
        {"title": "वार्षिक खेलकूद प्रतियोगिता", "title_en": "Annual sports meet", "date": _d(40),
         "description": "दौड़, कबड्डी और फ़ुटबॉल के मुकाबले।", "description_en": "Races, kabaddi and football matches.",
         "cover": _img("sports"), "created_at": stamp,
         "photos": [photo("sports", "फ़ुटबॉल मुकाबला", "Football match"),
                    photo("assembly", "उद्घाटन समारोह", "Opening ceremony"),
                    photo("event", "पुरस्कार वितरण", "Prize distribution"),
                    photo("building", "खेल मैदान से विद्यालय", "The school seen from the playground")]},
        {"title": "विज्ञान प्रदर्शनी", "title_en": "Science exhibition", "date": _d(12),
         "description": "छात्रों के बनाए मॉडल और प्रयोग।", "description_en": "Models and experiments made by students.",
         "cover": _img("lab"), "created_at": stamp,
         "photos": [photo("lab", "रसायन के प्रयोग", "Chemistry experiments"),
                    photo("computer", "कंप्यूटर लैब में प्रस्तुति", "Presentation in the computer lab"),
                    photo("classroom", "मॉडल समझाते छात्र", "Students explaining a model"),
                    photo("library", "पुस्तक प्रदर्शनी", "Book display")]},
    ])

    def question(key, hi, en, kind, required, options=(), options_en=()):
        return {"key": key, "label": hi, "label_en": en, "type": kind, "required": required,
                "options": list(options), "options_en": list(options_en)}

    science_form = db.forms.insert_one({
        "title": "विज्ञान प्रदर्शनी – पंजीकरण", "title_en": "Science exhibition – registration",
        "description": "विद्यालय स्तरीय विज्ञान प्रदर्शनी में भाग लेने के लिए यह फ़ॉर्म भरें। एक छात्र एक ही प्रोजेक्ट का पंजीकरण करे।",
        "description_en": "Fill this form to take part in the school science exhibition. One student may register one project only.",
        "last_date": (date.today() + timedelta(days=20)).isoformat(), "is_open": True, "created_at": stamp,
        "fields": [
            question("f1", "छात्र/छात्रा का नाम", "Student's name", "text", True),
            question("f2", "कक्षा", "Class", "select", True, ["9", "10", "11", "12"], ["9", "10", "11", "12"]),
            question("f3", "रोल नंबर", "Roll number", "number", True),
            question("f4", "मोबाइल नंबर", "Mobile number", "phone", True),
            question("f5", "प्रोजेक्ट का विषय", "Topic of the project", "textarea", True),
            question("f6", "प्रोजेक्ट का प्रकार", "Type of project", "radio", False, ["मॉडल", "चार्ट", "प्रयोग"], ["Model", "Chart", "Experiment"]),
        ],
    }).inserted_id
    db.forms.insert_one({
        "title": "नामांकन पूछताछ (कक्षा 9 / 11)", "title_en": "Admission enquiry (Class 9 / 11)",
        "description": "नामांकन के बारे में जानकारी चाहिए तो यह फ़ॉर्म भरें। कार्यालय आपसे संपर्क करेगा।",
        "description_en": "Fill this form if you want information about admission. The office will contact you.",
        "last_date": "", "is_open": True, "created_at": stamp,
        "fields": [
            question("f1", "छात्र/छात्रा का नाम", "Student's name", "text", True),
            question("f2", "पिता का नाम", "Father's name", "text", True),
            question("f3", "जन्म तिथि", "Date of birth", "date", True),
            question("f4", "किस कक्षा में नामांकन चाहिए", "Admission wanted in class", "select", True, ["9", "11"], ["9", "11"]),
            question("f5", "संकाय (केवल कक्षा 11 के लिए)", "Stream (Class 11 only)", "radio", False, ["कला", "विज्ञान", "वाणिज्य"], ["Arts", "Science", "Commerce"]),
            question("f6", "मोबाइल नंबर", "Mobile number", "phone", True),
            question("f7", "पता", "Address", "textarea", False),
        ],
    })
    db.submissions.insert_many([
        {"form_id": str(science_form), "ref": "F-1A2B3C", "created_at": stamp,
         "data": {"f1": "रोहित कुमार", "f2": "10", "f3": "1004", "f4": "9000000001", "f5": "सौर ऊर्जा से चलने वाला पानी का पंप", "f6": "मॉडल"}},
        {"form_id": str(science_form), "ref": "F-4D5E6F", "created_at": stamp,
         "data": {"f1": "अंजलि कुमारी", "f2": "9", "f3": "912", "f4": "9000000002", "f5": "वर्षा जल संचयन", "f6": "चार्ट"}},
        {"form_id": str(science_form), "ref": "F-7A8B9C", "created_at": stamp,
         "data": {"f1": "सौरभ कुमार", "f2": "11", "f3": "1107", "f4": "9000000003", "f5": "अम्ल और क्षार की पहचान", "f6": "प्रयोग"}},
    ])

    _seed_exams(db, stamp)
    return True


def _seed_exams(db, stamp: str) -> None:
    subjects = ["हिंदी", "अंग्रेज़ी", "गणित", "विज्ञान", "सामाजिक विज्ञान", "संस्कृत"]
    students = [
        ("1001", "A-2301", "अंजलि कुमारी", "Anjali Kumari", "श्री रामबाबू राय", "Shri Rambabu Rai", "2011-08-15"),
        ("1002", "A-2302", "रोहित कुमार", "Rohit Kumar", "श्री सुरेश महतो", "Shri Suresh Mahto", "2011-03-02"),
        ("1003", "A-2303", "नेहा कुमारी", "Neha Kumari", "श्री दिनेश साह", "Shri Dinesh Sah", "2011-11-21"),
        ("1004", "A-2304", "आदित्य राज", "Aditya Raj", "श्री मुकेश सिंह", "Shri Mukesh Singh", "2011-01-09"),
        ("1005", "A-2305", "खुशबू कुमारी", "Khushboo Kumari", "श्री अशोक पासवान", "Shri Ashok Paswan", "2011-06-30"),
        ("1006", "A-2306", "सौरभ कुमार", "Saurabh Kumar", "श्री विनोद ठाकुर", "Shri Vinod Thakur", "2010-12-12"),
        ("1007", "A-2307", "प्रीति कुमारी", "Priti Kumari", "श्री राजेश प्रसाद", "Shri Rajesh Prasad", "2011-04-18"),
        ("1008", "A-2308", "अमन कुमार", "Aman Kumar", "श्री संतोष कुमार", "Shri Santosh Kumar", "2011-09-05"),
        ("1009", "A-2309", "रिया कुमारी", "Riya Kumari", "श्री मनोज झा", "Shri Manoj Jha", "2011-02-27"),
        ("1010", "A-2310", "गोलू कुमार", "Golu Kumar", "श्री लालबाबू राम", "Shri Lalbabu Ram", "2010-10-14"),
        ("1011", "A-2311", "सोनम कुमारी", "Sonam Kumari", "श्री अरुण मिश्रा", "Shri Arun Mishra", "2011-07-07"),
        ("1012", "A-2312", "विवेक कुमार", "Vivek Kumar", "श्री उमेश सहनी", "Shri Umesh Sahni", "2011-05-23"),
    ]
    rng = random.Random(1953)
    exam_id = str(db.exams.insert_one({
        "name": "अर्धवार्षिक परीक्षा", "name_en": "Half-yearly examination", "class_name": "10", "session": "2026-27",
        "published": True, "show_rank": True, "pass_percent": 33, "created_at": stamp,
    }).inserted_id)
    rows = []
    for index, (roll, adm, name, name_en, father, father_en, dob) in enumerate(students):
        base = 86 - index * 4
        marks = []
        for subject in subjects:
            obtained = max(18, min(98, base + rng.randint(-9, 9)))
            marks.append({"subject": subject, "max": 100, "obtained": obtained, "absent": False})
        if index == 9:
            marks[2] = {"subject": "गणित", "max": 100, "obtained": None, "absent": True}
        row = {"exam_id": exam_id, "roll_no": roll, "admission_no": adm, "name": name, "name_en": name_en,
               "father_name": father, "father_name_en": father_en, "dob": dob, "section": "A" if index % 2 == 0 else "B",
               "marks": marks, "created_at": stamp}
        row.update(compute(marks, 33))
        rows.append(row)
    db.results.insert_many(rows)
    recompute_ranks(db, exam_id)
    db.exams.insert_one({
        "name": "अर्धवार्षिक परीक्षा", "name_en": "Half-yearly examination", "class_name": "9", "session": "2026-27",
        "published": False, "show_rank": False, "pass_percent": 33, "created_at": stamp,
    })


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    db = get_db()
    init_indexes(db)
    ensure_admin(db)
    wrote = seed_demo(db, reset="--reset" in sys.argv)
    ensure_settings(db)
    print("Demo content loaded." if wrote else "Content already exists; nothing changed. Use --reset to reload the demo.")


if __name__ == "__main__":
    main()
