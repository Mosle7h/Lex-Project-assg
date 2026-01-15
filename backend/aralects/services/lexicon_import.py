from __future__ import annotations

import csv
import io
from dataclasses import dataclass
from typing import Any

from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from aralects.repositories.lexicon_root import RootRepository
from aralects.repositories.lexicon_lexeme import LexemeRepository
from aralects.repositories.lexicon_inflection import InflectionRepository



@dataclass
class ImportResult:
    roots_created: int
    lexemes_created: int
    inflections_created: int
    rows_processed: int


class LexiconImportService:
    def __init__(self, db: Session):
        self.db = db
        self.roots = LexiconRootRepository(db)
        self.lexemes = LexiconLexemeRepository(db)
        self.inflections = LexiconInflectionRepository(db)

    def import_maknuune_tsv(self, project_id: str, raw_bytes: bytes) -> dict[str, Any]:
        text = raw_bytes.decode("utf-8", errors="replace")
        f = io.StringIO(text)

        reader = csv.DictReader(f, delimiter="\t")
        required = {"ROOT", "LEMMA", "FORM", "ANALYSIS", "GLOSS"}
        if not reader.fieldnames:
            raise ValueError("TSV missing header row.")
        missing = required - set(reader.fieldnames)
        if missing:
            raise ValueError(f"Missing required columns: {sorted(missing)}")

        # Caches to avoid re-querying/creating duplicates
        root_cache: dict[str, Any] = {}          # ROOT -> Root model
        lexeme_cache: dict[tuple[str, str], Any] = {}  # (ROOT, LEMMA) -> Lexeme model

        roots_created = 0
        lexemes_created = 0
        inflections_created = 0
        rows_processed = 0

        try:
            for row in reader:
                rows_processed += 1

                root_key = (row.get("ROOT") or "").strip()
                lemma = (row.get("LEMMA") or "").strip()
                form = (row.get("FORM") or "").strip()
                analysis_raw = (row.get("ANALYSIS") or "").strip()
                gloss = (row.get("GLOSS") or "").strip()

                # Skip totally empty lines safely
                if not (root_key or lemma or form or analysis_raw or gloss):
                    continue

                if not root_key:
                    # You can either skip or raise — skipping is more robust for messy TSVs.
                    continue
                if not lemma:
                    continue

                # --- Root ---
                root = root_cache.get(root_key)
                if root is None:
                    # Prefer "get by identifier within project" if your schema supports it
                    root = self.roots.get_by_project_and_identifier(project_id, root_key)
                    if root is None:
                        root = self.roots.create(
                            project_id=project_id,
                            identifier=root_key,
                        )
                        roots_created += 1
                    root_cache[root_key] = root

                # --- Lexeme (grouped by ROOT + LEMMA) ---
                lexeme_key = (root_key, lemma)
                lexeme = lexeme_cache.get(lexeme_key)
                if lexeme is None:
                    lexeme = self.lexemes.get_by_root_and_lemma(root.id, lemma)
                    if lexeme is None:
                        lexeme = self.lexemes.create(
                            root_id=root.id,
                            lemma=lemma,
                            gloss=gloss or None,
                        )
                        lexemes_created += 1
                    else:
                        # Optional: update gloss if existing is empty
                        if gloss and not getattr(lexeme, "gloss", None):
                            self.lexemes.update(lexeme.id, {"gloss": gloss})
                    lexeme_cache[lexeme_key] = lexeme

                # --- ANALYSIS parsing ---
                pos, features = self._parse_analysis(analysis_raw)

                # --- Inflection (one per TSV row) ---
                if form:
                    self.inflections.create(
                        lexeme_id=lexeme.id,
                        form=form,
                        analysis=analysis_raw or None,
                        pos=pos,
                        features=features,
                    )
                    inflections_created += 1

            self.db.commit()

        except IntegrityError:
            self.db.rollback()
            raise
        except Exception:
            self.db.rollback()
            raise

        return {
            "roots_created": roots_created,
            "lexemes_created": lexemes_created,
            "inflections_created": inflections_created,
            "rows_processed": rows_processed,
        }

    def _parse_analysis(self, analysis: str) -> tuple[str | None, str | None]:
        s = (analysis or "").strip()
        if not s:
            return None, None
        if ":" not in s:
            return s, None
        pos, rest = s.split(":", 1)
        pos = pos.strip() or None
        features = rest.strip() or None
        return pos, features
