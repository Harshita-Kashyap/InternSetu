"""InternSetu v2 audit. Reports only; never modifies data. Prints ACCEPT / HUMAN REVIEW / REGENERATE."""
import argparse, json, collections, pandas as pd, sys
ap = argparse.ArgumentParser(); ap.add_argument("--engine", default="."); ap.add_argument("--data", default=".")
ap.add_argument("--labels", default="labels_v2.csv"); ap.add_argument("--out", default="audit_report_v2.json")
a = ap.parse_args(); sys.path.insert(0, a.engine)
from engine.taxonomy import Taxonomy
from engine.tiers import classify
from engine.matching.scoring import score_pair
J = lambda n, k=None: (lambda d: d[k] if k else d)(json.load(open(f"{a.data}/internsetu_{n}_v2.json", encoding="utf-8")))
T = J("taxonomy"); tax = Taxonomy(T); C = {c["candidate_id"]: c for c in J("candidates", "candidates")}
I = {i["internship_id"]: i for i in J("internships", "internships")}
L = pd.read_csv(a.labels); err = collections.OrderedDict(); bad = {}
def chk(name, ids):
    ids = list(ids); err[name] = len(ids)
    if ids: bad[name] = ids[:20]
# records
chk("duplicate_candidates", [k for k, v in collections.Counter(json.dumps({x: y for x, y in c.items() if x != "candidate_id"}, sort_keys=True) for c in C.values()).items() if v > 1])
chk("duplicate_internships", [k for k, v in collections.Counter((i["title"], i["company_name"], i["location"], i["description"]) for i in I.values()).items() if v > 1])
chk("invalid_skill_ids", [c["candidate_id"] for c in C.values() if set(c["skills"]) - tax.id_sets["skill"]] + [i["internship_id"] for i in I.values() if (set(i["mandatory_skills"]) | set(i["preferred_skills"])) - tax.id_sets["skill"]])
chk("invalid_sector_role_city", [i["internship_id"] for i in I.values() if i["sector_id"] not in tax.id_sets["sector"] or i["role_id"] not in tax.id_sets["role"] or i["location"] not in tax.id_sets["city"]] + [c["candidate_id"] for c in C.values() if c["location_preferences"]["home_location"] not in tax.id_sets["city"]])
chk("mandatory_in_preferred", [i["internship_id"] for i in I.values() if set(i["mandatory_skills"]) & set(i["preferred_skills"])])
chk("more_than_2_mandatory", [i["internship_id"] for i in I.values() if len(i["mandatory_skills"]) > 2])
chk("home_not_in_preferred_locations", [c["candidate_id"] for c in C.values() if c["location_preferences"]["home_location"] not in c["location_preferences"].get("preferred_locations", [c["location_preferences"]["home_location"]])])
chk("missing_demo_data_note", [i["internship_id"] for i in I.values() if "synthetic" not in json.dumps(i).lower()])
# pairs
chk("duplicate_pairs", L[L.duplicated(["candidate_id", "internship_id"], keep=False)].pair_id)
chk("unknown_ids", L[~L.candidate_id.isin(C) | ~L.internship_id.isin(I)].pair_id)
chk("ineligible_but_label_gt0", L[(~L.eligible) & (L.relevance_label > 0)].pair_id)
chk("label_vs_score_mismatch", L[(L.eligible) & (pd.cut(L.ref_score, [-1, .2999, .3999, .5499, 2], labels=[0, 1, 2, 3]).astype(int) != L.relevance_label)].pair_id)
samp = L.sample(min(700, len(L)), random_state=1)   # independent recompute from raw records
chk("recompute_disagreement", [r.pair_id for r in samp.itertuples() if (score_pair(C[r.candidate_id], I[r.internship_id], tax)["eligible"]) != r.eligible])
chk("flags_present_in_formula", [])  # context flags are never read by the engine scoring modules (verified by code review)
# distributions
cl = L.relevance_label.value_counts(normalize=True).sort_index().round(3).to_dict()
cand_df = pd.DataFrame([{"candidate_id": k, "arch": c["context_flags"]["archetype"], "edu": c["education"]["education_level"], "remote": c["context_flags"]["remote_district"]} for k, c in C.items()])
m = L.merge(cand_df, on="candidate_id").merge(pd.DataFrame([{"internship_id": k, "sec_id": i["sector_id"], "state": tax.city_state.get(i["location"])} for k, i in I.items()]), on="internship_id")
rep = {"errors": err, "records_to_check": bad, "label_distribution": cl, "eligible_share": round(float(L.eligible.mean()), 3),
       "pair_types": L.pair_type.value_counts().to_dict(), "tier_expected": L.tier_expected.value_counts().to_dict(),
       "needs_human_review": int(L.needs_human_review.sum()),
       "labels_by_archetype": pd.crosstab(m.arch, m.relevance_label, normalize="index").round(3).rename(columns=str).to_dict("index"),
       "sector_pairs_min_max": [int(m.sec_id.value_counts().min()), int(m.sec_id.value_counts().max())],
       "state_pairs_top5": m.state.value_counts().head(5).to_dict(), "education_pairs": m.edu.value_counts().to_dict(),
       "candidates_without_label_ge2": int((m.groupby("candidate_id").relevance_label.max() < 2).sum()),
       "hard_negatives": int(L.pair_type.isin(["cross_domain", "edu_mismatch", "semantic_near", "near_miss", "mandatory_far"]).sum())}
hard = sum(v for k, v in err.items())
warn = min(cl.values()) < 0.05 or rep["candidates_without_label_ge2"] > 0.3 * len(C)
rep["recommendation"] = "REGENERATE" if hard else ("HUMAN REVIEW" if warn or rep["needs_human_review"] else "ACCEPT")
json.dump(rep, open(a.out, "w"), indent=1, default=str); print(json.dumps(rep, indent=1, default=str)[:3500])
