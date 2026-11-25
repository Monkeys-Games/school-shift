export const COLOR_FILTERS = ['nenhum', 'protanopia', 'deuteranopia', 'tritanopia'] as const;
export type ColorFilter = (typeof COLOR_FILTERS)[number];

export type Matrix3 = readonly [number, number, number, number, number, number, number, number, number];
export type Rgb = readonly [number, number, number];

const IDENTITY: Matrix3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

const SIMULATION: Record<Exclude<ColorFilter, 'nenhum'>, Matrix3> = {
  protanopia: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritanopia: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
};

const ERROR_SHIFT_TO_GREEN_AND_BLUE: Matrix3 = [0, 0, 0, 0.7, 1, 0, 0.7, 0, 1];
const ERROR_SHIFT_TO_RED_AND_GREEN: Matrix3 = [0, 0, 0.7, 0, 0, 0.7, 0, 0, 0];

const ERROR_SHIFT: Record<Exclude<ColorFilter, 'nenhum'>, Matrix3> = {
  protanopia: ERROR_SHIFT_TO_GREEN_AND_BLUE,
  deuteranopia: ERROR_SHIFT_TO_GREEN_AND_BLUE,
  tritanopia: ERROR_SHIFT_TO_RED_AND_GREEN,
};

export function multiply(a: Matrix3, b: Matrix3): Matrix3 {
  const cell = (row: number, col: number) => a[row * 3]! * b[col]! + a[row * 3 + 1]! * b[3 + col]! + a[row * 3 + 2]! * b[6 + col]!;
  return [cell(0, 0), cell(0, 1), cell(0, 2), cell(1, 0), cell(1, 1), cell(1, 2), cell(2, 0), cell(2, 1), cell(2, 2)];
}

function subtract(a: Matrix3, b: Matrix3): Matrix3 {
  return a.map((value, i) => value - b[i]!) as unknown as Matrix3;
}

function add(a: Matrix3, b: Matrix3): Matrix3 {
  return a.map((value, i) => value + b[i]!) as unknown as Matrix3;
}

export function transform(matrix: Matrix3, [r, g, b]: Rgb): Rgb {
  return [
    matrix[0] * r + matrix[1] * g + matrix[2] * b,
    matrix[3] * r + matrix[4] * g + matrix[5] * b,
    matrix[6] * r + matrix[7] * g + matrix[8] * b,
  ];
}

export function simulationMatrix(filter: ColorFilter): Matrix3 {
  return filter === 'nenhum' ? IDENTITY : SIMULATION[filter];
}

export function correctionMatrix(filter: ColorFilter): Matrix3 {
  if (filter === 'nenhum') return IDENTITY;
  const lostByViewer = subtract(IDENTITY, SIMULATION[filter]);
  return add(IDENTITY, multiply(ERROR_SHIFT[filter], lostByViewer));
}

export function toColorMatrix20(matrix: Matrix3): number[] {
  return [matrix[0], matrix[1], matrix[2], 0, 0, matrix[3], matrix[4], matrix[5], 0, 0, matrix[6], matrix[7], matrix[8], 0, 0, 0, 0, 0, 1, 0];
}

export function isColorFilter(value: unknown): value is ColorFilter {
  return (COLOR_FILTERS as readonly unknown[]).includes(value);
}
