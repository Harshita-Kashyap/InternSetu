import React, { useEffect, useState } from "react";
import { useI18n } from "../i18n";
import { Pressable, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../types";
import SetupLayout, { useSetupStyles } from "./SetupLayout";
import GroupedSkillPicker from "../components/GroupedSkillPicker";
import Button from "../components/Button";
import { useToast } from "../components/Toast";
import { loadProfileRemote, saveProfileRemote } from "../store";
import { useTax } from "../taxo";
import { api, Activity } from "../api";

type Props = NativeStackScreenProps<RootStackParamList, "Skills">;

export default function SkillsScreen({ navigation }: Props) {
  const s = useSetupStyles();
  const { t, lang } = useI18n();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [openActs, setOpenActs] = useState<Record<string, boolean>>({});
  const toast = useToast();
  const [selSkills, setSelSkills] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const sk = useTax("skill");
  const cats = useTax("skill_category");
  useEffect(() => { api.activities().then(setActivities).catch(() => {}); }, []);
  const idToName = new Map(sk.items.map((i) => [i.id, i.name]));
  const namesOf = (a: Activity) => a.skill_ids.map((i) => idToName.get(i)).filter(Boolean) as string[];
  const actGroups = React.useMemo(() => {
    const m = new Map<string, { id: string; icon: string; order: number; name: string; items: Activity[] }>();
    for (const a of activities) {
      const g = a.group ?? { id: "other", icon: "\u2728", order: 99, label: { en: t("Other"), hi: t("Other"), mr: t("Other") } };
      if (!m.has(g.id)) m.set(g.id, { id: g.id, icon: g.icon, order: g.order, name: (g.label as Record<string, string | undefined>)[lang] || g.label.en, items: [] });
      m.get(g.id)!.items.push(a);
    }
    return [...m.values()].sort((x, y) => x.order - y.order);
  }, [activities, lang, t]);
  const isOn = (a: Activity) => namesOf(a).length > 0 && namesOf(a).every((n) => selSkills.includes(n));
  const toggleActivity = (a: Activity) => {
    const ns = namesOf(a);
    setSelSkills((c) => (isOn(a) ? c.filter((x) => !ns.includes(x)) : [...new Set([...c, ...ns])]));
  };

  useEffect(() => {
    loadProfileRemote().then((p) => {
      if (p.skills) setSelSkills(p.skills);
    });
  }, []);

  const next = async () => {
    if (!selSkills.length) return toast(t("Please select at least one skill."));
    setSaving(true);
    try { await saveProfileRemote({ skills: selSkills }); navigation.navigate("Preferences"); }
    catch (e) { toast(e instanceof Error ? e.message : t("Could not save your skills.")); }
    finally { setSaving(false); }
  };

  return (
    <SetupLayout art="skills" step={2} eyebrow={t("STEP 2 OF 3")} title={t("Tell us what you're good at")} subtitle={t("Select the skills you already have.")}>
      {activities.length > 0 ? (
        <View style={{ marginBottom: 18 }}>
          <Text style={s.h2}>{t("What have you done?")}</Text>
          <Text style={s.p}>{t("Tap everything you have done. We add the matching skills for you.")}</Text>
          {actGroups.map((g) => {
            const n = g.items.filter(isOn).length;
            const open = openActs[g.id] ?? (n > 0 || g.order === 0);
            return (
              <View key={g.id} style={{ borderWidth: 1, borderColor: n > 0 ? "#2da096" : "#c9d3d1", borderRadius: 14, marginTop: 10, overflow: "hidden" }}>
                <Pressable onPress={() => setOpenActs((o) => ({ ...o, [g.id]: !open }))} accessibilityRole="button" accessibilityState={{ expanded: open }}
                  accessibilityLabel={`${g.name}, ${g.items.length} ${t("activities")}${n > 0 ? `, ${n} ${t("selected")}` : ""}`}
                  style={{ minHeight: 56, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12 }}>
                  <Text style={{ fontSize: 24 }}>{g.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.p, { fontWeight: "700" }]}>{g.name}</Text>
                    <Text style={[s.p, { fontSize: 12 }]}>{g.items.length} {t("activities")}</Text>
                  </View>
                  {n > 0 ? <Text style={[s.p, { fontWeight: "700" }]}>{n}/{g.items.length}</Text> : null}
                  <Text style={s.p}>{open ? "\u25B4" : "\u25BE"}</Text>
                </Pressable>
                {open ? (
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, padding: 10 }}>
                    {g.items.map((a) => (
                      <Pressable key={a.id} onPress={() => toggleActivity(a)} accessibilityRole="button" accessibilityState={{ selected: isOn(a) }} accessibilityLabel={(a.label[lang] || a.label.en)}
                        style={{ width: "47%", minHeight: 88, padding: 10, borderRadius: 12, borderWidth: 2, borderColor: isOn(a) ? "#2da096" : "#c9d3d1", backgroundColor: isOn(a) ? "rgba(45,160,150,0.14)" : "transparent", alignItems: "center", justifyContent: "center", gap: 6 }}>
                        <Text style={{ fontSize: 28 }}>{a.icon}</Text>
                        <Text style={[s.p, { textAlign: "center", fontWeight: "600" }]}>{(a.label[lang] || a.label.en)}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      ) : null}

      <View>
        <Text style={s.h2}>{t("Your skills")}</Text>
        <Text style={s.p}>{t("Select all that apply.")}</Text>
        <Text style={s.count}>{selSkills.length} {t("selected")}</Text>
        <GroupedSkillPicker skills={sk.items} categories={cats.items} loading={sk.loading} selected={selSkills} onChange={setSelSkills} placeholder={t("Search skills (e.g. Python)")} />
      </View>

      <View style={s.actions}>
        <Button title={t("Continue")} arrow onPress={next} loading={saving} />
        <Text style={s.back} onPress={() => navigation.navigate("Profile")}>{t("← Back")}</Text>
      </View>
    </SetupLayout>
  );
}
