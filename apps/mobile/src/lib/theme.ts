// Placeholder look: neutral colours, sizes and spacing. Replaced after the name check.
// Change values here and every screen follows.

export const colors = {
  background: '#FFFFFF',
  surface: '#F4F5F7',
  border: '#DADDE2',
  text: '#14171A',
  textMuted: '#5B6370',
  primary: '#1F6F5B',
  onPrimary: '#FFFFFF',
  danger: '#B42318',
  warning: '#8A5A00',
  success: '#1F6F5B',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  pill: 999,
} as const;

export const type = {
  title: { fontSize: 24, fontWeight: '700' as const },
  heading: { fontSize: 18, fontWeight: '600' as const },
  body: { fontSize: 16, fontWeight: '400' as const },
  small: { fontSize: 14, fontWeight: '400' as const },
} as const;

// A tap target is at least this big (accessibility).
export const minTap = 48;
