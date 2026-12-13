import { create } from "zustand";
export const presets = ["Low", "Medium", "High"] as const;
type Quality = (typeof presets)[number];
const stored = localStorage.getItem("dmv.quality");
const quality: Quality =
  stored === "High" || stored === "Medium" || stored === "Low"
    ? stored
    : localStorage.getItem("dmv.lite") === "1"
      ? "Low"
      : "High";
export const useLightMode = create(() => ({ quality, lite: quality === "Low" }));
export function chooseQuality(quality: Quality) {
  useLightMode.setState({ quality, lite: quality === "Low" });
  localStorage.setItem("dmv.quality", quality);
}
export const detailRange = () => ({ Low: 15, Medium: 22, High: 30 })[useLightMode.getState().quality];
