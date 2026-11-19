"""Precision@5 and NDCG@5 against rule-based reference labels.   Run:  python -m app.scripts.relevance_eval [--n 200]

Plain words:
1. For each candidate we label EVERY internship 0-3 with a fixed rubric (below). No AI, so it is repeatable.
   The rubric uses its own weights (not the engine's) and is a gate first: if education or a mandatory skill is not met -> 0.
2. We take the engine's top 5 and score them against those labels:
   Precision@5 = share of the top 5 with label >= 2 ;  NDCG@5 = how close the order is to the best possible order.
3. A random top-5 is scored the same way as a baseline, so the numbers have something to be compared with.
Labels are "reference labels" from a rule, not human judgement. Use --export to get pairs a teammate can check by hand.
"""
import argparse
import csv
import json
import math
import random
import sys
from statistics import mean

from app.engine.taxonomy import Taxonomy
from app.scripts.audit_dataset import DATA, load
from app.scripts.evaluate_engine import K, _run

W = {"skills": .30, "education": .25, "location": .20, "sector": .15, "role": .05, "pref": .05}
CUTS = (0.30, 0.55, 0.75)          # score -> label 1, 2, 3
BORDER = 0.03                      # within this of a cut -> needs human review


def _coords(dataset):
    with open(DATA / dataset / f"locations_coordinates_{dataset}.csv", encoding="utf-8-sig") as f:
        return {r["id"]: (float(r["lat"]), float(r["lng"])) for r in csv.DictReader(f)}


def _km(a, b):
    if not a or not b:
        return 500.0
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    h = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(b[1] - a[1]) / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


def label(c, i, tax, xy, role_domain):
    """-> (eligible, score, label, needs_review)"""
    need, have = tax.rank(i["education_requirements"]["education_level"]), tax.rank(c["education"]["education_level"])
    skills = set(c["skills"])
    if have < need or not set(i["mandatory_skills"]) <= skills:
        return False, 0.0, 0, False                     # gate: nothing can make up for a failed mandatory condition
    pref = i["preferred_skills"]
    s_skill = 0.6 + 0.4 * (sum(s in skills for s in pref) / len(pref) if pref else 1)
    s_edu = {0: 1.0, 1: 0.8}.get(have - need, 0.6)
    lp = c["location_preferences"]
    d = _km(xy.get(lp["home_location"]), xy.get(i["location"]))
    s_loc = 1.0 if (i["location"] in lp["preferred_locations"] or d <= 50) else 0.7 if d <= 300 else 0.4 if d <= 800 else 0.1
    if lp.get("willing_to_relocate"):
        s_loc = max(s_loc, 0.6)
    elif lp.get("willing_to_travel"):
        s_loc = max(s_loc, 0.4)
    s_sec = 1.0 if i["sector_id"] in c["preferences"]["preferred_sectors"] else 0.0
    roles = c["preferred_roles"]
    s_role = 1.0 if i["role_id"] in roles else 0.5 if role_domain.get(i["role_id"]) in {role_domain.get(r) for r in roles} else 0.0
    s_pref = 1.0 if i["duration"] == c["preferences"]["duration_preference"] else 0.5
    score = sum(W[k] * v for k, v in zip(W, (s_skill, s_edu, s_loc, s_sec, s_role, s_pref)))
    lab = sum(score >= x for x in CUTS)
    return True, round(score, 3), lab, any(abs(score - x) <= BORDER for x in CUTS)


def ndcg(grades, ideal):
    dcg = lambda g: sum((2 ** x - 1) / math.log2(r + 2) for r, x in enumerate(g[:K]))
    best = dcg(sorted(ideal, reverse=True))
    return dcg(grades) / best if best else None


def run(dataset="v2", n=200, seed=7, export=None):
    t, internships, cands = load(dataset)
    tax, xy = Taxonomy(t), _coords(dataset)
    role_domain = {r["id"]: r["domain"] for r in t["roles"]}
    by_id = {i["internship_id"]: i for i in internships}
    random.Random(seed).shuffle(cands)
    cands = cands[:n]
    picks = _run(cands, by_id, tax)
    rng, P, N, RP, RN, rows = random.Random(seed), [], [], [], [], []
    for c in cands:
        lab = {i["internship_id"]: label(c, i, tax, xy, role_domain) for i in internships}
        ideal = [v[2] for v in lab.values()]
        eng = [lab[p[0]][2] for p in picks[c["candidate_id"]]]
        rnd = [lab[x["internship_id"]][2] for x in rng.sample(internships, K)]
        if len(eng) < K or max(ideal) == 0:
            continue                                     # nothing relevant exists for this candidate: skip
        P.append(sum(g >= 2 for g in eng) / K); RP.append(sum(g >= 2 for g in rnd) / K)
        N.append(ndcg(eng, ideal)); RN.append(ndcg(rnd, ideal))
        if export:                                       # 3 engine picks + 1 high + 1 zero pair per candidate for hand-checking
            ids = [p[0] for p in picks[c["candidate_id"]][:3]] + [rng.choice([k for k, v in lab.items() if v[2] >= 2] or list(lab))] + [rng.choice(list(lab))]
            rows += [{"candidate_id": c["candidate_id"], "internship_id": k, "eligible": lab[k][0], "score": lab[k][1], "rule_label": lab[k][2],
                      "needs_human_review": lab[k][3], "human_label": ""} for k in dict.fromkeys(ids)]
    if export:
        with open(export, "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
    return {"dataset": dataset, "candidates_evaluated": len(P), "k": K, "relevant_means": "label >= 2",
            "engine": {"precision@5": round(mean(P), 3), "ndcg@5": round(mean(N), 3)},
            "random_baseline": {"precision@5": round(mean(RP), 3), "ndcg@5": round(mean(RN), 3)}}


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--dataset", default="v2", choices=["v1", "v2"])
    ap.add_argument("--n", type=int, default=200, help="candidates to evaluate (700 = all, slower)")
    ap.add_argument("--export", help="write a CSV of pairs for a teammate to check by hand")
    ap.add_argument("--json", help="also write the result to this file")
    a = ap.parse_args(argv)
    res = run(a.dataset, a.n, export=a.export)
    if a.json:
        json.dump(res, open(a.json, "w", encoding="utf-8"), indent=2)
    print(json.dumps(res, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
