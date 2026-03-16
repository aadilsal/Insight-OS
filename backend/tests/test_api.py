from fastapi.testclient import TestClient

from main import app


client = TestClient(app)

SAMPLE_SQL = """
CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  name TEXT
);

CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER,
  amount REAL,
  order_date TEXT,
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);

INSERT INTO customers (id, name) VALUES (1, 'Alice');
INSERT INTO orders (id, customer_id, amount, order_date) VALUES (1, 1, 125.50, '2026-01-05');
INSERT INTO orders (id, customer_id, amount, order_date) VALUES (2, 1, 99.50, '2026-02-05');
"""


def sign_in(email: str):
    res = client.post("/auth/sign-in", json={"email": email, "name": email.split("@")[0]})
    assert res.status_code == 200
    token = res.json()["token"]
    return {"x-auth-token": token}


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_preview_sql_quality_checks_and_schema():
    headers = sign_in("qa-preview@example.com")
    files = {"file": ("sample.sql", SAMPLE_SQL, "text/sql")}
    res = client.post("/preview-sql", files=files, headers=headers)
    assert res.status_code == 200
    payload = res.json()
    assert "schema" in payload
    assert len(payload["schema"]["tables"]) >= 2
    assert "quality_checks" in payload["schema"]


def test_upload_query_and_query_plan_flow():
    headers = sign_in("qa-query@example.com")
    files = {"file": ("sample.sql", SAMPLE_SQL, "text/sql")}
    upload_res = client.post("/upload-sql", files=files, headers=headers)
    assert upload_res.status_code == 200

    db_id = upload_res.json()["db_id"]

    query_res = client.post(
        "/query",
        json={"db_id": db_id, "sql": "SELECT SUM(amount) as total FROM orders"},
        headers=headers,
    )
    assert query_res.status_code == 200
    assert "results" in query_res.json()

    plan_res = client.post(
        "/query-plan",
        json={"db_id": db_id, "sql": "SELECT SUM(amount) as total FROM orders"},
        headers=headers,
    )
    assert plan_res.status_code == 200
    assert "plan" in plan_res.json()


def test_strict_tenancy_blocks_cross_user_query():
    owner_headers = sign_in("owner@example.com")
    attacker_headers = sign_in("attacker@example.com")

    files = {"file": ("sample.sql", SAMPLE_SQL, "text/sql")}
    upload_res = client.post("/upload-sql", files=files, headers=owner_headers)
    assert upload_res.status_code == 200
    db_id = upload_res.json()["db_id"]

    forbidden_res = client.post(
        "/query",
        json={"db_id": db_id, "sql": "SELECT * FROM orders"},
        headers=attacker_headers,
    )
    assert forbidden_res.status_code == 403
