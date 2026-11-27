"""Marks calculation and Excel/CSV result sheet import."""
import csv
import io
import re
from datetime import date, datetime

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill

MAX_ROWS = 5000

# Column headings the school may use (English or Hindi) -> our field name.
HEADER_ALIASES = {
    "roll_no": ["roll no", "roll", "rollno", "roll number", "roll no of student", "अनुक्रमांक", "रोल नंबर", "रोल नं", "रोल"],
    "admission_no": ["admission no", "adm no", "admission number", "admission", "प्रवेश संख्या", "नामांकन संख्या", "एडमिशन नंबर"],
    "name": ["name", "student name", "student", "name of student", "नाम", "छात्र का नाम", "छात्र/छात्रा का नाम"],
    "father_name": ["father name", "fathers name", "father", "पिता का नाम", "पिता"],
    # optional: names in English, shown when a visitor reads the website in English
    "name_en": ["name (english)", "name english", "name in english", "english name", "student name (english)", "नाम (english)", "नाम (अंग्रेज़ी)"],
    "father_name_en": ["father name (english)", "fathers name (english)", "father name english", "father name in english",
                       "पिता का नाम (english)", "पिता का नाम (अंग्रेज़ी)"],
    "dob": ["dob", "date of birth", "birth date", "जन्म तिथि", "जन्मतिथि"],
    "section": ["section", "sec", "वर्ग", "सेक्शन"],
}
_ALIAS_LOOKUP = {alias: field for field, aliases in HEADER_ALIASES.items() for alias in aliases}
_DATE_FORMATS = ["%d-%m-%Y", "%d/%m/%Y", "%Y-%m-%d", "%d.%m.%Y", "%d-%m-%y", "%d/%m/%y", "%d %b %Y", "%d-%b-%Y"]
_ABSENT = {"ab", "a", "abs", "absent", "अनुपस्थित"}


def _norm_header(value) -> str:
    text = str(value or "").strip().lower().replace("’", "").replace("'", "")
    text = re.sub(r"[.:]", "", text)
    return re.sub(r"\s+", " ", text)


def clean_id(value) -> str:
    """Roll / admission numbers: 101.0 -> '101', trimmed, upper case."""
    if value is None:
        return ""
    if isinstance(value, float) and value.is_integer():
        value = int(value)
    return str(value).strip().upper()


def parse_dob(value) -> str | None:
    if isinstance(value, datetime):
        return value.date().isoformat()
    if isinstance(value, date):
        return value.isoformat()
    text = str(value or "").strip()
    if not text:
        return None
    for fmt in _DATE_FORMATS:
        try:
            parsed = datetime.strptime(text, fmt).date()
        except ValueError:
            continue
        if 1980 <= parsed.year <= date.today().year:
            return parsed.isoformat()
    return None


def compute(marks: list[dict], pass_percent: float) -> dict:
    """Total, percentage, pass/fail and division for one student."""
    total = sum((m.get("obtained") or 0) for m in marks)
    max_total = sum(m["max"] for m in marks)
    percentage = round(total * 100 / max_total, 2) if max_total else 0.0
    passed_all = all(
        (not m.get("absent")) and (m.get("obtained") or 0) * 100 >= pass_percent * m["max"] for m in marks
    )
    if not passed_all:
        division = ""
    elif percentage >= 60:
        division = "प्रथम श्रेणी"
    elif percentage >= 45:
        division = "द्वितीय श्रेणी"
    else:
        division = "तृतीय श्रेणी"
    return {
        "total": _tidy(total),
        "max_total": _tidy(max_total),
        "percentage": percentage,
        "status": "PASS" if passed_all else "FAIL",
        "division": division,
    }


def _tidy(number: float):
    return int(number) if float(number).is_integer() else round(number, 2)


def recompute_ranks(db, exam_id: str) -> None:
    """Dense rank by total marks (same total = same rank). Only changed rows are written."""
    rows = list(db.results.find({"exam_id": exam_id}, {"total": 1, "rank": 1}).sort("total", -1))
    rank, last_total = 0, None
    for row in rows:
        if row.get("total") != last_total:
            rank += 1
            last_total = row.get("total")
        if row.get("rank") != rank:
            db.results.update_one({"_id": row["_id"]}, {"$set": {"rank": rank}})


# ------------------------------------------------------------------ import


