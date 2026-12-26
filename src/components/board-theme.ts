/**
 * board-theme.ts
 * Original classic Ludo visual constants for the native board.
 *
 * COORDINATE PROTECTION: colour/style constants only.
 * Never imports from engine.ts or modifies any coordinate/geometry exports.
 */

import type { BoardColor } from '@/game/board';

// ---------------------------------------------------------------------------
// Board frame
// ---------------------------------------------------------------------------

export const BOARD_BG = '#FFFFFF';
export const BOARD_BORDER = '#603516';
export const BOARD_INNER_BORDER = '#603516';

// ---------------------------------------------------------------------------
// Cell grid lines
// ---------------------------------------------------------------------------

export const CELL_BORDER_DEFAULT = '#858585';
export const CELL_BORDER_TRACK = '#858585';
export const CELL_BORDER_DEST = '#246B49';

// ---------------------------------------------------------------------------
// Yard quadrant fills — bold saturated classic colours
// ---------------------------------------------------------------------------

export const YARD_FILL: Record<BoardColor, string> = {
  red:    '#C9232B',
  blue:   '#0865B5',
  yellow: '#F3B400',
  green:  '#07883D',
};

export const YARD_ACCENT: Record<BoardColor, string> = {
  red:    '#D9232A',
  blue:   '#0865B5',
  yellow: '#F5B400',
  green:  '#07883D',
};

export const YARD_NEST_FILL: Record<BoardColor, string> = {
  red:    '#FFFEFA',
  blue:   '#FFFEFA',
  yellow: '#FFFEFA',
  green:  '#FFFEFA',
};

export const YARD_WELL_FILL: Record<BoardColor, string> = {
  red:    '#FFFEFA',
  blue:   '#FFFEFA',
  yellow: '#FFFEFA',
  green:  '#FFFEFA',
};

export const YARD_WELL_BORDER: Record<BoardColor, string> = {
  red:    '#D9232A',
  blue:   '#0865B5',
  yellow: '#F5B400',
  green:  '#07883D',
};

// ---------------------------------------------------------------------------
// Track cell surface — white/near-white
// ---------------------------------------------------------------------------

export const TRACK_SURFACE = '#FFFFFF';
export const TRACK_START_FILL: Record<BoardColor, string> = {
  red:    '#F3A0A0',
  blue:   '#A6D3F1',
  yellow: '#FFE08A',
  green:  '#A6E0B9',
};
export const SAFE_FILL: Record<BoardColor, string> = {
  red: '#FFFFFF',
  blue: '#FFFFFF',
  yellow: '#FFFFFF',
  green: '#FFFFFF',
};
export const SAFE_BADGE_FILL: Record<BoardColor, string> = {
  red: '#FFFFFF',
  blue: '#FFFFFF',
  yellow: '#FFFFFF',
  green: '#FFFFFF',
};
export const SAFE_CELL_BORDER: Record<BoardColor, string> = {
  red: '#D9232A',
  blue: '#0865B5',
  yellow: '#F5B400',
  green: '#07883D',
};
export const SAFE_STAR_COLOR: Record<BoardColor, string> = {
  red: '#D9232A',
  blue: '#0865B5',
  yellow: '#F5B400',
  green: '#07883D',
};

// ---------------------------------------------------------------------------
// Home lane fills — player colour tint
// ---------------------------------------------------------------------------

export const LANE_FILL: Record<BoardColor, string> = {
  red:    '#F3A0A0',
  blue:   '#A6D3F1',
  yellow: '#FFE08A',
  green:  '#A6E0B9',
};

// ---------------------------------------------------------------------------
// Center 3×3 finish area — four triangles rendered in ludo-board.tsx
// ---------------------------------------------------------------------------

export const CENTER_FILL = '#F8F4EB';
export const FINISH_CELL_FILL = '#FFFDF8';
export const FINISH_BADGE_FILL = '#FFFDF8';
export const FINISH_BADGE_BORDER = '#B98732';
export const FINISH_STAR_COLOR = '#9B6B1F';

// ---------------------------------------------------------------------------
// Legal-destination highlight
// ---------------------------------------------------------------------------

export const DEST_FILL = 'rgba(36,107,73,0.16)';
export const DEST_DOT = '#246B49';

// ---------------------------------------------------------------------------
// Token colors
// ---------------------------------------------------------------------------

export const TOKEN_COLOR: Record<BoardColor, string> = {
  red:    '#E98689',
  blue:   '#75B7E7',
  yellow: '#F9D66C',
  green:  '#72C995',
};

export const TOKEN_DARK: Record<BoardColor, string> = {
  red:    '#8F2828',
  blue:   '#204D80',
  yellow: '#8D661A',
  green:  '#205A3A',
};

export const TOKEN_GLOW: Record<BoardColor, string> = {
  red:    '#E17C70',
  blue:   '#78A6D3',
  yellow: '#E8C766',
  green:  '#78B58C',
};

export const TOKEN_CENTER_HIGHLIGHT = 'rgba(255,255,255,0.80)';
export const TOKEN_SHINE = 'rgba(255,255,255,0.58)';
