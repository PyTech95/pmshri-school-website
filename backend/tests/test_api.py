import io
import secrets
import time

from openpyxl import Workbook
from PIL import Image

from app import security
from app.seed import seed_demo


def captcha(text="ABCDE"):
    expires = int(time.time()) + 100
    nonce = secrets.token_urlsafe(6)
    return {"captcha_token": f"{expires}.{nonce}.{security._captcha_sig(text, expires, nonce)}", "captcha_answer": text}


def png_bytes(size=(2400, 1200), mode="RGB"):
    buf = io.BytesIO()
    Image.new(mode, size, (200, 60, 40) if mode == "RGB" else (200, 60, 40, 120)).save(buf, format="PNG")
    return buf.getvalue()


def result_sheet():
    wb = Workbook()
    ws = wb.active
    ws.append(["Roll No", "Admission No", "Name", "Father Name", "DOB", "Section", "Hindi (100)", "Maths (100)", "Science (50)"])
    ws.append([101, "A-1", "सीता कुमारी", "श्री राम", "15-08-2011", "A", 80, 90, 45])
    ws.append([102, "A-2", "मोहन कुमार", "श्री श्याम", "02/03/2011", "A", 40, "AB", 20])
    ws.append([103, "A-3", "गीता कुमारी", "श्री हरि", "2011-12-01", "B", 60, 55, 30])
    ws.append(["", "A-4", "बिना रोल", "x", "01-01-2011", "B", 10, 10, 10])
    ws.append([105, "A-5", "ज़्यादा अंक", "x", "01-01-2011", "B", 120, 10, 10])
    ws.append([106, "A-6", "गलत तिथि", "x", "कल", "B", 50, 10, 10])
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

# --------------------------------------------------------------------- auth


def test_health_and_login(client):
    assert client.get("/api/health").json() == {"ok": True}
    assert client.post("/api/auth/login", json={"username": "admin", "password": "wrong"}).status_code == 401
    ok = client.post("/api/auth/login", json={"username": "ADMIN", "password": "Test@12345"})
    assert ok.status_code == 200 and ok.json()["token"]


def test_admin_routes_need_login(client):
    for path in ["/api/admin/stats", "/api/admin/notices", "/api/admin/exams", "/api/admin/forms", "/api/admin/settings"]:
        assert client.get(path).status_code == 401, path
    assert client.get("/api/admin/stats", headers={"Authorization": "Bearer nonsense"}).status_code == 401
    assert client.post("/api/admin/upload", files={"file": ("a.png", png_bytes((10, 10)), "image/png")}).status_code == 401


def test_login_rate_limit(client):
    codes = [client.post("/api/auth/login", json={"username": "admin", "password": "x"}).status_code for _ in range(10)]
    assert codes[:8] == [401] * 8 and codes[-1] == 429


def test_change_password(client, auth):
    bad = client.post("/api/auth/change-password", headers=auth, json={"current_password": "nope", "new_password": "NewPass@123"})
    assert bad.status_code == 400
    short = client.post("/api/auth/change-password", headers=auth, json={"current_password": "Test@12345", "new_password": "abc"})
    assert short.status_code == 422
    ok = client.post("/api/auth/change-password", headers=auth, json={"current_password": "Test@12345", "new_password": "NewPass@123"})
    assert ok.status_code == 200
    assert client.post("/api/auth/login", json={"username": "admin", "password": "NewPass@123"}).status_code == 200


# ------------------------------------------------------------------ content


def test_settings_roundtrip(client, auth):
    site = client.get("/api/public/site").json()
    assert site["established"] == "1953" and "_id" not in site
    site["email"] = "office@example.com"
    site["phones"] = [{"label": "कार्यालय", "number": "9000000000"}]
    assert client.put("/api/admin/settings", headers=auth, json=site).status_code == 200
    assert client.get("/api/public/site").json()["email"] == "office@example.com"


