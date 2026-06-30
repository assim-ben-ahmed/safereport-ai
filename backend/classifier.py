import json
import os
import time
from pathlib import Path

from dotenv import load_dotenv
from mistralai import Mistral

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

_client = None


def _get_client() -> Mistral:
    global _client
    if _client is None:
        api_key = os.getenv("MISTRAL_API_KEY")
        if not api_key:
            raise RuntimeError("MISTRAL_API_KEY not set. Check your .env file.")
        _client = Mistral(api_key=api_key)
    return _client


SYSTEM_PROMPT = """You are an expert aviation safety analyst. Given a raw aviation incident report narrative, extract structured information and return ONLY a valid JSON object — no markdown, no explanation, no extra text.

The JSON must have exactly these fields:

{
  "date": "<date string if mentioned, else null>",
  "phase_of_flight": "<one of: takeoff, climb, cruise, descent, landing, taxi, parked, unknown>",
  "aircraft_type": "<aircraft type/model if mentioned, else 'unknown'>",
  "anomaly_category": "<one of: bird_strike, runway_incursion, mechanical_failure, weather_related, human_error, communication_issue, fuel_issue, other>",
  "severity": "<one of: low, medium, high>",
  "confidence": "<one of: low, medium, high — how confident you are in your anomaly_category and severity assessment>",
  "keywords": ["<3 to 6 key terms from the report that best characterize the incident — short words or phrases>"],
  "summary": "<one-sentence summary in French>"
}

Severity guide:
- high: collision, injury, major structural damage, loss of control, near-miss with another aircraft, emergency declared
- medium: equipment malfunction, procedure deviation, minor damage, precautionary landing, go-around
- low: minor irregularity, no damage, precautionary measure only, contained quickly

Confidence guide:
- high: report clearly describes the incident type with unambiguous details
- medium: report is somewhat vague or the category is borderline
- low: report is very short, unclear, or the category is uncertain

Return ONLY the JSON object."""


def classify_report(text: str) -> dict:
    """Classify a single aviation safety report narrative using Mistral."""
    if not text or not text.strip():
        raise ValueError("Report text cannot be empty.")

    client = _get_client()

    # Retry up to 5 times with exponential backoff on rate-limit errors
    last_exc = None
    for attempt in range(5):
        try:
            response = client.chat.complete(
                model="mistral-large-latest",
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": f"Report:\n{text.strip()}"},
                ],
                temperature=0.0,
                max_tokens=600,
            )
            break  # success
        except Exception as e:
            last_exc = e
            err_str = str(e).lower()
            if "429" in str(e) or "rate_limit" in err_str or "rate limit" in err_str:
                wait = 5 * (2 ** attempt)  # 5, 10, 20, 40, 80 seconds
                time.sleep(wait)
            else:
                raise  # non-rate-limit error, fail immediately
    else:
        raise RuntimeError(f"Rate limit persists after 5 retries: {last_exc}")

    raw = response.choices[0].message.content.strip()

    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
        raw = raw.strip()

    try:
        result = json.loads(raw)
    except json.JSONDecodeError as e:
        raise ValueError(f"Model returned invalid JSON: {e}\nRaw: {raw}") from e

    expected_keys = {"date", "phase_of_flight", "aircraft_type", "anomaly_category",
                     "severity", "confidence", "keywords", "summary"}
    missing = expected_keys - result.keys()
    if missing:
        for k in missing:
            result[k] = None if k != "keywords" else []

    if not isinstance(result.get("keywords"), list):
        result["keywords"] = []

    return result
