import json
import time
from pathlib import Path

import pandas as pd
import plotly.express as px
import requests
import streamlit as st

API_URL = "http://localhost:8000"
ROOT = Path(__file__).resolve().parent.parent
CLEAN_PATH = ROOT / "data" / "clean_reports.csv"
CACHE_PATH = ROOT / "data" / "classified_reports.json"

N_REPORTS = 30

st.set_page_config(
    page_title="SafeReport AI — Dashboard",
    page_icon="📊",
    layout="wide",
)

st.title("📊 SafeReport AI — Tableau de bord des tendances")
st.caption(f"Analyse automatique de {N_REPORTS} rapports du dataset ASRS (NASA)")
st.divider()


@st.cache_data(show_spinner=False)
def load_clean() -> pd.DataFrame:
    return pd.read_csv(CLEAN_PATH)


def classify_all(texts: list[str]) -> list[dict]:
    """Classify reports one by one with a progress bar; cache results to disk."""
    flat = []
    progress = st.progress(0, text="Initialisation...")
    status = st.empty()

    for i, text in enumerate(texts):
        pct = i / len(texts)
        progress.progress(pct, text=f"Classification du rapport {i + 1} / {len(texts)}...")
        status.caption(f"🔄 {text[:80]}...")

        try:
            resp = requests.post(
                f"{API_URL}/classify",
                json={"text": text},
                timeout=60,
            )
            resp.raise_for_status()
            classification = resp.json()
            flat.append({"text_excerpt": text[:120], **classification})
        except requests.exceptions.ConnectionError:
            st.error("Backend inaccessible. Lancez `python -m uvicorn backend.main:app --reload`.")
            st.stop()
        except Exception as e:
            flat.append({"text_excerpt": text[:120], "error": str(e)})

        if i < len(texts) - 1:
            time.sleep(0.6)  # respect Mistral rate limit

    progress.progress(1.0, text="Terminé ✅")
    status.empty()

    CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(CACHE_PATH, "w", encoding="utf-8") as f:
        json.dump(flat, f, ensure_ascii=False, indent=2)

    return flat


def load_cache() -> list[dict]:
    with open(CACHE_PATH, encoding="utf-8") as f:
        return json.load(f)


# ── Load data ─────────────────────────────────────────────────────────────────
if not CLEAN_PATH.exists():
    st.error(f"Dataset introuvable : {CLEAN_PATH}. Lancez `python scripts/clean_data.py`.")
    st.stop()

df_clean = load_clean()

if CACHE_PATH.exists():
    records = load_cache()
else:
    st.info(f"Première utilisation : classification de {N_REPORTS} rapports via Mistral AI (environ 30 secondes)...")
    texts = df_clean["narrative"].dropna().head(N_REPORTS).tolist()
    records = classify_all(texts)

classified = pd.DataFrame([r for r in records if "error" not in r])
errors = [r for r in records if "error" in r]

if classified.empty:
    st.warning("Aucun rapport classifié correctement. Vérifiez votre clé API.")
    st.stop()

if errors:
    with st.expander(f"⚠️ {len(errors)} rapport(s) en erreur"):
        for e in errors:
            st.text(f"{e.get('text_excerpt', '')[:80]} → {e.get('error', '')}")

# ── KPIs ──────────────────────────────────────────────────────────────────────
k1, k2, k3, k4 = st.columns(4)
k1.metric("Rapports analysés", len(classified))
k2.metric("Catégories distinctes", classified["anomaly_category"].nunique())
high_count = int((classified["severity"] == "high").sum())
k3.metric("Haute sévérité 🔴", high_count)
k4.metric("Taux de succès", f"{len(classified)}/{len(records)}")

st.divider()

# ── Charts ────────────────────────────────────────────────────────────────────
col_left, col_right = st.columns(2)

with col_left:
    st.subheader("Répartition par catégorie d'anomalie")
    cat_counts = classified["anomaly_category"].value_counts().reset_index()
    cat_counts.columns = ["category", "count"]
    fig_bar = px.bar(
        cat_counts,
        x="count",
        y="category",
        orientation="h",
        color="category",
        color_discrete_sequence=px.colors.qualitative.Set2,
        labels={"count": "Nombre de rapports", "category": ""},
        text="count",
    )
    fig_bar.update_traces(textposition="outside")
    fig_bar.update_layout(showlegend=False, height=380)
    st.plotly_chart(fig_bar, use_container_width=True)

with col_right:
    st.subheader("Répartition par sévérité")
    sev_counts = classified["severity"].value_counts().reset_index()
    sev_counts.columns = ["severity", "count"]
    fig_pie = px.pie(
        sev_counts,
        names="severity",
        values="count",
        color="severity",
        color_discrete_map={"low": "#2ecc71", "medium": "#f39c12", "high": "#e74c3c"},
        hole=0.4,
    )
    fig_pie.update_layout(height=380)
    st.plotly_chart(fig_pie, use_container_width=True)

st.subheader("Phase de vol au moment de l'incident")
phase_counts = classified["phase_of_flight"].value_counts().reset_index()
phase_counts.columns = ["phase", "count"]
fig_phase = px.bar(
    phase_counts,
    x="phase",
    y="count",
    color="phase",
    color_discrete_sequence=px.colors.qualitative.Pastel,
    labels={"count": "Nombre de rapports", "phase": "Phase de vol"},
    text="count",
)
fig_phase.update_traces(textposition="outside")
fig_phase.update_layout(showlegend=False, height=320)
st.plotly_chart(fig_phase, use_container_width=True)

st.divider()

# ── Filterable table ──────────────────────────────────────────────────────────
st.subheader("Rapports classifiés")

f1, f2 = st.columns(2)
filter_cat = f1.multiselect(
    "Filtrer par catégorie",
    options=sorted(classified["anomaly_category"].unique()),
    default=sorted(classified["anomaly_category"].unique()),
)
filter_sev = f2.multiselect(
    "Filtrer par sévérité",
    options=sorted(classified["severity"].unique()),
    default=sorted(classified["severity"].unique()),
)

filtered = classified[
    classified["anomaly_category"].isin(filter_cat) & classified["severity"].isin(filter_sev)
]

display_cols = [
    c for c in ["text_excerpt", "anomaly_category", "severity", "phase_of_flight", "aircraft_type", "summary"]
    if c in filtered.columns
]
st.dataframe(filtered[display_cols], use_container_width=True, hide_index=True)
st.caption(f"{len(filtered)} rapport(s) affichés")

st.divider()
if st.button("🔄 Re-classifier depuis l'API (efface le cache)"):
    CACHE_PATH.unlink(missing_ok=True)
    st.cache_data.clear()
    st.rerun()