def test_notice_crud_and_public_visibility(client, auth):
    made = client.post("/api/admin/notices", headers=auth, json={"title": "छुट्टी की सूचना", "date": "2026-11-20", "body": "कल अवकाश रहेगा"})
    assert made.status_code == 200
    notice_id = made.json()["id"]
    hidden = client.post("/api/admin/notices", headers=auth, json={"title": "ड्राफ़्ट सूचना", "date": "2026-11-21", "published": False}).json()
    public = client.get("/api/public/notices").json()
    assert public["total"] == 1 and public["items"][0]["title"] == "छुट्टी की सूचना"
    assert client.get(f"/api/public/notices/{hidden['id']}").status_code == 404
    edited = client.put(f"/api/admin/notices/{notice_id}", headers=auth, json={"title": "अवकाश सूचना", "date": "2026-11-20"})
    assert edited.json()["title"] == "अवकाश सूचना"
    assert client.delete(f"/api/admin/notices/{notice_id}", headers=auth).json() == {"ok": True}
    assert client.delete(f"/api/admin/notices/{notice_id}", headers=auth).status_code == 404
    assert client.get("/api/public/notices/not-an-id").status_code == 404


def test_unsafe_links_are_rejected(client, auth):
    bad = client.post("/api/admin/notices", headers=auth, json={"title": "लिंक", "date": "2026-11-20", "attachment": "javascript:alert(1)"})
    assert bad.status_code == 422
    bad_img = client.post("/api/admin/slides", headers=auth, json={"image": "http://evil.example/x.png"})
    assert bad_img.status_code == 422
    assert client.post("/api/admin/notices", headers=auth, json={"title": "लिंक", "date": "20-11-2026"}).status_code == 422


def test_teacher_and_home(client, auth):
    client.post("/api/admin/teachers", headers=auth, json={"name": "श्री क ख", "subjects": "गणित", "since_year": 2012, "order": 2})
    client.post("/api/admin/teachers", headers=auth, json={"name": "श्री ग घ", "subjects": "हिंदी", "order": 1})
    client.post("/api/admin/teachers", headers=auth, json={"name": "पूर्व शिक्षक", "active": False})
    names = [t["name"] for t in client.get("/api/public/teachers").json()]
    assert names == ["श्री ग घ", "श्री क ख"]
    home = client.get("/api/public/home").json()
    assert set(home) >= {"slides", "notices", "facilities", "toppers", "albums"}


def test_upload_image_pdf_and_rejects(client, auth):
    big = client.post("/api/admin/upload", headers=auth, files={"file": ("photo.png", png_bytes(), "image/png")})
    assert big.status_code == 200
    body = big.json()
    assert body["url"].startswith("/uploads/") and body["url"].endswith(".jpg") and max(body["width"], body["height"]) <= 1800
    assert client.get(body["url"]).status_code == 200
    alpha = client.post("/api/admin/upload", headers=auth, files={"file": ("logo.png", png_bytes((300, 300), "RGBA"), "image/png")})
    assert alpha.json()["url"].endswith(".png")
    pdf = client.post("/api/admin/upload", headers=auth, files={"file": ("n.pdf", b"%PDF-1.4 sample", "application/pdf")})
    assert pdf.json()["kind"] == "pdf"
    fake = client.post("/api/admin/upload", headers=auth, files={"file": ("x.png", b"<script>alert(1)</script>", "image/png")})
    assert fake.status_code == 400
    svg = client.post("/api/admin/upload", headers=auth, files={"file": ("x.svg", b"<svg xmlns='http://www.w3.org/2000/svg'/>", "image/svg+xml")})
    assert svg.status_code == 400


# -------------------------------------------------------------------- forms

FORM = {
    "title": "खेल प्रतियोगिता पंजीकरण",
    "fields": [
        {"label": "नाम", "type": "text", "required": True},
        {"label": "कक्षा", "type": "select", "required": True, "options": ["9", "10"]},
        {"label": "मोबाइल", "type": "phone", "required": True},
        {"label": "खेल", "type": "checkbox", "options": ["कबड्डी", "दौड़"]},
        {"label": "उम्र", "type": "number"},
    ],
}