# Messages of the Excel check: (Hindi, English).
_TEXT = {
    "file_type": ("केवल .xlsx या .csv फ़ाइल अपलोड करें।", "Upload only an .xlsx or .csv file."),
    "empty": ("फ़ाइल खाली है।", "The file is empty."),
    "too_many": ("एक बार में अधिकतम {n} छात्रों का परिणाम अपलोड करें।", "Upload the results of at most {n} students at a time."),
    "headings": ("इन कॉलम के शीर्षक नहीं मिले: {names}। नमूना फ़ाइल डाउनलोड करके वही शीर्षक रखें।",
                 "These column headings were not found: {names}. Download the sample file and keep the same headings."),
    "no_subjects": ("विषयों के कॉलम नहीं मिले। उदाहरण: Hindi (100), Maths (100)", "No subject columns were found. Example: Hindi (100), Maths (100)"),
    "roll_empty": ("रोल नंबर खाली है", "roll number is empty"),
    "roll_twice": ("रोल नंबर {roll} फ़ाइल में दो बार है", "roll number {roll} appears twice in the file"),
    "name_empty": ("नाम खाली है", "name is empty"),
    "dob": ("जन्म तिथि समझ नहीं आई (DD-MM-YYYY लिखें)", "date of birth not understood (write DD-MM-YYYY)"),
    "not_number": ("{subject} के अंक संख्या नहीं हैं ({text})", "marks for {subject} are not a number ({text})"),
    "out_of_range": ("{subject} के अंक {got} पूर्णांक {full} से बाहर हैं", "marks for {subject} ({got}) are outside the full marks {full}"),
}


def _msg(key: str, english: bool, **values) -> str:
    return _TEXT[key][1 if english else 0].format(**values)


def _read_rows(filename: str, content: bytes, english: bool) -> list[list]:
    name = (filename or "").lower()
    if name.endswith(".csv"):
        text = content.decode("utf-8-sig", errors="replace")
        return [row for row in csv.reader(io.StringIO(text))]
    if name.endswith(".xlsx"):
        workbook = load_workbook(io.BytesIO(content), read_only=True, data_only=True)
        sheet = workbook.worksheets[0]
        rows = []
        for row in sheet.iter_rows(values_only=True):
            rows.append(list(row))
            if len(rows) > MAX_ROWS + 5:
                break
        workbook.close()
        return rows
    raise ValueError(_msg("file_type", english))


def parse_sheet(filename: str, content: bytes, pass_percent: float, english: bool = False) -> dict:
    """Returns {'rows': [result dicts], 'errors': [{row, message}], 'subjects': [...]}.

    `english` only changes the language of the messages."""
    rows = _read_rows(filename, content, english)
    rows = [r for r in rows if any(str(c).strip() for c in r if c is not None)]
    if not rows:
        raise ValueError(_msg("empty", english))
    if len(rows) - 1 > MAX_ROWS:
        raise ValueError(_msg("too_many", english, n=MAX_ROWS))

    header = rows[0]
    columns: dict[int, str] = {}
    subjects: dict[int, dict] = {}
    for idx, cell in enumerate(header):
        raw = str(cell or "").strip()
        if not raw:
            continue
        field = _ALIAS_LOOKUP.get(_norm_header(raw))
        if field:
            columns[idx] = field
            continue
        match = re.match(r"^(.*?)\s*[\(\[]\s*(\d+(?:\.\d+)?)\s*[\)\]]\s*$", raw)
        if match:
            subjects[idx] = {"subject": match.group(1).strip(), "max": float(match.group(2))}
        else:
            subjects[idx] = {"subject": raw, "max": 100.0}

    found = set(columns.values())
    missing = [label for field, label in [("roll_no", "Roll No"), ("name", "Name"), ("dob", "DOB")] if field not in found]
    if missing:
        raise ValueError(_msg("headings", english, names=", ".join(missing)))
    if not subjects:
        raise ValueError(_msg("no_subjects", english))

    out, errors, seen = [], [], set()
    for row_no, row in enumerate(rows[1:], start=2):
        record = {"admission_no": "", "father_name": "", "section": "", "name_en": "", "father_name_en": ""}
        for idx, field in columns.items():
            value = row[idx] if idx < len(row) else None
            if field in ("roll_no", "admission_no"):
                record[field] = clean_id(value)
            elif field == "dob":
                record["dob"] = parse_dob(value)
            else:
                record[field] = str(value or "").strip()

        problems = []
        if not record.get("roll_no"):
            problems.append(_msg("roll_empty", english))
        elif record["roll_no"] in seen:
            problems.append(_msg("roll_twice", english, roll=record["roll_no"]))
        if not record.get("name"):
            problems.append(_msg("name_empty", english))
        if not record.get("dob"):
            problems.append(_msg("dob", english))

        marks = []
        for idx, subject in subjects.items():
            value = row[idx] if idx < len(row) else None
            text = str(value).strip() if value is not None else ""
            if text == "" or text.lower() in _ABSENT:
                marks.append({**subject, "obtained": None, "absent": True})
                continue
            try:
                obtained = float(text)
            except ValueError:
                problems.append(_msg("not_number", english, subject=subject["subject"], text=text))
                continue
            if obtained < 0 or obtained > subject["max"]:
                problems.append(_msg("out_of_range", english, subject=subject["subject"], got=_tidy(obtained), full=_tidy(subject["max"])))
                continue
            marks.append({**subject, "obtained": _tidy(obtained), "absent": False})

        if problems:
            errors.append({"row": row_no, "message": "; ".join(problems)})
            continue
        seen.add(record["roll_no"])
        for mark in marks:
            mark["max"] = _tidy(mark["max"])
        record["marks"] = marks
        record.update(compute(marks, pass_percent))
        out.append(record)

    return {"rows": out, "errors": errors, "subjects": [s["subject"] for s in subjects.values()]}


