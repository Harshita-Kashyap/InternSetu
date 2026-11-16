"""Writes parsed dataset rows into the database. Safe to run again (it replaces, never duplicates)."""
import csv
import json
from pathlib import Path

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.text import normalize_text
from app.models import (
    CandidateLink, CandidateProfile, Internship, InternshipSkill,
    TaxonomyEntry, TaxonomySynonym,
)
from app.models.internship import MANDATORY, PREFERRED
from app.services import dataset_parse as parse


def _read_json(path) -> dict:
    return json.loads(Path(path).read_text(encoding="utf-8"))


def load_taxonomy(db: Session, path) -> dict:
    parsed = parse.parse_taxonomy(_read_json(path))
    have = {x.id: x for x in db.scalars(select(TaxonomyEntry))}   # one query instead of one per entry
    for e in parsed["entries"]:
        existing = have.get(e["id"])
        if existing:  # keep coordinates already loaded
            for k in ("type", "name", "parent_id", "order_rank"):
                setattr(existing, k, e[k])
        else:
            db.add(TaxonomyEntry(**e))
    db.flush()
    ids = [e["id"] for e in parsed["entries"]]
    for i in range(0, len(ids), 500):
        db.execute(delete(TaxonomySynonym).where(TaxonomySynonym.entry_id.in_(ids[i:i + 500])))
    seen = set()
    for entry_id, alias in parsed["synonyms"]:
        norm = normalize_text(alias)
        if norm and (entry_id, norm) not in seen:
            seen.add((entry_id, norm))
            db.add(TaxonomySynonym(entry_id=entry_id, synonym=alias, normalized=norm))
    db.commit()
    return {"entries": len(parsed["entries"]), "synonyms": len(seen)}


CHUNK = 250   # rows per transaction: few round trips, and a dropped connection only loses one chunk


def _retry(db: Session, fn, tries: int = 4):
    """Run one chunk. If the connection drops (slow or unstable network), roll back and try that chunk again."""
    import time
    from sqlalchemy.exc import DBAPIError, OperationalError
    for attempt in range(1, tries + 1):
        try:
            return fn()
        except (OperationalError, DBAPIError) as e:
            db.rollback()
            if attempt == tries:
                raise
            print(f"  connection problem ({type(e).__name__}); retrying chunk {attempt}/{tries - 1} ...")
            time.sleep(2 * attempt)


def load_internships(db: Session, path) -> int:
    """Replace by external_id, chunk by chunk (safe to run again, and to resume after an error)."""
    rows = parse.parse_internships(_read_json(path))
    for i in range(0, len(rows), CHUNK):
        part = [dict(r) for r in rows[i:i + CHUNK]]

        def work(part=part):
            ext = [r["external_id"] for r in part]
            old_ids = select(Internship.id).where(Internship.external_id.in_(ext))
            db.execute(delete(InternshipSkill).where(InternshipSkill.internship_id.in_(old_ids)))
            db.execute(delete(Internship).where(Internship.external_id.in_(ext)))
            items = []
            for r in part:
                mandatory, preferred = r.pop("mandatory"), r.pop("preferred")
                item = Internship(**r, is_synthetic=True, is_active=True)
                item.skills = [InternshipSkill(skill_id=sid, kind=MANDATORY) for sid in mandatory] + [
                    InternshipSkill(skill_id=sid, kind=PREFERRED) for sid in preferred if sid not in mandatory
                ]
                items.append(item)
            db.add_all(items)
            db.commit()

        _retry(db, work)
        print(f"  internships {min(i + CHUNK, len(rows))}/{len(rows)}")
    return len(rows)


def load_candidates(db: Session, path) -> int:
    rows = parse.parse_candidates(_read_json(path))
    for i in range(0, len(rows), CHUNK):
        part = [dict(r) for r in rows[i:i + CHUNK]]

        def work(part=part):
            ext = [r["external_id"] for r in part]
            old_ids = select(CandidateProfile.id).where(CandidateProfile.external_id.in_(ext))
            db.execute(delete(CandidateLink).where(CandidateLink.profile_id.in_(old_ids)))
            db.execute(delete(CandidateProfile).where(CandidateProfile.external_id.in_(ext)))
            items = []
            for r in part:
                links = r.pop("links")
                p = CandidateProfile(**r, is_synthetic=True, status="complete")
                p.links = [CandidateLink(entry_id=eid, kind=kind) for kind, eid in links]
                items.append(p)
            db.add_all(items)
            db.commit()

        _retry(db, work)
        print(f"  candidates {min(i + CHUNK, len(rows))}/{len(rows)}")
    return len(rows)


def load_coordinates_csv(db: Session, path) -> int:
    with open(path, encoding="utf-8", newline="") as f:
        rows = {r["id"]: (float(r["lat"]), float(r["lng"])) for r in csv.DictReader(f) if r.get("lat") and r.get("lng")}
    have = set(db.scalars(select(TaxonomyEntry.id).where(TaxonomyEntry.id.in_(list(rows)))).all())   # one query, not one per city
    for e in db.scalars(select(TaxonomyEntry).where(TaxonomyEntry.id.in_(list(have)))):
        e.latitude, e.longitude = rows[e.id]
    db.commit()
    return len(have)