def test_form_flow(client, auth):
    form = client.post("/api/admin/forms", headers=auth, json=FORM).json()
    keys = [f["key"] for f in form["fields"]]
    assert keys == ["f1", "f2", "f3", "f4", "f5"]
    form_id = form["id"]
    assert [f["id"] for f in client.get("/api/public/forms").json()] == [form_id]

    bad = client.post(f"/api/public/forms/{form_id}/submit", json={"data": {"f1": "", "f2": "12", "f3": "12345", "f5": "abc"}})
    assert bad.status_code == 422
    assert set(bad.json()["detail"]["fields"]) == {"f1", "f2", "f3", "f5"}

    good = client.post(f"/api/public/forms/{form_id}/submit", json={
        "data": {"f1": "=SUM(A1)", "f2": "10", "f3": "98765 43210", "f4": ["कबड्डी", "शतरंज"], "f5": "15", "zzz": "ignored"}})
    assert good.status_code == 200 and good.json()["ref"].startswith("F-")

    bot = client.post(f"/api/public/forms/{form_id}/submit", json={"data": {"f1": "bot"}, "website": "http://spam"})
    assert bot.status_code == 200

    subs = client.get(f"/api/admin/forms/{form_id}/submissions", headers=auth).json()
    assert subs["total"] == 1
    saved = subs["items"][0]["data"]
    assert saved["f3"] == "9876543210" and saved["f4"] == ["कबड्डी"] and "zzz" not in saved

    export = client.get(f"/api/admin/forms/{form_id}/submissions.csv", headers=auth)
    text = export.content.decode("utf-8-sig")
    assert "नाम" in text.splitlines()[0] and "'=SUM(A1)" in text

    # editing keeps existing keys and numbers a new question after them
    edited = dict(form, fields=form["fields"] + [{"label": "गाँव", "type": "text"}])
    again = client.put(f"/api/admin/forms/{form_id}", headers=auth, json=edited).json()
    assert [f["key"] for f in again["fields"]] == ["f1", "f2", "f3", "f4", "f5", "f6"]

    closed = dict(again, is_open=False)
    client.put(f"/api/admin/forms/{form_id}", headers=auth, json=closed)
    assert client.get("/api/public/forms").json() == []
    assert client.post(f"/api/public/forms/{form_id}/submit", json={"data": {"f1": "x"}}).status_code == 400

    assert client.delete(f"/api/admin/forms/{form_id}", headers=auth).status_code == 200
    assert client.db.submissions.count_documents({}) == 0


def test_form_past_last_date_is_closed(client, auth):
    form = client.post("/api/admin/forms", headers=auth, json=dict(FORM, last_date="2020-01-01")).json()
    assert client.get("/api/public/forms").json() == []
    assert client.get(f"/api/public/forms/{form['id']}").json()["accepting"] is False


def test_choice_field_needs_options(client, auth):
    bad = client.post("/api/admin/forms", headers=auth, json={"title": "फ़ॉर्म", "fields": [{"label": "कक्षा", "type": "select"}]})
    assert bad.status_code == 422


# ------------------------------------------------------------------ results


def make_exam(client, auth, **extra):
    body = {"name": "वार्षिक परीक्षा", "class_name": "10", "session": "2026-27", "published": True, "show_rank": True}
    body.update(extra)
    return client.post("/api/admin/exams", headers=auth, json=body).json()


