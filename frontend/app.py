import requests
import streamlit as st

API_URL = "http://localhost:8000"

SEVERITY_COLOR = {"low": "#2ecc71", "medium": "#f39c12", "high": "#e74c3c"}
SEVERITY_LABEL = {"low": "🟢 LOW", "medium": "🟡 MEDIUM", "high": "🔴 HIGH"}

CATEGORY_EMOJI = {
    "bird_strike": "🐦",
    "runway_incursion": "✈️",
    "mechanical_failure": "🔧",
    "weather_related": "⛈️",
    "human_error": "👤",
    "communication_issue": "📡",
    "fuel_issue": "⛽",
    "other": "❓",
}

EXAMPLES = [
    (
        "Bird strike on takeoff",
        "ON TAKEOFF ROLL AT APPROXIMATELY 80 KTS A LARGE BIRD STRUCK THE LEFT ENGINE WINDSHIELD. "
        "THE CREW DECLARED AN EMERGENCY AND RETURNED TO THE DEPARTURE AIRPORT. POST-FLIGHT INSPECTION "
        "REVEALED SIGNIFICANT DAMAGE TO THE NOSE CONE AND ENGINE INLET. PASSENGERS WERE EVACUATED "
        "VIA SLIDES. NO INJURIES REPORTED.",
    ),
    (
        "Runway incursion",
        "WHILE HOLDING SHORT OF RUNWAY 27L WAITING FOR CLEARANCE, TOWER INSTRUCTED US TO CROSS "
        "RUNWAY 27R. AS WE BEGAN TO CROSS, ANOTHER AIRCRAFT ON FINAL APPROACH TO 27R WAS APPROXIMATELY "
        "1 MILE OUT. WE IMMEDIATELY STOPPED AND HELD POSITION. THE ARRIVING AIRCRAFT EXECUTED A "
        "GO-AROUND. ATC ERROR CONFIRMED.",
    ),
    (
        "Engine failure during cruise",
        "APPROXIMATELY 2 HOURS INTO FLIGHT AT FL350, THE RIGHT ENGINE EXPERIENCED COMPRESSOR STALL "
        "FOLLOWED BY COMPLETE POWER LOSS. CREW EXECUTED ENGINE SHUTDOWN CHECKLIST AND DECLARED PAN PAN. "
        "AIRCRAFT DIVERTED TO NEAREST SUITABLE AIRPORT. SINGLE ENGINE APPROACH AND LANDING UNEVENTFUL. "
        "NO PASSENGER INJURIES. MAINTENANCE FOUND FOREIGN OBJECT DAMAGE IN ENGINE.",
    ),
]

st.set_page_config(
    page_title="SafeReport AI",
    page_icon="✈️",
    layout="wide",
)

st.title("✈️ SafeReport AI")
st.caption("Classification intelligente de comptes-rendus de sécurité aérienne — powered by Mistral AI")
st.divider()

# Example buttons — set session_state key then rerun so text_area picks it up
st.subheader("Exemples rapides")
cols = st.columns(3)
for i, (label, text) in enumerate(EXAMPLES):
    if cols[i].button(f"Exemple {i + 1}: {label}", use_container_width=True):
        st.session_state["report_text"] = text
        st.rerun()

# Text input — keyed so session_state controls its value
report_text = st.text_area(
    "Collez ici un rapport de sécurité aérienne (en anglais, style ASRS) :",
    value=st.session_state.get("report_text", ""),
    key="report_text",
    height=200,
    placeholder="ON TAKEOFF ROLL...",
)

analyze = st.button("Analyser", type="primary", use_container_width=True)

if analyze:
    if not report_text.strip():
        st.warning("Veuillez entrer un texte avant d'analyser.")
    else:
        with st.spinner("Analyse en cours via Mistral AI..."):
            try:
                resp = requests.post(
                    f"{API_URL}/classify",
                    json={"text": report_text},
                    timeout=60,
                )
                resp.raise_for_status()
                result = resp.json()
            except requests.exceptions.ConnectionError:
                st.error("Impossible de joindre le backend. Lancez `python -m uvicorn backend.main:app --reload` depuis la racine du projet.")
                st.stop()
            except requests.exceptions.Timeout:
                st.error("Le modèle IA a mis trop de temps à répondre. Réessayez dans quelques secondes.")
                st.stop()
            except requests.exceptions.HTTPError as e:
                st.error(f"Erreur API ({resp.status_code}) : {resp.json().get('detail', str(e))}")
                st.stop()
            except Exception as e:
                st.error(f"Erreur inattendue : {e}")
                st.stop()

        st.divider()
        st.subheader("Résultat de la classification")

        severity = result.get("severity", "unknown")
        category = result.get("anomaly_category", "unknown")
        phase = result.get("phase_of_flight", "unknown")
        aircraft = result.get("aircraft_type", "unknown")
        date = result.get("date")

        # Severity banner
        color = SEVERITY_COLOR.get(severity, "#95a5a6")
        label = SEVERITY_LABEL.get(severity, severity.upper())
        st.markdown(
            f"<div style='padding:12px 20px; border-radius:10px; background-color:{color}; "
            f"color:white; font-size:1.2rem; font-weight:bold; margin-bottom:16px;'>"
            f"Sévérité : {label}</div>",
            unsafe_allow_html=True,
        )

        # Metrics row
        col1, col2, col3, col4 = st.columns(4)
        col1.metric("Catégorie", f"{CATEGORY_EMOJI.get(category, '')} {category.replace('_', ' ').title()}")
        col2.metric("Phase de vol", phase.replace("_", " ").title())
        col3.metric("Type d'aéronef", aircraft if aircraft != "unknown" else "—")
        col4.metric("Date", date if date else "—")

        # French summary
        st.markdown(f"**Résumé :** {result.get('summary', 'N/A')}")

        with st.expander("Détails complets (JSON)"):
            st.json(result)
