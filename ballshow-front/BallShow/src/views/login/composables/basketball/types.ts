export interface BallFrame {
  x: number;
  y: number;
  radius: number;
  opacity: number;
}

export interface FlowText {
  measure: () => void;
  update: (ball: BallFrame | null) => void;
  dispose: () => void;
}
