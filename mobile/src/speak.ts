import { useCallback } from "react";
import { useFocusEffect } from "@react-navigation/native";

let current = "";
export const getSpeakable = () => current;

export function useSpeakable(text: string) {
  useFocusEffect(useCallback(() => { current = text; return () => { if (current === text) current = ""; }; }, [text]));
}
