export const colors = {
  bg: '#fbf7f1', surface: '#ffffff', ink: '#201a14', muted: '#6b6157', line: '#e8ddd0',
  brand: '#b45309', brandSoft: '#fff1df', brandDark: '#8a3d05',
  danger: '#b91c1c', dangerSoft: '#fef2f2', success: '#15803d', successSoft: '#f0fdf4', warn: '#b45309', warnSoft: '#fffbeb',
  stone: '#f5f1ec',
}
export const radius = { card: 18, btn: 14, chip: 999 }
export const ROW_COLORS = { red: '#fde2e2', orange: '#ffe8d1', yellow: '#fff6c9', green: '#dcf5e0', blue: '#dbeafe', purple: '#ece0fb', gray: '#e7e5e4' } as const
export type RowColor = keyof typeof ROW_COLORS
export const rowColorKey = (c: RowColor) => `color${c[0].toUpperCase()}${c.slice(1)}` as never
