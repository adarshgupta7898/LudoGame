export interface DicePipCenter {
  x: number;
  y: number;
}

type DiceFaceValue = 1 | 2 | 3 | 4 | 5 | 6;
type GridPoint = readonly [column: 0 | 1 | 2, row: 0 | 1 | 2];

export const DICE_REST_ORIENTATION = [720, 1080, 720] as const;

const DICE_PIP_GRID_SIZE = 3;
const DICE_PIP_LAYOUTS: Record<DiceFaceValue, readonly GridPoint[]> = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
};

function isDiceFaceValue(value: number): value is DiceFaceValue {
  return Number.isInteger(value) && value >= 1 && value <= 6;
}

export function getDicePipCenters(value: number): readonly DicePipCenter[] {
  const layout = DICE_PIP_LAYOUTS[isDiceFaceValue(value) ? value : 1];
  return layout.map(([column, row]) => ({
    x: (column + 0.5) / DICE_PIP_GRID_SIZE,
    y: (row + 0.5) / DICE_PIP_GRID_SIZE,
  }));
}

export function getDiceLandingOrientation(value: number): readonly [number, number, number] {
  const orientations: Record<DiceFaceValue, readonly [number, number, number]> = {
    1: [0, 0, 0],
    2: [0, -90, 0],
    3: [0, 90, 0],
    4: [-90, 0, 0],
    5: [90, 0, 0],
    6: [0, 180, 0],
  };
  return orientations[isDiceFaceValue(value) ? value : 1];
}

export function getDiceFaceMatrix(rotateX: number, rotateY: number): number[] {
  const radiansX = (rotateX * Math.PI) / 180;
  const radiansY = (rotateY * Math.PI) / 180;
  const normalize = (value: number) => (Math.abs(value) < 1e-10 ? 0 : value);
  const sinX = normalize(Math.sin(radiansX));
  const cosX = normalize(Math.cos(radiansX));
  const sinY = normalize(Math.sin(radiansY));
  const cosY = normalize(Math.cos(radiansY));
  const depth = 22;

  return [
    cosY, sinX * sinY, -cosX * sinY, 0,
    0, cosX, sinX, 0,
    sinY, -sinX * cosY, cosX * cosY, 0,
    sinY * depth, -sinX * cosY * depth, cosX * cosY * depth, 1,
  ].map(normalize);
}