def test_excel_import_and_lookup(client, auth):
    exam = make_exam(client, auth)
    exam_id = exam["id"]

    preview = client.post(f"/api/admin/exams/{exam_id}/import?dry_run=true", headers=auth,
                          files={"file": ("r.xlsx", result_sheet(), XLSX)}).json()
    assert preview["valid"] == 3 and preview["saved"] == 0 and preview["error_count"] == 3
    assert client.db.results.count_documents({}) == 0

    done = client.post(f"/api/admin/exams/{exam_id}/import", headers=auth, files={"file": ("r.xlsx", result_sheet(), XLSX)}).json()
    assert done["saved"] == 3 and [e["row"] for e in done["errors"]] == [5, 6, 7]
    assert done["subjects"] == ["Hindi", "Maths", "Science"]

    # uploading the same sheet again replaces rows instead of duplicating them
    client.post(f"/api/admin/exams/{exam_id}/import", headers=auth, files={"file": ("r.xlsx", result_sheet(), XLSX)})
    listing = client.get(f"/api/admin/exams/{exam_id}/results", headers=auth).json()
    assert listing["total"] == 3
    by_roll = {r["roll_no"]: r for r in listing["items"]}
    assert by_roll["101"]["total"] == 215 and by_roll["101"]["max_total"] == 250 and by_roll["101"]["percentage"] == 86.0
    assert by_roll["101"]["status"] == "PASS" and by_roll["101"]["division"] == "प्रथम श्रेणी" and by_roll["101"]["rank"] == 1
    assert by_roll["102"]["status"] == "FAIL" and by_roll["102"]["marks"][1]["absent"] is True
    assert by_roll["103"]["rank"] == 2 and by_roll["103"]["dob"] == "2011-12-01"

    assert [e["id"] for e in client.get("/api/public/exams").json()] == [exam_id]
    look = {"exam_id": exam_id, "id_type": "roll_no", "id_value": "101", "dob": "2011-08-15"}
    found = client.post("/api/public/results/lookup", json={**look, **captcha()})
    assert found.status_code == 200
    data = found.json()
    assert data["name"] == "सीता कुमारी" and data["rank"] == 1 and data["exam"]["class_name"] == "10" and "exam_id" not in data

    by_adm = client.post("/api/public/results/lookup", json={**look, "id_type": "admission_no", "id_value": "a-1", **captcha()})
    assert by_adm.status_code == 200

    wrong_dob = client.post("/api/public/results/lookup", json={**look, "dob": "2011-08-16", **captcha()})
    wrong_roll = client.post("/api/public/results/lookup", json={**look, "id_value": "999", **captcha()})
    assert wrong_dob.status_code == wrong_roll.status_code == 404
    assert wrong_dob.json() == wrong_roll.json()  # no hint about which detail was wrong

    search = client.get(f"/api/admin/exams/{exam_id}/results?q=गीता", headers=auth).json()
    assert search["total"] == 1


def test_lookup_needs_valid_single_use_captcha(client, auth):
    exam = make_exam(client, auth)
    client.post(f"/api/admin/exams/{exam['id']}/import", headers=auth, files={"file": ("r.xlsx", result_sheet(), XLSX)})
    look = {"exam_id": exam["id"], "id_type": "roll_no", "id_value": "101", "dob": "2011-08-15"}
    cap = captcha("QWERT")
    wrong = client.post("/api/public/results/lookup", json={**look, **cap, "captcha_answer": "AAAAA"})
    assert wrong.status_code == 400 and wrong.json()["detail"]["code"] == "captcha"
    # the same captcha cannot be retried with the right answer
    assert client.post("/api/public/results/lookup", json={**look, **cap}).status_code == 400
    assert client.post("/api/public/results/lookup", json={**look, "captcha_token": "junk", "captcha_answer": "x"}).status_code == 400
    lower = captcha("QWERT")
    lower["captcha_answer"] = "qwert"
    assert client.post("/api/public/results/lookup", json={**look, **lower}).status_code == 200


def test_real_captcha_endpoint(client):
    data = client.get("/api/public/captcha").json()
    assert data["image"].startswith("data:image/png;base64,") and data["token"].count(".") == 2


