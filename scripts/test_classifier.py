import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

import pandas as pd
from backend.classifier import classify_report

CLEAN_PATH = ROOT / "data" / "clean_reports.csv"
N_SAMPLES = 5


def main():
    if not CLEAN_PATH.exists():
        print(f"[ERROR] {CLEAN_PATH} not found. Run scripts/clean_data.py first.")
        sys.exit(1)

    df = pd.read_csv(CLEAN_PATH)
    samples = df["narrative"].dropna().head(N_SAMPLES).tolist()

    print(f"Testing classifier on {len(samples)} reports...\n{'=' * 60}\n")

    for i, text in enumerate(samples, 1):
        print(f"--- Report {i} ---")
        print(f"INPUT (first 200 chars): {text[:200]}...")
        try:
            result = classify_report(text)
            print("OUTPUT:")
            print(json.dumps(result, ensure_ascii=False, indent=2))
        except Exception as e:
            print(f"[ERROR] {e}")
        print()

    print("Done.")


if __name__ == "__main__":
    main()
