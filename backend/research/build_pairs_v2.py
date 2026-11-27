"""InternSetu v2 pair generation. Seeded, deterministic. No labels, no semantic similarity.
Usage: python build_pairs_v2.py --engine <dir containing engine/> --data <dir with v2 json> --out pairs_v2.csv"""
import argparse, csv, json, random, sys, collections
ap = argparse.ArgumentParser()
ap.add_argument("--engine", default="."); ap.add_argument("--data", default=".")
ap.add_argument("--out", default="pairs_v2.csv"); ap.add_argument("--seed", type=int, default=42)
a = ap.parse_args(); sys.path.insert(0, a.engine)
from engine.taxonomy import Taxonomy
from engine.eligibility.eligibility import check_eligibility
J = lambda n, k=None: (lambda d: d[k] if k else d)(json.load(open(f"{a.data}/internsetu_{n}_v2.json", encoding="utf-8")))
tax = Taxonomy(J("taxonomy")); C = J("candidates", "candidates"); I = J("internships", "internships")
rng = random.Random(a.seed)
QUOTA = collections.OrderedDict(strong=4, relevant=5, weak=4, edu_mismatch=1, near_miss=2, mandatory_far=1,
                                location_mismatch=1, cross_domain=1, semantic_near=1)
FILL = ["strong", "relevant", "weak", "near_miss", "semantic_near", "cross_domain", "mandatory_far", "edu_mismatch", "location_mismatch"]

def loc_band(c, i):
    lp = c["location_preferences"]; h = lp["home_location"]; l = i["location"]
    if l == h or l in lp.get("preferred_locations", []): return 3
    if tax.city_state.get(l) == tax.city_state.get(h) and lp.get("willing_to_travel"): return 2
    return 1 if lp.get("willing_to_relocate") else 0

def strata(c, i):
    ok, _, miss = check_eligibility(c, i, tax)
    req = i["education_requirements"].get("education_level")
    edu_ok = req is None or tax.rank(c["education"]["education_level"]) >= tax.rank(req)
    sec = i["sector_id"] in c["preferences"]["preferred_sectors"]
    lb = loc_band(c, i); out = []
    if ok:
        if sec and lb >= 1: out.append("strong")
        elif sec or lb >= 2: out.append("relevant")
        else: out.append("weak")
        if lb == 0: out.append("location_mismatch")
    else:
        if not edu_ok: out.append("edu_mismatch")
        elif len(miss) <= 2: out.append("near_miss")
        else: out.append("mandatory_far")
        dom = {tax.role_domain.get(r) for r in c.get("preferred_roles", [])}
        if not sec and tax.role_domain.get(i["role_id"]) not in dom: out.append("cross_domain")
        shared = set(c["skills"]) & (set(i["mandatory_skills"]) | set(i["preferred_skills"]))
        if sec and shared: out.append("semantic_near")
    return out

usage = collections.Counter(); rows = []; seen = set()
for c in C:
    pools = collections.defaultdict(list)
    for i in I:
        for s in strata(c, i): pools[s].append(i["internship_id"])
    for p in pools.values(): rng.shuffle(p)
    chosen = []  # (iid, type)
    def take(stratum, n):
        pool = sorted((x for x in pools[stratum] if x not in {t[0] for t in chosen}), key=lambda x: usage[x])
        for x in pool[:n]: chosen.append((x, stratum)); usage[x] += 1
    for s, q in QUOTA.items(): take(s, q)
    for s in FILL:                      # back-fill shortfalls (thin pools, e.g. sparse profiles)
        if len(chosen) >= 20: break
        take(s, 20 - len(chosen))
    for iid, t in chosen[:20]:
        rows.append((c["candidate_id"], iid, t))
rng.shuffle(rows)
with open(a.out, "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f); w.writerow(["pair_id", "candidate_id", "internship_id", "pair_type"])
    for n, r in enumerate(rows, 1): w.writerow([f"PAIR2-{n:05d}", *r])
cnt = collections.Counter(r[2] for r in rows)
print(len(rows), "pairs;", "internships used:", len(usage)); [print(f"  {k:18s}{v}") for k, v in cnt.most_common()]
