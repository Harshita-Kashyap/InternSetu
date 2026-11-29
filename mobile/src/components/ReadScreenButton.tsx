import React from "react";
import { View } from "react-native";
import ReadAloudButton from "./ReadAloudButton";
import { getSpeakable } from "../speak";

export default function ReadScreenButton() {
  return <View style={{ alignItems: "flex-start" }}><ReadAloudButton getText={getSpeakable} /></View>;
}
