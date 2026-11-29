"""Writes parsed dataset rows into the database. Safe to run again (it replaces, never duplicates)."""
import csv
import json
import re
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
    have = {x.id: x for x in db.scalars(select(TaxonomyEntry))}
    for e in parsed["entries"]:
        existing = have.get(e["id"])
        if existing:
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


CHUNK = 250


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
    have = set(db.scalars(select(TaxonomyEntry.id).where(TaxonomyEntry.id.in_(list(rows)))).all())
    for e in db.scalars(select(TaxonomyEntry).where(TaxonomyEntry.id.in_(list(have)))):
        e.latitude, e.longitude = rows[e.id]
    db.commit()
    return len(have)


def load_cities(db: Session, path) -> dict:
    with open(path, encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    cities = list(db.scalars(select(TaxonomyEntry).where(TaxonomyEntry.type == "city")))
    by_name = {normalize_text(c.name): c for c in cities}
    synonyms = {(s.entry_id, s.normalized) for s in db.scalars(select(TaxonomySynonym))}
    for s in db.scalars(select(TaxonomySynonym).where(TaxonomySynonym.entry_id.in_([c.id for c in cities]))):
        by_name.setdefault(s.normalized, next(c for c in cities if c.id == s.entry_id))
    states = set(db.scalars(select(TaxonomyEntry.id).where(TaxonomyEntry.type == "state")))
    taken = {c.id for c in cities}
    created = updated = 0
    for r in rows:
        key = normalize_text(r["name"])
        entry = by_name.get(key)
        if entry is None:
            base = "LOC-CITY-" + re.sub(r"[^A-Z0-9]+", "", r["name"].upper())[:24]
            new_id, n = base, 2
            while new_id in taken:
                new_id, n = f"{base}{n}", n + 1
            parent = f"LOC-STATE-{r['state']}"
            entry = TaxonomyEntry(id=new_id, type="city", name=r["name"].strip(), parent_id=parent if parent in states else None)
            db.add(entry)
            taken.add(new_id)
            by_name[key] = entry
            created += 1
        else:
            updated += 1
        if entry.latitude is None and r.get("lat") and r.get("lng"):
            entry.latitude, entry.longitude = float(r["lat"]), float(r["lng"])
        db.flush()
        for alias in filter(None, (a.strip() for a in (r.get("aliases") or "").split("|"))):
            norm = normalize_text(alias)
            if norm and (entry.id, norm) not in synonyms:
                db.add(TaxonomySynonym(entry_id=entry.id, synonym=alias, normalized=norm))
                synonyms.add((entry.id, norm))
    db.commit()
    return {"created": created, "already_present": updated}