def test_unpublished_exam_is_hidden(client, auth):
    exam = make_exam(client, auth, published=False, show_rank=False)
    client.post(f"/api/admin/exams/{exam['id']}/import", headers=auth, files={"file": ("r.xlsx", result_sheet(), XLSX)})
    assert client.get("/api/public/exams").json() == []
    look = {"exam_id": exam["id"], "id_type": "roll_no", "id_value": "101", "dob": "2011-08-15"}
    assert client.post("/api/public/results/lookup", json={**look, **captcha()}).status_code == 404
    client.put(f"/api/admin/exams/{exam['id']}", headers=auth, json={"name": "वार्षिक परीक्षा", "class_name": "10", "session": "2026-27", "published": True})
    shown = client.post("/api/public/results/lookup", json={**look, **captcha()}).json()
    assert "rank" not in shown


def test_lookup_rate_limit(client, auth):
    exam = make_exam(client, auth)
    look = {"exam_id": exam["id"], "id_type": "roll_no", "id_value": "1", "dob": "2011-01-01"}
    codes = [client.post("/api/public/results/lookup", json={**look, **captcha()}).status_code for _ in range(62)]
    assert codes[0] == 404 and codes[-1] == 429


def test_manual_result_and_pass_rule(client, auth):
    exam = make_exam(client, auth)
    exam_id = exam["id"]
    body = {"roll_no": " 7 ", "name": "राधा", "dob": "2011-05-05",
            "marks": [{"subject": "हिंदी", "max": 100, "obtained": 40}, {"subject": "गणित", "max": 100, "obtained": 35}]}
    first = client.post(f"/api/admin/exams/{exam_id}/results", headers=auth, json=body).json()
    assert first["roll_no"] == "7" and first["status"] == "PASS" and first["division"] == "तृतीय श्रेणी"
    over = dict(body, marks=[{"subject": "हिंदी", "max": 50, "obtained": 60}])
    assert client.post(f"/api/admin/exams/{exam_id}/results", headers=auth, json=over).status_code == 422
    # same roll number again = update, not a second row
    client.post(f"/api/admin/exams/{exam_id}/results", headers=auth, json=dict(body, name="राधा कुमारी"))
    rows = client.get(f"/api/admin/exams/{exam_id}/results", headers=auth).json()
    assert rows["total"] == 1 and rows["items"][0]["name"] == "राधा कुमारी"
    # raising the pass mark recalculates stored results
    client.put(f"/api/admin/exams/{exam_id}", headers=auth, json={"name": "वार्षिक परीक्षा", "class_name": "10", "session": "2026-27", "pass_percent": 40})
    rows = client.get(f"/api/admin/exams/{exam_id}/results", headers=auth).json()
    assert rows["items"][0]["status"] == "FAIL"
    assert client.delete(f"/api/admin/results/{rows['items'][0]['id']}", headers=auth).status_code == 200
    assert client.delete(f"/api/admin/exams/{exam_id}", headers=auth).status_code == 200


def test_csv_import_with_hindi_headers(client, auth):
    exam = make_exam(client, auth)
    sheet = "रोल नंबर,नाम,जन्म तिथि,हिंदी (100),गणित (100)\n11,कमल,05-06-2011,70,80\n12,विमल,06-06-2011,AB,50\n".encode("utf-8-sig")
    done = client.post(f"/api/admin/exams/{exam['id']}/import", headers=auth, files={"file": ("r.csv", sheet, "text/csv")}).json()
    assert done["saved"] == 2 and done["subjects"] == ["हिंदी", "गणित"]


def test_import_rejects_bad_files(client, auth):
    exam = make_exam(client, auth)
    url = f"/api/admin/exams/{exam['id']}/import"
    assert client.post(url, headers=auth, files={"file": ("r.txt", b"hello", "text/plain")}).status_code == 400
    assert client.post(url, headers=auth, files={"file": ("r.xlsx", b"not really excel", XLSX)}).status_code == 400
    no_dob = "Roll No,Name,Hindi\n1,x,50\n".encode()
    resp = client.post(url, headers=auth, files={"file": ("r.csv", no_dob, "text/csv")})
    assert resp.status_code == 400 and "DOB" in resp.json()["detail"]


