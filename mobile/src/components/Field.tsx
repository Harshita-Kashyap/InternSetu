import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";
import { useTheme, Colors, fonts } from "../theme";
import MicButton from "./MicButton";
import { useI18n } from "../i18n";

type Props = TextInputProps & { label: string; secure?: boolean; rightLabel?: string; onRightPress?: () => void; hint?: string; voice?: boolean };

export default function Field({ label, secure, rightLabel, onRightPress, hint, voice, ...rest }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { t } = useI18n();
  const [focus, setFocus] = useState(false);
  const [hidden, setHidden] = useState(true);
  return (
    <View style={{ marginBottom: 20 }}>
      <View style={styles.row}>
        <Text style={styles.label}>{label}</Text>
        {rightLabel ? (
          <Pressable onPress={onRightPress} hitSlop={8} accessibilityRole="button">
            <Text style={styles.link}>{rightLabel}</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={voice ? { flexDirection: "row", alignItems: "center" } : undefined}>
        <TextInput
          accessibilityLabel={label}
          {...rest}
          secureTextEntry={secure && hidden}
          placeholderTextColor={colors.faint}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          style={[styles.input, voice && { flex: 1 }, focus && styles.focus, secure && { paddingRight: 70 }]}
        />
        {secure ? (
          <Pressable style={styles.show} onPress={() => setHidden(!hidden)} hitSlop={8} accessibilityRole="button" accessibilityLabel={hidden ? t("Show password") : t("Hide password")}>
            <Text style={styles.link}>{hidden ? t("Show") : t("Hide")}</Text>
          </Pressable>
        ) : null}
        {voice ? <MicButton onText={(x) => rest.onChangeText?.(x)} /> : null}
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const makeStyles = (colors: Colors) => StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  label: { fontSize: 14, fontFamily: fonts.semibold, color: colors.text },
  link: { fontSize: 12.5, fontFamily: fonts.bold, color: colors.teal },
  input: {
    height: 52, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.creamLight,
    paddingHorizontal: 15, fontSize: 14, fontFamily: fonts.body, color: colors.text,
  },
  focus: { borderColor: colors.teal, backgroundColor: colors.tealLight },
  show: { position: "absolute", right: 14, top: 0, bottom: 0, justifyContent: "center" },
  hint: { marginTop: 7, fontSize: 12, color: colors.muted, fontFamily: fonts.body, lineHeight: 18 },
});
