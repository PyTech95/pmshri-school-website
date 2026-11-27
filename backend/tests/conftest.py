"""Tests run against an in-memory MongoDB (mongomock), or a real server when TEST_MONGO_URL is set."""
import os
import tempfile

os.environ.setdefault("JWT_SECRET", "test-secret-test-secret-test-secret")
os.environ["ADMIN_USERNAME"] = "admin"
os.environ["ADMIN_PASSWORD"] = "Test@12345"
os.environ["UPLOAD_DIR"] = tempfile.mkdtemp(prefix="school-uploads-")
os.environ["FRONTEND_DIST"] = tempfile.mkdtemp(prefix="school-nodist-")
os.environ["SEED_DEMO"] = "false"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app import db as db_module, security  # noqa: E402


@pytest.fixture()
def client():
    url = os.getenv("TEST_MONGO_URL")
    if url:
        from pymongo import MongoClient

        mongo = MongoClient(url, serverSelectionTimeoutMS=5000)
        mongo.drop_database("school_test")
        database = mongo["school_test"]
    else:
        import mongomock

        database = mongomock.MongoClient()["school_test"]
    db_module.set_db(database)
    for limiter in (security.login_limiter, security.lookup_limiter, security.submit_limiter):
        limiter.reset()
    from app import main
    from app.main import app

    main._demo_flag.update(value=False, checked=0.0)
    with TestClient(app) as test_client:
        test_client.db = database
        yield test_client


@pytest.fixture()
def auth(client):
    token = client.post("/api/auth/login", json={"username": "admin", "password": "Test@12345"}).json()["token"]
    return {"Authorization": f"Bearer {token}"}