def test_template_and_make_toppers(client, auth):
    tpl = client.get("/api/admin/exams/template.xlsx", headers=auth)
    assert tpl.status_code == 200 and tpl.content[:2] == b"PK"
    exam = make_exam(client, auth)
    # the template itself must import cleanly
    done = client.post(f"/api/admin/exams/{exam['id']}/import", headers=auth, files={"file": ("t.xlsx", tpl.content, XLSX)}).json()
    assert done["saved"] == 2 and done["error_count"] == 0
    made = client.post(f"/api/admin/exams/{exam['id']}/make-toppers", headers=auth).json()
    assert made["added"] == 1  # second sample student was absent in one paper, so not a topper
    assert client.post(f"/api/admin/exams/{exam['id']}/make-toppers", headers=auth).json()["added"] == 0
    assert len(client.get("/api/public/toppers").json()) == 1


# --------------------------------------------------------------------- seed


def test_demo_seed(client):
    assert seed_demo(client.db) is True
    assert seed_demo(client.db) is False  # never overwrites existing content
    home = client.get("/api/public/home").json()
    assert len(home["slides"]) == 4 and len(home["notices"]) == 6 and len(home["toppers"]) == 3
    assert home["notices"][0]["pinned"] is True
    exam = client.get("/api/public/exams").json()[0]
    hit = client.post("/api/public/results/lookup", json={
        "exam_id": exam["id"], "id_type": "roll_no", "id_value": "1001", "dob": "2011-08-15", **captcha()})
    assert hit.status_code == 200 and hit.json()["name"] == "अंजलि कुमारी" and hit.json()["rank"] == 1
    assert client.get(home["slides"][0]["image"]).status_code == 200
    # the demo is complete in both languages
    assert hit.json()["name_en"] == "Anjali Kumari" and hit.json()["exam"]["name_en"] == "Half-yearly examination"
    for group, field in [("slides", "caption_en"), ("notices", "title_en"), ("facilities", "title_en"), ("toppers", "name_en"), ("albums", "title_en")]:
        assert all(item[field] for item in home[group]), group
    assert all(t["name_en"] and t["subjects_en"] for t in client.get("/api/public/teachers").json())
    form = client.get(f"/api/public/forms/{client.get('/api/public/forms').json()[0]['id']}").json()
    assert form["title_en"] and all(f["label_en"] and len(f["options_en"]) == len(f["options"]) for f in form["fields"])


def test_security_headers_and_demo_noindex(client, auth):
    from app import main

    first = client.get("/api/public/site")
    assert first.headers["x-content-type-options"] == "nosniff"
    # a fresh site still holds placeholder details, so search engines are told to stay away
    assert first.headers["x-robots-tag"] == "noindex, nofollow"
    assert client.get("/api/docs").status_code == 404  # API docs are off unless API_DOCS=true
    site = first.json()
    site["demo_mode"] = False
    client.put("/api/admin/settings", headers=auth, json=site)
    main._demo_flag["checked"] = 0.0
    assert "x-robots-tag" not in client.get("/api/public/site").headers


# ---------------------------------------------------------------- languages

EN = {"X-Lang": "en"}


