import csv
import io
import json
import sqlite3
from datetime import datetime
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / "data" / "safereport.db"


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with get_conn() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS reports (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at      TEXT NOT NULL,
                full_text       TEXT NOT NULL,
                text_excerpt    TEXT NOT NULL,
                anomaly_category TEXT,
                severity        TEXT,
                phase_of_flight TEXT,
                aircraft_type   TEXT,
                date_in_report  TEXT,
                confidence      TEXT,
                keywords        TEXT,
                summary         TEXT
            )
        """)


def save_report(full_text: str, classification: dict) -> int:
    with get_conn() as conn:
        cur = conn.execute("""
            INSERT INTO reports
              (created_at, full_text, text_excerpt, anomaly_category, severity,
               phase_of_flight, aircraft_type, date_in_report, confidence, keywords, summary)
            VALUES (?,?,?,?,?,?,?,?,?,?,?)
        """, (
            datetime.utcnow().isoformat(),
            full_text,
            full_text[:150],
            classification.get("anomaly_category"),
            classification.get("severity"),
            classification.get("phase_of_flight"),
            classification.get("aircraft_type"),
            classification.get("date"),
            classification.get("confidence"),
            json.dumps(classification.get("keywords", [])),
            classification.get("summary"),
        ))
        return cur.lastrowid


def get_history(page: int = 1, per_page: int = 20,
                search: str = "", category: str = "", severity: str = "") -> dict:
    offset = (page - 1) * per_page
    filters, params = [], []

    if search:
        filters.append("(full_text LIKE ? OR summary LIKE ?)")
        params += [f"%{search}%", f"%{search}%"]
    if category:
        filters.append("anomaly_category = ?")
        params.append(category)
    if severity:
        filters.append("severity = ?")
        params.append(severity)

    where = f"WHERE {' AND '.join(filters)}" if filters else ""

    with get_conn() as conn:
        total = conn.execute(f"SELECT COUNT(*) FROM reports {where}", params).fetchone()[0]
        rows = conn.execute(
            f"SELECT * FROM reports {where} ORDER BY created_at DESC LIMIT ? OFFSET ?",
            params + [per_page, offset],
        ).fetchall()

    items = []
    for r in rows:
        d = dict(r)
        try:
            d["keywords"] = json.loads(d["keywords"] or "[]")
        except Exception:
            d["keywords"] = []
        items.append(d)

    return {"total": total, "page": page, "per_page": per_page, "items": items}


def get_stats() -> dict:
    with get_conn() as conn:
        total = conn.execute("SELECT COUNT(*) FROM reports").fetchone()[0]
        by_cat   = dict(conn.execute("SELECT anomaly_category, COUNT(*) FROM reports GROUP BY anomaly_category").fetchall())
        by_sev   = dict(conn.execute("SELECT severity, COUNT(*) FROM reports GROUP BY severity").fetchall())
        by_phase = dict(conn.execute("SELECT phase_of_flight, COUNT(*) FROM reports GROUP BY phase_of_flight").fetchall())
        by_day   = conn.execute(
            "SELECT substr(created_at,1,10) day, COUNT(*) cnt FROM reports GROUP BY day ORDER BY day DESC LIMIT 30"
        ).fetchall()
        kw_rows  = conn.execute("SELECT keywords FROM reports WHERE keywords IS NOT NULL").fetchall()

    # Aggregate keyword frequency across all reports
    kw_freq: dict[str, int] = {}
    for row in kw_rows:
        try:
            kws = json.loads(row[0] or "[]")
            for kw in kws:
                kw = kw.strip().lower()
                if kw:
                    kw_freq[kw] = kw_freq.get(kw, 0) + 1
        except Exception:
            pass
    top_keywords = dict(sorted(kw_freq.items(), key=lambda x: x[1], reverse=True)[:40])

    return {
        "total": total,
        "by_category": by_cat,
        "by_severity": by_sev,
        "by_phase": by_phase,
        "by_day": [{"day": r[0], "count": r[1]} for r in by_day],
        "top_keywords": top_keywords,
    }


def delete_report(report_id: int):
    with get_conn() as conn:
        conn.execute("DELETE FROM reports WHERE id = ?", (report_id,))


def export_csv() -> str:
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM reports ORDER BY created_at DESC").fetchall()
    if not rows:
        return ""
    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=dict(rows[0]).keys())
    writer.writeheader()
    writer.writerows([dict(r) for r in rows])
    return output.getvalue()
