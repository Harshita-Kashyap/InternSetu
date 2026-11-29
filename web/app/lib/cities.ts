export const MORE_CITIES = ["Agra","Ahmedabad","Ajmer","Aligarh","Allahabad (Prayagraj)","Amravati","Amritsar","Asansol","Aurangabad","Bareilly","Belagavi","Bengaluru","Bhavnagar","Bhilai","Bhopal","Bhubaneswar","Bikaner","Bilaspur","Chandigarh","Chennai","Coimbatore","Cuttack","Dehradun","Delhi","Dhanbad","Durgapur","Erode","Faridabad","Gandhinagar","Ghaziabad","Gorakhpur","Guntur","Gurugram","Guwahati","Gwalior","Hubballi","Hyderabad","Imphal","Indore","Jabalpur","Jaipur","Jalandhar","Jammu","Jamnagar","Jamshedpur","Jodhpur","Kanpur","Kochi","Kolhapur","Kolkata","Kota","Kozhikode","Lucknow","Ludhiana","Madurai","Mangaluru","Meerut","Moradabad","Mumbai","Mysuru","Nagpur","Nashik","Navi Mumbai","Noida","Panaji","Patna","Pune","Raipur","Rajkot","Ranchi","Rourkela","Salem","Shillong","Shimla","Siliguri","Solapur","Srinagar","Surat","Thane","Thiruvananthapuram","Thrissur","Tiruchirappalli","Tirupati","Udaipur","Ujjain","Vadodara","Varanasi","Vijayawada","Visakhapatnam","Warangal"];
export const CITY_ALIASES: Record<string, string> = { bombay: "Mumbai", bangalore: "Bengaluru", gurgaon: "Gurugram", calcutta: "Kolkata", madras: "Chennai", poona: "Pune", allahabad: "Allahabad (Prayagraj)", prayagraj: "Allahabad (Prayagraj)", trivandrum: "Thiruvananthapuram", cochin: "Kochi", mysore: "Mysuru", baroda: "Vadodara", vizag: "Visakhapatnam", benares: "Varanasi", banaras: "Varanasi", trichy: "Tiruchirappalli", belgaum: "Belagavi", mangalore: "Mangaluru", panjim: "Panaji", hubli: "Hubballi", simla: "Shimla", pondicherry: "Puducherry" };

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").trim();
export function suggestCities(q: string, pool: string[], limit = 8): string[] {
  const t = norm(q); if (!t) return pool.slice(0, limit);
  const rank = (n: string) => { const x = norm(n); return x.startsWith(t) ? 0 : x.split(/[\s(]+/).some((w) => w.startsWith(t)) ? 1 : x.includes(t) ? 2 : 9; };
  const alias = Object.entries(CITY_ALIASES).filter(([k]) => k.startsWith(t)).map(([, v]) => v);
  const seen = new Set<string>(); const out: string[] = [];
  for (const n of [...alias, ...[...pool].map((n) => [n, rank(n)] as const).filter(([, r]) => r < 9).sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0])).map(([n]) => n)]) {
    if (!seen.has(n.toLowerCase())) { seen.add(n.toLowerCase()); out.push(n); }
  }
  return out.slice(0, limit);
}
