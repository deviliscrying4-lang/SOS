export const colors = {
  bgDeep:       '#05091a',
  bgPanel:      '#070d1c',
  bgCard:       '#080f20',
  bgCardHover:  '#0c1628',

  border:       'rgba(82,168,220,0.10)',
  borderBright: 'rgba(82,168,220,0.22)',

  cyan:         '#5ce0ff',
  cyanDim:      'rgba(92,224,255,0.12)',
  cyanGlow:     'rgba(92,224,255,0.06)',

  mint:         '#4ee8b0',
  mintDim:      'rgba(78,232,176,0.12)',

  amber:        '#ffc857',
  amberDim:     'rgba(255,200,87,0.12)',

  alertRed:     '#ff5f6d',
  alertDim:     'rgba(255,95,109,0.15)',

  blue:         '#3b9eff',
  blueDim:      'rgba(59,158,255,0.12)',

  textPrimary:  '#d6eaf8',
  textSecondary:'#6e92ad',
  textMuted:    '#334d66',
};

export const fonts = {
  // React Native uses system fonts; these match the web design weight/scale
  ui:   { fontFamily: 'System' },
  mono: { fontFamily: 'Courier New' },
};

export const radius = {
  sm:   8,
  md:   14,
  lg:   22,
  xl:   28,
  full: 999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
};

export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 8,
  },
  glow: (color) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 6,
  }),
};
