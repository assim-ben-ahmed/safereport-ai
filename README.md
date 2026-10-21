# SafeReport AI ✈️

> **LLM-powered classification of aviation safety reports**
> Built with Mistral AI · FastAPI · SQLite · vanilla JavaScript

[![Python](https://img.shields.io/badge/Python-3.10%2B-blue?logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.111%2B-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Mistral AI](https://img.shields.io/badge/Mistral_AI-large--latest-ff7000)](https://mistral.ai)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

<!-- TODO: screenshot/GIF of dashboard -->

---

## Overview

SafeReport AI is a full-stack web app that reads free-text aviation incident reports (NASA ASRS format) and classifies them in seconds using an LLM.

It is inspired by **CRESIA**, the safety-report system used by France's civil aviation authority (DGAC), and was built as a **portfolio project** to show an end-to-end NLP classification pipeline applied to a real business domain.

---

## Features

**Single-report analysis**
- Classifies anomaly category, severity, flight phase and aircraft type
- Generates a one-sentence summary (in French)
- Computes a **0–100 risk score** (severity × confidence)
- Highlights extracted keywords in the original text

**Batch processing**
- Drag-and-drop CSV import, parsed entirely in the browser (RFC 4180)
- Auto-detects the narrative column (`ASRS`, `Narrative`, `text`…)
- Live progress with row-by-row results
- Automatic retry on rate limits (5× with exponential backoff)
- Export of the enriched CSV

**Analytics dashboard**
- Animated KPIs and 4 Chart.js charts (categories, severity, flight phases, activity over time)
- Keyword cloud weighted by frequency

**History**
- Full-text search with term highlighting and quick filter chips (severity, bird strike…)
- Detail modal with a **Re-analyse** button
- Pagination and full CSV export

**UX:** skeleton loaders, toast notifications, input-quality meter, keyboard shortcuts, responsive dark theme.

---

## Tech stack

| Layer | Technology |
|-------|------------|
| **LLM** | [Mistral AI](https://mistral.ai/) `mistral-large-latest`, temperature 0, retry with backoff |
| **Backend** | Python 3.10+ · FastAPI · SQLite (stdlib) · Uvicorn |
| **Frontend** | HTML5 · CSS3 · vanilla JavaScript (ES2022) · Chart.js 4 |
| **Data** | NASA ASRS (Aviation Safety Reporting System), public data |

---

## Architecture

```
safereport-ai/
├── backend/
│   ├── main.py          # FastAPI: API routes + static SPA serving
│   ├── classifier.py    # Mistral AI call, JSON parsing, retry/backoff
│   ├── database.py      # SQLite CRUD: init, save, history, stats, export
│   └── requirements.txt
├── frontend/
│   ├── static/          # SPA with 4 tabs (Analyse · Batch · Dashboard · History)
│   │   ├── index.html
│   │   ├── style.css
│   │   ├── app.js       # fetch, Chart.js, RFC 4180 CSV parser
│   │   └── chart.umd.min.js  # local Chart.js (works offline)
│   └── app.py, dashboard.py  # alternative Streamlit UI
├── scripts/
│   ├── clean_data.py    # ASRS CSV cleaning (2 header rows, 126 columns)
│   └── test_classifier.py
├── .env.example
└── start.bat            # Windows launcher (waits for /api/health, then opens browser)
```

---

## Getting started

**Prerequisites:** Python 3.10+ and a free Mistral AI API key from [console.mistral.ai](https://console.mistral.ai/).

```bash
git clone https://github.com/assim-ben-ahmed/safereport-ai.git
cd safereport-ai

python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # macOS / Linux

pip install -r backend/requirements.txt

cp .env.example .env           # then set MISTRAL_API_KEY=your_key

python -m uvicorn backend.main:app --port 8080
```

On Windows you can also double-click **`start.bat`**. The app runs at **http://localhost:8080**.

---

## REST API

Interactive Swagger docs: **http://localhost:8080/api/docs**

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Server status |
| `POST` | `/api/classify` | Classify a report `{"text": "..."}` |
| `GET` | `/api/history` | Paginated history (search, category, severity, page) |
| `DELETE` | `/api/history/{id}` | Delete a report |
| `GET` | `/api/stats` | Aggregated stats + top keywords |
| `GET` | `/api/export` | CSV export of the full history |

Example `/api/classify` response:

```json
{
  "anomaly_category": "bird_strike",
  "severity": "high",
  "phase_of_flight": "takeoff",
  "aircraft_type": "Boeing 737",
  "confidence": "high",
  "keywords": ["bird strike", "engine", "V1", "flameout", "mayday"],
  "summary": "Impact d'oiseaux lors du décollage ayant entraîné la perte d'un moteur et un atterrissage d'urgence.",
  "date": null,
  "id": 42
}
```

---

## Keyboard shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl + Enter` | Analyse the report |
| `Alt + 1…4` | Switch tab (Analyse · Batch · Dashboard · History) |
| `?` | Show shortcut help |
| `Esc` | Close modal / overlay |

---

## Data

Demo reports come from the public [NASA ASRS](https://asrs.arc.nasa.gov/search/database.html) database of voluntary, anonymised incident reports. ASRS reports are de-identified at the source, so this repository contains no personal data.

---

## Author

**Assim Ben Ahmed**, AI & Data Science student at [aivancity Paris-Cachan](https://aivancity.ai/)

Looking for a 24-month alternance in Data Science / ML starting 2026.

---

## License

[MIT](LICENSE). Personal learning project, not affiliated with the DGAC, NASA or any government body.
