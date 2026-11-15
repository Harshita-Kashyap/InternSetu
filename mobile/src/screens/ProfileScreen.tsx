import React, { useMemo, useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../types";
import SetupLayout from "./SetupLayout";
import Field from "../components/Field";
import Button from "../components/Button";
import { useToast } from "../components/Toast";
import { educationLevels } from "../data";
import { iconFor } from "../illustrations";
import { loadProfileRemote, saveProfileRemote } from "../store";
import { useTax } from "../taxo";
import { ApiError } from "../api";
import { useTheme, Colors, fonts } from "../theme";
import { eduMode } from "../eduMode";
import { STATUS_LEVELS, statusFromLevel, type Status } from "../completeness";
import PickOther from "../components/PickOther";

type Props = NativeStackScreenProps<RootStackParamList, "Profile">;

export default function ProfileScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { t } = useI18n();
  const toast = useToast();
  const [education, setEducation] = useState("Undergraduate");
  const [degree, setDegree] = useState("");
  const [field, setField] = useState("");
  const [status, setStatus] = useState<Status | "">("");
  const edu = useTax("education_level");
  const levels = edu.names.length ? edu.names : educationLevels;
  const levelId = edu.items.find((i) => i.name === education)?.id;
  const mode = eduMode(levelId);
  React.useEffect(() => { if (status === "college" && statusFromLevel(levelId) === "school") setStatus("school"); }, [status, levelId]);
  const shownLevels = status ? edu.items.filter((i) => STATUS_LEVELS[status].ids.includes(i.id)).map((i) => i.name) : levels;
  const pickStatus = (st: Status) => {
    setStatus(st);
    if (!STATUS_LEVELS[st].ids.includes(levelId ?? "")) { const pick = edu.items.find((i) => i.id === STATUS_LEVELS[st].pick); if (pick) setEducation(pick.name); }
  };
  const [saving, setSaving] = useState(false);
  const bar = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadProfileRemote().then((p) => {
      if (p.education) setEducation(p.education);
      if (p.degree) setDegree(p.degree);
      if (p.field) setField(p.field);
      if (p.status) setStatus(p.status); else if (p.education) setStatus("college");
    });
  }, []);

  const asked = [mode.degree && degree, mode.field && field].filter((v) => v !== false);
  const total = Math.max(asked.length, 1);
  const filled = asked.filter((v) => String(v).trim()).length;
  useEffect(() => {
    Animated.timing(bar, { toValue: filled / total, duration: 400, useNativeDriver: false }).start();
  }, [filled, bar]);

  const next = async () => {
    if (mode.degreeRequired && !degree.trim()) return toast(t("Please select your degree or qualification."));
    if (mode.fieldRequired && !field.trim()) return toast(t("Please select your field of study."));
    setSaving(true);
    try { await saveProfileRemote({ education, degree: mode.degree ? degree.trim() : "", field: mode.field ? field.trim() : "", status: status || undefined }); navigation.navigate("Skills"); }
    catch (e) { toast(e instanceof ApiError || e instanceof Error ? e.message : t("Could not save your details.")); }
    finally { setSaving(false); }
  };

  return (
    <SetupLayout
      art="education"
      step={1}
      eyebrow={t("LET'S GET STARTED")}
      title={t("Let's find the right internship for you")}
      subtitle={t("Tell us about your education, skills, and preferences so we can personalize your internship recommendations.")}
    >
      <View style={styles.progRow}>
        <View style={styles.track}>
          <Animated.View style={[styles.fill, { width: bar.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]} />
        </View>
        <Text style={styles.small}>{filled}/{total} {t("details added")}</Text>
      </View>

      <Text style={styles.label}>{t("Which of these describes you?")}</Text>
      {([["school", "\uD83C\uDF92", t("I'm in school"), t("Class 10 or 12")], ["college", "\uD83C\uDF93", t("I'm in college or training"), t("ITI, Diploma or degree")], ["graduate", "\uD83D\uDCBC", t("I've finished studying"), t("Looking for work or an internship")]] as [Status, string, string, string][]).map(([k, icon, title, sub]) => (
        <Pressable key={k} onPress={() => pickStatus(k)} accessibilityRole="radio" accessibilityState={{ checked: status === k }} accessibilityLabel={`${title}. ${sub}`}
          style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, padding: 12, marginTop: 8, borderRadius: 14, borderWidth: 2, borderColor: status === k ? colors.teal : colors.border, backgroundColor: status === k ? colors.tealLight : "transparent" }}>
          <Text style={{ fontSize: 26 }}>{icon}</Text>
          <View style={{ flex: 1 }}><Text style={styles.pillTxt}>{title}</Text><Text style={styles.small}>{sub}</Text></View>
        </Pressable>
      ))}
      {status ? (<>
      <Text style={[styles.label, { marginTop: 16 }]}>{t("Education level")}</Text>
      <View style={styles.levels}>
        {shownLevels.map((l) => (
          <Pressable key={l} onPress={() => setEducation(l)} accessibilityRole="radio" accessibilityState={{ checked: education === l }} accessibilityLabel={l} style={[styles.pill, education === l && styles.pillOn]}>
            <Text style={styles.pillIcon}>{iconFor(l)}</Text>
            <Text style={[styles.pillTxt, education === l && { color: "#fff" }]}>{l}</Text>
          </Pressable>
        ))}
      </View>

      {mode.degree ? <Field voice label={t("Degree / Course")} placeholder={t("e.g. B.Tech, B.Com, BBA")} value={degree} onChangeText={setDegree} /> : null}
      {mode.field ? <Field voice label={mode.school ? t("Stream or Subjects") : t("Field of Study")} placeholder={mode.school ? t("e.g. Science, Commerce, Arts") : t("e.g. Computer Science")} value={field} onChangeText={setField} /> : null}
      </>) : null}
      <Button title={t("Continue")} arrow onPress={next} loading={saving} disabled={!status} />
    </SetupLayout>
  );
}

const makeStyles = (colors: Colors) => StyleSheet.create({
  progRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 22 },
  track: { flex: 1, height: 6, borderRadius: 6, backgroundColor: colors.track, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 6, backgroundColor: colors.teal },
  small: { fontSize: 12, color: colors.muted, fontFamily: fonts.semibold },
  label: { fontSize: 14, fontFamily: fonts.semibold, color: colors.text, marginBottom: 10 },
  levels: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 22 },
  pillIcon: { fontSize: 30, textAlign: "center", marginBottom: 4 },
  pill: { minWidth: "30%", flexGrow: 1, minHeight: 88, alignItems: "center", justifyContent: "center", paddingVertical: 12, paddingHorizontal: 10, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.creamLight },
  pillOn: { backgroundColor: colors.teal, borderColor: colors.teal },
  pillTxt: { fontSize: 13.5, fontFamily: fonts.semibold, color: colors.text },
});
