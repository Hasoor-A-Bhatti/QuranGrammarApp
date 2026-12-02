#!/usr/bin/env python3
"""
Fetch complete English verse translations AND word-by-word English glosses &
transliterations for all 114 chapters (6,236 base verses) from Quran.com / QDC API.

Outputs:
  data/source/quran-translations-en.json
"""

from __future__ import annotations

import concurrent.futures
import html
import json
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_PATH = ROOT / "data" / "source" / "quran-translations-en.json"

# Translation 131 = Dr. Mustafa Khattab (The Clear Quran), fallback 20 = Saheeh International
TRANSLATION_ID = 20
API_URL = (
    "https://api.qurancdn.com/api/qdc/verses/by_chapter/{chapter}"
    "?words=true&translations={translation_id}"
    "&word_fields=text_uthmani&per_page=50&page={page}"
)

SUP_TAG_RE = re.compile(r"<sup[^>]*>.*?</sup>", re.IGNORECASE | re.DOTALL)
HTML_TAG_RE = re.compile(r"<[^>]+>")
WS_RE = re.compile(r"\s+")


def clean_translation_text(raw: str) -> str:
    if not raw:
        return ""
    cleaned = SUP_TAG_RE.sub("", raw)
    cleaned = HTML_TAG_RE.sub("", cleaned)
    cleaned = html.unescape(cleaned)
    cleaned = WS_RE.sub(" ", cleaned).strip()
    return cleaned


def fetch_page(chapter: int, page: int) -> dict:
    url = API_URL.format(chapter=chapter, translation_id=TRANSLATION_ID, page=page)
    req = urllib.request.Request(url, headers={"User-Agent": "QawaidQuranGrammar/1.0"})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=25) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except Exception:
            if attempt == 3:
                raise
    raise RuntimeError(f"Failed fetching chapter {chapter} page {page}")


def fetch_chapter(chapter: int) -> tuple[int, dict]:
    page = 1
    verses_out: dict[str, dict] = {}
    while True:
        payload = fetch_page(chapter, page)
        verses = payload.get("verses") or []
        for v in verses:
            vkey = v["verse_key"]
            translations = v.get("translations") or []
            full_en = clean_translation_text(translations[0].get("text", "")) if translations else ""

            words_en: list[str] = []
            words_tr: list[str] = []
            for w in v.get("words") or []:
                if w.get("char_type_name") != "word":
                    continue
                t_obj = w.get("translation") or {}
                tr_obj = w.get("transliteration") or {}
                words_en.append(clean_translation_text(t_obj.get("text") or ""))
                words_tr.append(clean_translation_text(tr_obj.get("text") or ""))

            verses_out[vkey] = {
                "en": full_en,
                "w": words_en,
                "tr": words_tr,
            }

        pagination = payload.get("pagination") or {}
        next_page = pagination.get("next_page")
        if not next_page:
            break
        page = int(next_page)

    return chapter, verses_out


def main() -> int:
    print("Fetching English verse + word-by-word translations for chapters 1..114...")
    all_chapters: dict[int, dict] = {}

    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        futs = [pool.submit(fetch_chapter, ch) for ch in range(1, 115)]
        done = 0
        for fut in concurrent.futures.as_completed(futs):
            ch, vmap = fut.result()
            all_chapters[ch] = vmap
            done += 1
            if done % 20 == 0 or done == 114:
                print(f"  Fetched {done}/114 chapters...")

    ordered: dict[str, dict] = {}
    total_verses = 0
    total_words = 0
    missing_full = 0

    for ch in range(1, 115):
        vmap = all_chapters[ch]
        ordered[str(ch)] = vmap
        for vdata in vmap.values():
            total_verses += 1
            total_words += len(vdata["w"])
            if not vdata["en"]:
                missing_full += 1

    assert total_verses == 6236, f"Expected 6236 verses, got {total_verses}"

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(
        json.dumps(
            {
                "translationSource": "Saheeh International (Full Verse) + Quran.com Word-by-Word English",
                "chapters": ordered,
            },
            ensure_ascii=False,
            separators=(",", ":"),
        ),
        encoding="utf-8",
    )
    print(
        f"Saved {OUT_PATH}: {len(ordered)} chapters, {total_verses} verses, "
        f"{total_words:,} word glosses (missing full translations: {missing_full})."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