def test_messages_follow_the_chosen_language(client, auth):
    form = client.post("/api/admin/forms", headers=auth, json={"title": "खेल", "title_en": "Sports", "fields": [
        {"label": "नाम", "label_en": "Name", "type": "text", "required": True},
        {"label": "खेल", "label_en": "Game", "type": "radio", "required": True,
         "options": ["कबड्डी", "", "दौड़"], "options_en": ["Kabaddi", "dropped with the blank line", "Race"]},
    ]}).json()
    assert form["fields"][1]["options"] == ["कबड्डी", "दौड़"] and form["fields"][1]["options_en"] == ["Kabaddi", "Race"]
    url = f"/api/public/forms/{form['id']}/submit"
    hindi = client.post(url, json={"data": {}}).json()["detail"]
    english = client.post(url, json={"data": {}}, headers=EN).json()["detail"]
    assert hindi["fields"]["f1"] == "नाम भरना ज़रूरी है" and english["fields"]["f1"] == "Name is required"
    assert english["message"] == "Please correct the marked details."
    # answers are saved as the Hindi option whichever language the visitor used
    assert client.post(url, json={"data": {"f1": "Ravi", "f2": "दौड़"}}, headers=EN).status_code == 200
    assert client.post(url, json={"data": {"f1": "Ravi", "f2": "Race"}}, headers=EN).status_code == 422

    exam = make_exam(client, auth, name_en="Annual examination")
    look = {"exam_id": exam["id"], "id_type": "roll_no", "id_value": "1", "dob": "2011-01-01"}
    miss = client.post("/api/public/results/lookup", json={**look, **captcha()}, headers=EN).json()["detail"]
    assert miss["message"].startswith("No result matches")
    bad = client.post("/api/public/results/lookup", json={**look, "captcha_token": "x", "captcha_answer": "y"}, headers=EN).json()["detail"]
    assert bad["message"].startswith("The letters do not match")
    assert client.get("/api/public/notices/nope", headers=EN).json()["detail"] == "This record was not found."
    assert client.get("/api/public/notices/nope").json()["detail"] == "यह रिकॉर्ड नहीं मिला।"
    assert client.get("/api/public/exams").json()[0]["name_en"] == "Annual examination"


def test_english_content_fields_roundtrip(client, auth):
    notice = client.post("/api/admin/notices", headers=auth, json={
        "title": "अवकाश", "title_en": "Holiday", "body": "कल छुट्टी", "body_en": "School closed tomorrow", "date": "2026-11-20"}).json()
    public = client.get(f"/api/public/notices/{notice['id']}").json()
    assert public["title_en"] == "Holiday" and public["body_en"] == "School closed tomorrow"
    home = client.get("/api/public/home").json()
    assert home["notices"][0]["title_en"] == "Holiday" and "body_en" not in home["notices"][0]
    client.post("/api/admin/teachers", headers=auth, json={"name": "श्री क", "name_en": "Shri K", "subjects": "गणित", "subjects_en": "Mathematics"})
    assert client.get("/api/public/teachers").json()[0]["subjects_en"] == "Mathematics"
    site = client.get("/api/public/site").json()
    site["phones"] = [{"label": "कार्यालय", "label_en": "Office", "number": "9000000000"}]
    site["facts"] = [{"label_hi": "बोर्ड", "label_en": "Board", "value": "बिहार बोर्ड", "value_en": "Bihar Board"}]
    saved = client.put("/api/admin/settings", headers=auth, json=site).json()
    assert saved["phones"][0]["label_en"] == "Office" and saved["facts"][0]["value_en"] == "Bihar Board" and saved["motto_en"]


def test_import_english_names(client, auth):
    exam = make_exam(client, auth, name_en="Annual examination")
    sheet = ("Roll No,Name,Name (English),Father Name,Father Name (English),DOB,हिंदी (100)\n"
             "21,सीता कुमारी,Sita Kumari,श्री राम,Shri Ram,05-06-2011,70\n"
             "22,गीता,,श्री हरि,,06-06-2011,60\n").encode("utf-8-sig")
    done = client.post(f"/api/admin/exams/{exam['id']}/import", headers=auth, files={"file": ("r.csv", sheet, "text/csv")}).json()
    assert done["saved"] == 2 and done["subjects"] == ["हिंदी"]
    found = client.post("/api/public/results/lookup", json={
        "exam_id": exam["id"], "id_type": "roll_no", "id_value": "21", "dob": "2011-06-05", **captcha()}).json()
    assert found["name_en"] == "Sita Kumari" and found["father_name_en"] == "Shri Ram"
    assert found["exam"]["name_en"] == "Annual examination"
    client.post(f"/api/admin/exams/{exam['id']}/make-toppers", headers=auth)
    top = client.get("/api/public/toppers").json()[0]
    assert top["name_en"] == "Sita Kumari" and top["exam_en"] == "Annual examination (Class 10)"


