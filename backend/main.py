from fastapi import FastAPI, UploadFile, File, HTTPException, Request, Header
from fastapi.responses import Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import logging
import time
import uuid
import asyncio
from services.sql_parser import parse_sql_schema
from services.db_manager import db_manager
from services.query_safety import is_query_safe
from services.nl_to_sql import nl_to_sql_service
from services.cfo_engine import cfo_engine
from services.warehouse_builder import warehouse_builder
from services.state_store import state_store

app = FastAPI()
logger = logging.getLogger("insight_os.api")
request_metrics = {
    "total_requests": 0,
    "paths": {},
}
if not logger.handlers:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s %(message)s",
    )

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class QueryRequest(BaseModel):
    db_id: str
    sql: str


class SignInRequest(BaseModel):
    email: str
    name: Optional[str] = None


class CFOJobRequest(BaseModel):
    db_id: str
    schema: dict

class NLQueryRequest(BaseModel):
    db_id: str
    question: str
    schema: dict

class CFORequest(BaseModel):
    db_id: str
    schema: dict

class WarehouseRequest(BaseModel):
    business_description: str
    data_sources: List[str]


auth_sessions: Dict[str, Dict[str, str]] = state_store.load_auth_sessions()
jobs: Dict[str, Dict[str, Any]] = state_store.load_jobs()


def _recover_interrupted_jobs() -> None:
    now = int(time.time() * 1000)
    changed = False
    for job in jobs.values():
        if job.get("status") not in {"queued", "running"}:
            continue

        job["status"] = "failed"
        job["error"] = "Job interrupted by backend restart"
        job["updated_at"] = now
        changed = True

    if changed:
        state_store.save_jobs(jobs)


_recover_interrupted_jobs()


def get_current_user(x_auth_token: Optional[str]) -> Dict[str, str]:
    if not x_auth_token:
        raise HTTPException(status_code=401, detail="Missing authentication token")

    session = auth_sessions.get(x_auth_token)
    if not session:
        raise HTTPException(status_code=401, detail="Invalid or expired authentication token")

    return session


def ensure_db_access(db_id: str, user_id: str) -> None:
    try:
        db_manager.assert_db_owner(db_id, user_id)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


def create_job(owner_user_id: str, job_type: str, payload: Dict[str, Any]) -> Dict[str, Any]:
    job_id = str(uuid.uuid4())
    job = {
        "job_id": job_id,
        "owner_user_id": owner_user_id,
        "type": job_type,
        "status": "queued",
        "payload": payload,
        "result": None,
        "error": None,
        "created_at": int(time.time() * 1000),
        "updated_at": int(time.time() * 1000),
    }
    jobs[job_id] = job
    state_store.save_jobs(jobs)
    return job


def _set_job_status(job_id: str, status: str, result=None, error: Optional[str] = None) -> None:
    job = jobs.get(job_id)
    if not job:
        return

    job["status"] = status
    job["updated_at"] = int(time.time() * 1000)
    if result is not None:
        job["result"] = result
    if error is not None:
        job["error"] = error
    state_store.save_jobs(jobs)

@app.middleware("http")
async def request_context_middleware(request: Request, call_next):
    request_id = request.headers.get("x-request-id", str(uuid.uuid4()))
    start = time.time()
    response: Response = await call_next(request)
    elapsed_ms = (time.time() - start) * 1000

    response.headers["x-request-id"] = request_id
    response.headers["x-response-time-ms"] = f"{elapsed_ms:.2f}"

    request_metrics["total_requests"] += 1
    path_metrics = request_metrics["paths"].setdefault(
        request.url.path,
        {"count": 0, "total_latency_ms": 0.0, "average_latency_ms": 0.0},
    )
    path_metrics["count"] += 1
    path_metrics["total_latency_ms"] += elapsed_ms
    path_metrics["average_latency_ms"] = round(path_metrics["total_latency_ms"] / path_metrics["count"], 2)

    logger.info(
        "request_completed method=%s path=%s status=%s request_id=%s latency_ms=%.2f",
        request.method,
        request.url.path,
        response.status_code,
        request_id,
        elapsed_ms,
    )
    return response

@app.get("/health")
async def health_check():
    return {"status": "ok"}


@app.post("/auth/sign-in")
async def sign_in(request: SignInRequest):
    email = request.email.strip().lower()
    if not email:
        raise HTTPException(status_code=400, detail="Email is required")

    token = str(uuid.uuid4())
    user_id = email
    auth_sessions[token] = {
        "user_id": user_id,
        "email": email,
        "name": (request.name or email.split("@")[0]).strip(),
    }
    state_store.save_auth_sessions(auth_sessions)
    return {"token": token, "user": auth_sessions[token]}


@app.get("/auth/me")
async def auth_me(x_auth_token: Optional[str] = Header(default=None)):
    return {"user": get_current_user(x_auth_token)}

@app.get("/observability/metrics")
async def observability_metrics():
    return request_metrics

