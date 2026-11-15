import { Alert } from "react-native";

// Flag so shared navigation (header tabs, logout) can ask before dropping unsaved edits.
let dirty = false;
export const setUnsaved = (v: boolean) => { dirty = v; };
export const hasUnsaved = () => dirty;

/** Runs `go` straight away, or after the person confirms they want to leave unsaved changes. */
export function confirmLeave(t: (s: string) => string, go: () => void) {
  if (!dirty) return go();
  Alert.alert(t("Unsaved changes"), t("You have unsaved changes. Leave without saving?"), [
    { text: t("Stay"), style: "cancel" },
    { text: t("Leave"), style: "destructive", onPress: () => { dirty = false; go(); } },
  ]);
}
