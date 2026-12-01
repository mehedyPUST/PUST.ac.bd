export const PORTAL_ROLE = {
  // Surfaces & Chrome
  canvas: 'portal-canvas',
  chrome: 'portal-chrome',
  bentoCard: 'portal-bento-card',
  bentoMain: 'portal-bento-main',
  banner: 'portal-banner',
  heroCard: 'portal-hero-card',
  card: 'portal-card',
  cardStrong: 'portal-card-strong',
  cardSubtle: 'portal-card-subtle',
  cardTint: 'portal-card-tint',
  modalBackdrop: 'portal-modal-backdrop',
  modal: 'portal-modal',
  divider: 'portal-divider',
  dividerSubtle: 'portal-divider-subtle',

  // Typography
  heading: 'portal-heading',
  body: 'portal-body',
  secondary: 'portal-secondary',
  onDark: 'portal-on-dark',
  onDarkMuted: 'portal-on-dark-muted',
  link: 'portal-link',

  // Navigation & Header Chrome
  navItem: 'portal-nav-item',
  navItemActive: 'portal-nav-item-active',
  chromeBtn: 'portal-chrome-btn',

  // Actions
  btnPrimary: 'portal-btn-primary',
  btnOutline: 'portal-btn-outline',
  btnDanger: 'portal-btn-danger',
  btnNeutral: 'portal-btn-neutral',
  btnSignout: 'portal-btn-signout',

  // KPI Cards
  kpiBrand: 'portal-kpi-card portal-kpi-brand',
  kpiInfo: 'portal-kpi-card portal-kpi-info',
  kpiAmber: 'portal-kpi-card portal-kpi-amber',
  kpiViolet: 'portal-kpi-card portal-kpi-violet',

  // Quick Service Module Tones
  toneEmerald: 'portal-tone-emerald',
  toneBlue: 'portal-tone-blue',
  toneAmber: 'portal-tone-amber',
  toneViolet: 'portal-tone-violet',
  toneTeal: 'portal-tone-teal',

  // Tabs
  tabBar: 'portal-tab-bar',
  tab: 'portal-tab',
  tabActive: 'portal-tab-active',

  // Forms
  input: 'portal-input',
  inputError: 'portal-input-error',
  inputSuccess: 'portal-input-success',
  helperError: 'portal-helper-error',
  helperSuccess: 'portal-helper-success',

  // Tables
  tableHead: 'portal-table-head',
  row: 'portal-row',
  rowSelected: 'portal-row-selected',

  // Progress
  progressTrack: 'portal-progress-track',
  progressBar: 'portal-progress-bar',
  progressFill: 'portal-progress-fill',

  // Semantic Fill Badges (aligned with active app chip & accent tokens)
  badgeBrand: 'portal-badge-brand',
  badgeTint: 'portal-badge-tint',
  badgeTintStrong: 'portal-badge-tint-strong',
  badgeDanger: 'portal-badge-danger',
  badgeWarning: 'portal-badge-warning',
  badgeUrgent: 'portal-badge-urgent',
  badgeHonor: 'portal-badge-honor',
  badgeMetric: 'portal-badge-metric',
  badgeNeutral: 'portal-badge-neutral',

  // Semantic Callout Surfaces (uniform 1px border, theme-aware elevation)
  calloutTint: 'portal-callout-tint',
  calloutDanger: 'portal-callout-danger',
  calloutWarning: 'portal-callout-warning',
  calloutUrgent: 'portal-callout-urgent',
  calloutHonor: 'portal-callout-honor',
  calloutMetric: 'portal-callout-metric',

  // Semantic Icons (non-text indicators)
  iconBrand: 'portal-icon-brand',
  iconWarning: 'portal-icon-warning',
  iconUrgent: 'portal-icon-urgent',
  iconHonor: 'portal-icon-honor',
  iconMetric: 'portal-icon-metric',
  iconDanger: 'portal-icon-danger',
} as const;

export type PortalSemanticTone =
  | 'brand'
  | 'tint'
  | 'warning'
  | 'urgent'
  | 'honor'
  | 'metric'
  | 'danger'
  | 'neutral';

export function getPortalBadgeClass(tone: PortalSemanticTone): string {
  switch (tone) {
    case 'brand':
      return PORTAL_ROLE.badgeBrand;
    case 'tint':
      return PORTAL_ROLE.badgeTint;
    case 'warning':
      return PORTAL_ROLE.badgeWarning;
    case 'urgent':
      return PORTAL_ROLE.badgeUrgent;
    case 'honor':
      return PORTAL_ROLE.badgeHonor;
    case 'metric':
      return PORTAL_ROLE.badgeMetric;
    case 'danger':
      return PORTAL_ROLE.badgeDanger;
    default:
      return PORTAL_ROLE.badgeNeutral;
  }
}

export function getPortalCalloutClass(
  tone: Exclude<PortalSemanticTone, 'brand' | 'neutral'>
): string {
  switch (tone) {
    case 'warning':
      return PORTAL_ROLE.calloutWarning;
    case 'urgent':
      return PORTAL_ROLE.calloutUrgent;
    case 'honor':
      return PORTAL_ROLE.calloutHonor;
    case 'metric':
      return PORTAL_ROLE.calloutMetric;
    case 'danger':
      return PORTAL_ROLE.calloutDanger;
    default:
      return PORTAL_ROLE.calloutTint;
  }
}

export function getPortalIconClass(
  tone: Exclude<PortalSemanticTone, 'tint' | 'neutral'>
): string {
  switch (tone) {
    case 'warning':
      return PORTAL_ROLE.iconWarning;
    case 'urgent':
      return PORTAL_ROLE.iconUrgent;
    case 'honor':
      return PORTAL_ROLE.iconHonor;
    case 'metric':
      return PORTAL_ROLE.iconMetric;
    case 'danger':
      return PORTAL_ROLE.iconDanger;
    default:
      return PORTAL_ROLE.iconBrand;
  }
}