@app.post("/preview-sql")
async def preview_sql(file: UploadFile = File(...), x_auth_token: Optional[str] = Header(default=None)):
    get_current_user(x_auth_token)
    if not file.filename.endswith('.sql'):
        raise HTTPException(status_code=400, detail="Only .sql files are allowed")

    content = await file.read()
    sql_text = content.decode("utf-8")

    try:
        schema = parse_sql_schema(sql_text)
        return {
            "filename": file.filename,
            "schema": schema
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to preview SQL: {str(e)}")

@app.post("/upload-sql")
async def upload_sql(file: UploadFile = File(...), x_auth_token: Optional[str] = Header(default=None)):
    user = get_current_user(x_auth_token)
    if not file.filename.endswith('.sql'):
        raise HTTPException(status_code=400, detail="Only .sql files are allowed")
    
    content = await file.read()
    sql_text = content.decode("utf-8")
    
    try:
        schema = parse_sql_schema(sql_text)
        db_id = db_manager.create_temp_db(sql_text, user["user_id"])
        
        return {
            "filename": file.filename,
            "db_id": db_id,
            "schema": schema
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process SQL: {str(e)}")

@app.post("/generate-sql")
async def generate_sql(request: NLQueryRequest, x_auth_token: Optional[str] = Header(default=None)):
    user = get_current_user(x_auth_token)
    ensure_db_access(request.db_id, user["user_id"])
    try:
        sql = await nl_to_sql_service.generate_sql(request.question, request.schema)
        return {"sql": sql}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate SQL: {str(e)}")

@app.post("/query")
async def run_query(request: QueryRequest, x_auth_token: Optional[str] = Header(default=None)):
    user = get_current_user(x_auth_token)
    if not is_query_safe(request.sql):
        raise HTTPException(status_code=403, detail="Only SELECT queries are allowed for security reasons.")

    ensure_db_access(request.db_id, user["user_id"])
    try:
        logger.info("audit_query_execute db_id=%s sql=%s", request.db_id, request.sql)
        results = db_manager.execute_query(request.db_id, request.sql, user["user_id"])
        return {"results": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Query execution failed: {str(e)}")

@app.post("/query-plan")
async def get_query_plan(request: QueryRequest, x_auth_token: Optional[str] = Header(default=None)):
    user = get_current_user(x_auth_token)
    if not is_query_safe(request.sql):
        raise HTTPException(status_code=403, detail="Only SELECT queries are allowed for security reasons.")

    ensure_db_access(request.db_id, user["user_id"])

    try:
        plan = db_manager.explain_query(request.db_id, request.sql, user["user_id"])
        return {"plan": plan}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate query plan: {str(e)}")

@app.post("/cfo-report")
async def get_cfo_report(request: CFORequest, x_auth_token: Optional[str] = Header(default=None)):
    user = get_current_user(x_auth_token)
    ensure_db_access(request.db_id, user["user_id"])
    try:
        report = await cfo_engine.generate_cfo_report(request.db_id, request.schema)
        return report
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate CFO report: {str(e)}")

@app.post("/create-warehouse")
async def create_warehouse(request: WarehouseRequest, x_auth_token: Optional[str] = Header(default=None)):
    get_current_user(x_auth_token)
    try:
        design = await warehouse_builder.design_schema(request.business_description, request.data_sources)
        return design
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to design warehouse: {str(e)}")


async def _run_upload_job(job_id: str, owner_user_id: str, filename: str, sql_text: str) -> None:
    _set_job_status(job_id, "running")
    try:
        schema = parse_sql_schema(sql_text)
        db_id = db_manager.create_temp_db(sql_text, owner_user_id)
        _set_job_status(
            job_id,
            "completed",
            result={
                "filename": filename,
                "db_id": db_id,
                "schema": schema,
            },
        )
    except Exception as exc:
        _set_job_status(job_id, "failed", error=f"Upload job failed: {str(exc)}")


async def _run_cfo_job(job_id: str, db_id: str, schema: dict) -> None:
    _set_job_status(job_id, "running")
    try:
        report = await cfo_engine.generate_cfo_report(db_id, schema)
        _set_job_status(job_id, "completed", result=report)
    except Exception as exc:
        _set_job_status(job_id, "failed", error=f"CFO job failed: {str(exc)}")


@app.post("/jobs/upload-sql")
async def create_upload_job(file: UploadFile = File(...), x_auth_token: Optional[str] = Header(default=None)):
    user = get_current_user(x_auth_token)
    if not file.filename.endswith('.sql'):
        raise HTTPException(status_code=400, detail="Only .sql files are allowed")

    content = await file.read()
    sql_text = content.decode("utf-8")
    job = create_job(user["user_id"], "upload_sql", {"filename": file.filename})
    asyncio.create_task(_run_upload_job(job["job_id"], user["user_id"], file.filename, sql_text))
    return {"job_id": job["job_id"], "status": job["status"]}


@app.post("/jobs/cfo-report")
async def create_cfo_job(request: CFOJobRequest, x_auth_token: Optional[str] = Header(default=None)):
    user = get_current_user(x_auth_token)
    ensure_db_access(request.db_id, user["user_id"])

    job = create_job(user["user_id"], "cfo_report", {"db_id": request.db_id})
    asyncio.create_task(_run_cfo_job(job["job_id"], request.db_id, request.schema))
    return {"job_id": job["job_id"], "status": job["status"]}


@app.get("/jobs/{job_id}")
async def get_job_status(job_id: str, x_auth_token: Optional[str] = Header(default=None)):
    user = get_current_user(x_auth_token)
    job = jobs.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job["owner_user_id"] != user["user_id"]:
        raise HTTPException(status_code=403, detail="Access denied for this job")

    return {
        "job_id": job["job_id"],
        "type": job["type"],
        "status": job["status"],
        "result": job["result"],
        "error": job["error"],
        "created_at": job["created_at"],
        "updated_at": job["updated_at"],
    }


@app.get("/jobs")
async def list_jobs(x_auth_token: Optional[str] = Header(default=None)):
    user = get_current_user(x_auth_token)
    user_jobs = [
        {
            "job_id": job["job_id"],
            "type": job["type"],
            "status": job["status"],
            "created_at": job["created_at"],
            "updated_at": job["updated_at"],
        }
        for job in jobs.values()
        if job["owner_user_id"] == user["user_id"]
    ]
    user_jobs.sort(key=lambda item: item["created_at"], reverse=True)
    return {"jobs": user_jobs}