def test_admin_messages_follow_the_chosen_language(client, auth):
    from openpyxl import load_workbook

    en = {**auth, "X-Lang": "en"}
    wrong = client.post("/api/auth/login", json={"username": "admin", "password": "x"}, headers=EN)
    assert wrong.json()["detail"] == "Wrong username or password."
    assert client.get("/api/admin/stats", headers=EN).json()["detail"] == "Please log in."
    assert client.get("/api/admin/stats").json()["detail"] == "कृपया लॉगिन करें।"
    assert client.delete("/api/admin/notices/65f000000000000000000000", headers=en).json()["detail"] == "This record was not found."
    fake = client.post("/api/admin/upload", headers=en, files={"file": ("x.png", b"nope", "image/png")})
    assert fake.json()["detail"].startswith("Upload only")

    exam = make_exam(client, auth)
    url = f"/api/admin/exams/{exam['id']}/import?dry_run=true"
    report = client.post(url, headers=en, files={"file": ("r.xlsx", result_sheet(), XLSX)}).json()
    assert report["errors"][0]["message"] == "roll number is empty" and "outside the full marks" in report["errors"][1]["message"]
    hindi = client.post(url, headers=auth, files={"file": ("r.xlsx", result_sheet(), XLSX)}).json()
    assert hindi["errors"][0]["message"] == "रोल नंबर खाली है"
    no_dob = client.post(url, headers=en, files={"file": ("r.csv", b"Roll No,Name,Hindi\n1,x,5\n", "text/csv")})
    assert no_dob.json()["detail"].startswith("These column headings were not found: DOB")

    fields = [
        {"label": "नाम", "label_en": "Name", "type": "text"},
        {"label": "खेल", "label_en": "Game", "type": "checkbox", "options": ["कबड्डी", "दौड़", "शतरंज"], "options_en": ["Kabaddi", "Race", ""]},
    ]
    form = client.post("/api/admin/forms", headers=auth, json={"title": "खेल", "fields": fields}).json()
    sent = client.post(f"/api/public/forms/{form['id']}/submit", json={"data": {"f1": "रवि", "f2": ["कबड्डी", "शतरंज"]}})
    assert sent.status_code == 200
    rows = lambda headers: client.get(f"/api/admin/forms/{form['id']}/submissions.csv", headers=headers).content.decode("utf-8-sig").splitlines()  # noqa: E731
    assert rows(en)[0] == "No.,Receipt no.,Date,Name,Game" and rows(auth)[0] == "क्रमांक,रसीद संख्या,दिनांक,नाम,खेल"
    # a chosen option is written in the list's language; one with no English name, and typed answers, stay as they are
    assert rows(en)[1].endswith('रवि,"Kabaddi, शतरंज"') and rows(auth)[1].endswith('रवि,"कबड्डी, शतरंज"')
    sheets = lambda headers: load_workbook(io.BytesIO(client.get("/api/admin/exams/template.xlsx", headers=headers).content)).sheetnames  # noqa: E731
    assert sheets(en) == ["Result", "Instructions"] and sheets(auth) == ["Result", "निर्देश"]


def test_demo_pictures_come_back_after_a_restart(client, monkeypatch):
    """On a host that loses its disk on restart, the demo pictures must be there again when the app starts."""
    import shutil

    from fastapi.testclient import TestClient

    from app import config
    from app.main import app

    monkeypatch.setattr(config, "SEED_DEMO", True)
    with TestClient(app) as first:
        slide = first.get("/api/public/home").json()["slides"][0]["image"]
        assert first.get(slide).status_code == 200
    shutil.rmtree(config.UPLOAD_DIR / "demo")  # the disk is wiped, the database is not
    with TestClient(app) as second:
        assert second.get(slide).status_code == 200

