import Svg, { Path } from "react-native-svg";

/** Standard bookmark icon: outline when not saved, filled when saved. Decorative (the button carries the label). */
export default function BookmarkIcon({ filled = false, color = "#256b73", size = 20 }: { filled?: boolean; color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z" fill={filled ? color : "none"} stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}
