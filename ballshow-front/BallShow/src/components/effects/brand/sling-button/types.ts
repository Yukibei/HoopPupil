export interface SlingSettings {
  padColor: string;
  iconColor: string;
  accentColor: string;
  wellColor: string;
  bandColor: string;
  size: number;
  strokeWidth: number;
  armAt: number;
  maxPull: number;
  launchSpeed: number;
  recoil: number;
  flight: number;
  particles: number;
  spread: number;
  axis: "any" | "horizontal" | "vertical";
  tapSends: boolean;
  disabled: boolean;
  ariaLabel: string;
}
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const rubberband = (offset: number, dimension: number) => offset * dimension * 0.55 / (dimension + 0.55 * Math.abs(offset));
