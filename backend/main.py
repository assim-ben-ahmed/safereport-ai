import time
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

from backend.classifier import classify_report  # noqa: E402
from backend.database import (  # noqa: E402
    delete_report, export_csv, get_history, get_stats, init_db, save_report,
)

init_db()

STATIC_DIR = Path(__file__).resolve().parent.parent / "frontend" / "static"

app = FastAPI(title="SafeReport AI", version="2.0.0", docs_url="/api/docs")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Serve web frontend ────────────────────────────────────────────────────────

app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


@app.get("/", include_in_schema=False)
def serve_index():
    return FileResponse(str(STATIC_DIR / "index.html"))


# ── Health ────────────────────────────────────────────────────────────────────

@app.get("/api/health")
def health():
    return {"status": "ok", "version": "2.0.0"}


# Keep old route for backward compat with Streamlit apps
@app.get("/health")
def health_compat():
    return {"status": "ok"}


# ── Classification ────────────────────────────────────────────────────────────

class ReportRequest(BaseModel):
    text: str


class BatchRequest(BaseModel):
    texts: list[str]


@app.post("/api/classify")
def api_classify(req: ReportRequest):
    if not req.text or not req.text.strip():
        raise HTTPException(status_code=400, detail="Field 'text' must not be empty.")
    try:
        result = classify_report(req.text)
        report_id = save_report(req.text, result)
        result["id"] = report_id
        return result
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Classification failed: {e}")


# Keep old route for backward compat
@app.post("/classify")
def classify_compat(req: ReportRequest):
    return api_classify(req)


@app.post("/api/classify-batch")
def api_classify_batch(req: BatchRequest):
    if not req.texts:
        raise HTTPException(status_code=400, detail="Field 'texts' must not be empty.")
    results = []
    for i, text in enumerate(req.texts):
        if i > 0:
            time.sleep(1.5)
        try:
            result = classify_report(text)
            save_report(text, result)
            results.append({"text": text[:120], "classification": result})
        except Exception as e:
            results.append({"text": text[:120], "error": str(e)})
    return results


@app.post("/classify-batch")
def classify_batch_compat(req: BatchRequest):
    return api_classify_batch(req)


# ── History ───────────────────────────────────────────────────────────────────

@app.get("/api/history")
def api_history(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    search: str = Query(""),
    category: str = Query(""),
    severity: str = Query(""),
):
    return get_history(page=page, per_page=per_page,
                       search=search, category=category, severity=severity)


@app.delete("/api/history/{report_id}")
def api_delete(report_id: int):
    delete_report(report_id)
    return {"deleted": report_id}


# ── Stats ─────────────────────────────────────────────────────────────────────

@app.get("/api/stats")
def api_stats():
    return get_stats()


# ── Export ────────────────────────────────────────────────────────────────────

@app.get("/api/export", response_class=PlainTextResponse)
def api_export():
    csv_data = export_csv()
    return PlainTextResponse(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=safereport_history.csv"},
    )
