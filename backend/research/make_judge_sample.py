import json,sys,random,argparse,pandas as pd
ap=argparse.ArgumentParser();ap.add_argument('--engine',default='.');ap.add_argument('--data',default='.');ap.add_argument('--labels',default='labels_v2.csv')
ap.add_argument('--per',type=int,default=60,help='eligible pairs per label 0-3; controls = per/2 close-match + per/2 ineligible');ap.add_argument('--chunk',type=int,default=50);a=ap.parse_args()
sys.path.insert(0,a.engine); from engine.taxonomy import Taxonomy
D=a.data+'/internsetu_%s_v2.json'; J=lambda n,k:json.load(open(D%n,encoding='utf-8'))[k]
tax=Taxonomy(json.load(open(D%'taxonomy',encoding='utf-8'))); C={c['candidate_id']:c for c in J('candidates','candidates')}; I={i['internship_id']:i for i in J('internships','internships')}
L=pd.read_csv(a.labels); rs=1; P=a.per
e=L[L.eligible]; parts=[e[e.relevance_label==k].sample(P,random_state=rs) for k in range(4)]
parts.append(L[L.tier_expected=='close_match'].sample(P//2,random_state=rs)); parts.append(L[L.tier_expected=='none'].sample(P//2,random_state=rs))
S=pd.concat(parts).sample(frac=1,random_state=rs).reset_index(drop=True); S['jid']=[f'J{n+1:03d}' for n in range(len(S))]
S.to_csv('judge_sample_key.csv',index=False)   # engine labels kept here, hidden from the judge
n=lambda m,ids:', '.join(m.get(x,x) for x in ids)
def line(r):
    c=C[r.candidate_id];i=I[r.internship_id];lp=c['location_preferences'];ed=c['education']
    trav='local only' if not lp['willing_to_travel'] and not lp['willing_to_relocate'] else ('will relocate' if lp['willing_to_relocate'] else 'will travel in state')
    return (f"{r.jid}|CAND {tax.edu_name[ed['education_level']]}"+(f"/{tax.field_name.get(ed['field_of_study'],'')}" if ed.get('field_of_study') else '')+
      f"; skills: {n(tax.skill_name,c['skills'])}; home {tax.city_name.get(lp['home_location'])} ({trav}); wants sectors: {n(tax.sector_name,c['preferences']['preferred_sectors'])}"
      f"|INT {i['title']} [{tax.sector_name[i['sector_id']]}] in {tax.city_name.get(i['location'])}; needs {tax.edu_name.get(i['education_requirements'].get('education_level'),'any')}"+
      (f"/{tax.field_name.get(i['education_requirements'].get('field_of_study'),'')}" if i['education_requirements'].get('field_of_study') else '')+
      f"; must: {n(tax.skill_name,i['mandatory_skills'])}; nice: {n(tax.skill_name,i['preferred_skills'])}")
ls=[line(r) for r in S.itertuples()]
for k in range(0,len(ls),a.chunk): open(f'judge_batch_{k//a.chunk+1:02d}.txt','w',encoding='utf-8').write('\n'.join(ls[k:k+a.chunk]))
print(len(S))