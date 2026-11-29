import { Alert } from "react-native";

let dirty = false;
export const setUnsaved = (v: boolean) => { dirty = v; };
export const hasUnsaved = () => dirty;

export function confirmLeave(t: (s: string) => string, go: () => void) {
  if (!dirty) return go();
  Alert.alert(t("Unsaved changes"), t("You have unsaved changes. Leave without saving?"), [
    { text: t("Stay"), style: "cancel" },
    { text: t("Leave"), style: "destructive", onPress: () => { dirty = false; go(); } },
  ]);
}
