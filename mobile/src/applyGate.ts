import { Alert, Linking } from "react-native";

/** Before leaving for the official PMIS portal, ask the person to confirm they will check their own eligibility. Nothing is stored. */
export function openApply(url: string, t: (s: string) => string, onError?: () => void) {
  Alert.alert(
    t("Before you apply"),
    `${t("InternSetu suggests internships that may suit you. It does not decide, and does not guarantee, that you are eligible. The official PMIS portal makes the final decision.")}\n\n${t("I understand that I must check the official PMIS eligibility rules myself before applying.")}`,
    [
      { text: t("Cancel"), style: "cancel" },
      { text: t("Continue to official PMIS portal"), onPress: () => { Linking.openURL(url).catch(() => onError?.()); } },
    ],
  );
}
