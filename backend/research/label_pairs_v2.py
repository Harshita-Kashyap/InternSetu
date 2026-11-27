"""InternSetu v2 ground-truth labels. Deterministic rule script: no ML model, no embeddings, no LLM-chosen labels.
Eligibility: education level + mandatory skills (hard gate). Reference score uses the app weights
(skills .35, education .20, location .20, sector .25; role and stipend/duration 0).
Thresholds: 0.30/0.40/0.55 (recalibrated: v2 eligible scores have median 0.35, 90th pct 0.57, so the original 0.75 cut gave <1% label 3).
relevance_label_orig keeps the original 0.30/0.55/0.75 cuts for sensitivity checks.
Usage: python label_pairs_v2.py --engine <dir> --data <dir> --pairs pairs_v2.csv --out labels_v2.csv"""
import argparse, csv, json, sys
ap = argparse.ArgumentParser()
ap.add_argument("--engine", default="."); ap.add_argument("--data", default=".")
ap.add_argument("--pairs", default="pairs_v2.csv"); ap.add_argument("--out", default="labels_v2.csv")
a = ap.parse_args(); sys.path.insert(0, a.engine)
from engine.taxonomy import Taxonomy
from engine.tiers import classify
from engine.matching.scoring import score_pair
J = lambda n, k=None: (lambda d: d[k] if k else d)(json.load(open(f"{a.data}/internsetu_{n}_v2.json", encoding="utf-8")))
tax = Taxonomy(J("taxonomy")); C = {c["candidate_id"]: c for c in J("candidates", "candidates")}
I = {i["internship_id"]: i for i in J("internships", "internships")}
EDGES = (0.30, 0.40, 0.55)
lab = lambda x: sum(x >= e for e in EDGES)
rows = list(csv.DictReader(open(a.pairs, encoding="utf-8")))
H = ["pair_id", "candidate_id", "internship_id", "pair_type", "eligible", "tier_expected", "skills", "education",
     "location", "sector", "ref_score", "relevance_label", "relevance_label_orig", "label_reason", "label_method", "dataset_version", "needs_human_review"]
with open(a.out, "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f); w.writerow(H)
    for r in rows:
        c, i = C[r["candidate_id"]], I[r["internship_id"]]
        s = score_pair(c, i, tax); t = classify(c, i, tax)
        tier = "none" if t is None else ("eligible" if t[0] == "eligible" else "close_match")
        if s["eligible"]:
            reason = (f"Eligible. skills {s['skills_score']:.2f}, education {s['education_score']:.2f}, "
                      f"location {s['location_score']:.2f}, sector {s['interest_sector_score']:.2f} -> {s['match_score']:.2f}")
            review = (any(abs(s["match_score"] - e) <= 0.03 for e in EDGES)
                      or (s["skills_score"] >= 0.8 and s["location_score"] == 0) or len(c["skills"]) <= 1)
        else:
            reason = "Not eligible: " + s["eligibility_reason"]; review = False
        w.writerow([r["pair_id"], r["candidate_id"], r["internship_id"], r["pair_type"], str(s["eligible"]).lower(), tier,
                    round(s["skills_score"], 3), round(s["education_score"], 3), round(s["location_score"], 3),
                    round(s["interest_sector_score"], 3), s["match_score"], lab(s["match_score"]) if s["eligible"] else 0, s["relevance_label"] if s["eligible"] else 0,
                    reason, "rule_script_v2", "v2", str(review).lower()])
print("wrote", len(rows), "labels")
