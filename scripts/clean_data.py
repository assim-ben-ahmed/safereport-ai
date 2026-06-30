import pandas as pd
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW_PATH = ROOT / "data" / "raw_reports.csv"
CLEAN_PATH = ROOT / "data" / "clean_reports.csv"

MIN_LENGTH = 50

# ASRS exports have 2 header rows: row 0 = category groups, row 1 = field names.
# The first "Narrative" column (Report 1) is what we want; there is a second
# duplicate "Narrative" column (Report 2) that pandas will rename to "Narrative.1".
NARRATIVE_COL = "Narrative"
DATE_COL = "Date"
AIRCRAFT_COL = "Make Model Name"  # first occurrence = Aircraft 1
ACN_COL = "ACN"


def clean_text(text: str) -> str:
    text = str(text)
    text = re.sub(r"[^\x20-\x7E\n]", " ", text)   # keep printable ASCII + newlines
    text = re.sub(r"[ \t]+", " ", text)             # collapse horizontal whitespace
    text = re.sub(r"\n{3,}", "\n\n", text)          # collapse excess blank lines
    return text.strip()


def main():
    if not RAW_PATH.exists():
        print(f"[ERROR] File not found: {RAW_PATH}")
        print("Place your ASRS export at data/raw_reports.csv before running.")
        sys.exit(1)

    # Skip the first row (category groups), use second row as column names.
    # mangle_dupe_cols renames duplicate "Narrative" -> "Narrative", "Narrative.1"
    df = pd.read_csv(
        RAW_PATH,
        skiprows=1,        # skip category-group row
        header=0,          # next row becomes column names
        encoding="utf-8",
        on_bad_lines="skip",
    )
    print(f"Loaded {len(df)} rows, {len(df.columns)} columns.")

    # Validate expected columns exist
    missing = [c for c in [NARRATIVE_COL, DATE_COL] if c not in df.columns]
    if missing:
        print(f"[ERROR] Expected columns not found: {missing}")
        print(f"Columns available: {list(df.columns[:30])} ...")
        sys.exit(1)

    # Build clean dataframe
    out = pd.DataFrame()
    out["narrative"] = df[NARRATIVE_COL]
    out["date"] = df[DATE_COL] if DATE_COL in df.columns else None
    out["aircraft_type"] = df[AIRCRAFT_COL] if AIRCRAFT_COL in df.columns else None
    out["acn"] = df[ACN_COL] if ACN_COL in df.columns else None

    # Clean narrative text
    out["narrative"] = out["narrative"].apply(clean_text)

    # Drop rows with empty / too-short narratives
    before = len(out)
    out = out[out["narrative"].str.len() >= MIN_LENGTH].reset_index(drop=True)
    print(f"Dropped {before - len(out)} rows with narrative < {MIN_LENGTH} chars.")

    # Drop duplicates on narrative text
    out = out.drop_duplicates(subset=["narrative"]).reset_index(drop=True)
    print(f"Final dataset: {len(out)} clean reports.")

    CLEAN_PATH.parent.mkdir(parents=True, exist_ok=True)
    out.to_csv(CLEAN_PATH, index=False, encoding="utf-8")
    print(f"Saved -> {CLEAN_PATH}")


if __name__ == "__main__":
    main()