def sample_workbook(english: bool = False) -> bytes:
    """A ready-to-fill Excel sheet with the expected headings (instructions in the chosen language)."""
    workbook = Workbook()
    sheet = workbook.active
    sheet.title = "Result"
    headers = ["Roll No", "Admission No", "Name", "Name (English)", "Father Name", "Father Name (English)", "DOB", "Section",
               "Hindi (100)", "English (100)", "Maths (100)", "Science (100)", "Social Science (100)", "Sanskrit (100)"]
    sheet.append(headers)
    sheet.append(["1001", "A-2301", "छात्र का नाम", "Student Name", "पिता का नाम", "Father Name", "15-08-2011", "A", 78, 64, 81, 72, 69, 85])
    sheet.append(["1002", "A-2302", "छात्रा का नाम", "Student Name", "पिता का नाम", "Father Name", "02-03-2011", "A", 66, 58, "AB", 61, 70, 74])
    for cell in sheet[1]:
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor="7A1B1B")
    for column, width in zip("ABCDEFGHIJKLMN", [10, 14, 24, 24, 24, 24, 13, 9, 12, 13, 12, 13, 20, 14]):
        sheet.column_dimensions[column].width = width
    hindi = [
        "1. पहली पंक्ति के शीर्षक न बदलें: Roll No, Name और DOB ज़रूरी हैं।",
        "2. विषय के कॉलम अपने हिसाब से जोड़ें/हटाएँ। पूर्णांक कोष्ठक में लिखें, जैसे Physics (70)।",
        "3. जन्म तिथि DD-MM-YYYY में लिखें।",
        "4. अनुपस्थित छात्र के लिए अंक की जगह AB लिखें।",
        "5. एक ही रोल नंबर दोबारा अपलोड करने पर पुराना परिणाम बदल जाता है।",
        "6. Name (English) और Father Name (English) भरना ज़रूरी नहीं। भरेंगे तो English में वेबसाइट देखने वाले को नाम English में दिखेगा।",
        "7. विषय का नाम हिंदी या English किसी में भी लिखें; आम विषय वेबसाइट पर दोनों भाषाओं में अपने आप दिखते हैं।",
    ]
    english_lines = [
        "1. Do not change the headings in the first row: Roll No, Name and DOB are required.",
        "2. Add or remove subject columns as needed. Write the full marks in brackets, e.g. Physics (70).",
        "3. Write the date of birth as DD-MM-YYYY.",
        "4. For an absent student write AB in place of marks.",
        "5. Uploading the same roll number again replaces the earlier result.",
        "6. Name (English) and Father Name (English) are optional. If filled, a visitor reading the website in English sees the name in English.",
        "7. Subject names may be in Hindi or English; common subjects show in both languages on the website by themselves.",
    ]
    note = workbook.create_sheet("Instructions" if english else "निर्देश")
    for line in english_lines if english else hindi:
        note.append([line])
    note.column_dimensions["A"].width = 110
    buffer = io.BytesIO()
    workbook.save(buffer)
    return buffer.getvalue()
