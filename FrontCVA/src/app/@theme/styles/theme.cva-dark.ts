import { NbJSThemeOptions, DARK_THEME as baseTheme } from '@nebular/theme';

const baseThemeVariables = baseTheme.variables;

// CVA Dark Green Custom Variables
const CVA_COLORS = {
  // Green Neon (Landing page primary)
  greenNeon: '#00ff88',
  greenNeonLight: '#33ff9d',
  greenNeonDark: '#00cc6a',
  
  // Dark Green Backgrounds (not pure black)
  bgPrimary: '#000b05',      // Very dark green
  bgSecondary: '#0a1612',    // Dark green-gray
  bgTertiary: '#1e293b',     // Slate dark
  
  // Text colors
  textPrimary: '#ffffff',
  textSecondary: '#94a3b8',
  textMuted: '#64748b',
  
  // Status colors
  statusDraft: '#fbbf24',
  statusSubmitted: '#3b82f6',
  statusValidated: '#10b981',
  
  // Borders & Dividers
  border: 'rgba(255, 255, 255, 0.1)',
  borderHover: 'rgba(0, 255, 136, 0.3)',
};

export const CVA_DARK_THEME = {
  name: 'cva-dark',
  base: 'dark',
  variables: {
    // Override Nebular base colors with CVA dark green theme
    
    // Primary color (Green Neon)
    colorPrimary100: '#e6fff4',
    colorPrimary200: '#b3ffe0',
    colorPrimary300: '#80ffcc',
    colorPrimary400: '#4dffb8',
    colorPrimary500: CVA_COLORS.greenNeon,
    colorPrimary600: '#00cc6a',
    colorPrimary700: '#00994f',
    colorPrimary800: '#006635',
    colorPrimary900: '#00331a',
    
    // Success color (Same as primary for consistency)
    colorSuccess100: '#e6fff4',
    colorSuccess200: '#b3ffe0',
    colorSuccess300: '#80ffcc',
    colorSuccess400: '#4dffb8',
    colorSuccess500: CVA_COLORS.greenNeon,
    colorSuccess600: '#00cc6a',
    colorSuccess700: '#00994f',
    colorSuccess800: '#006635',
    colorSuccess900: '#00331a',
    
    // Info color (Blue)
    colorInfo100: '#dbeafe',
    colorInfo200: '#bfdbfe',
    colorInfo300: '#93c5fd',
    colorInfo400: '#60a5fa',
    colorInfo500: '#3b82f6',
    colorInfo600: '#2563eb',
    colorInfo700: '#1d4ed8',
    colorInfo800: '#1e40af',
    colorInfo900: '#1e3a8a',
    
    // Warning color (Amber/Yellow)
    colorWarning100: '#fef3c7',
    colorWarning200: '#fde68a',
    colorWarning300: '#fcd34d',
    colorWarning400: '#fbbf24',
    colorWarning500: '#f59e0b',
    colorWarning600: '#d97706',
    colorWarning700: '#b45309',
    colorWarning800: '#92400e',
    colorWarning900: '#78350f',
    
    // Danger color (Red)
    colorDanger100: '#fee2e2',
    colorDanger200: '#fecaca',
    colorDanger300: '#fca5a5',
    colorDanger400: '#f87171',
    colorDanger500: '#ef4444',
    colorDanger600: '#dc2626',
    colorDanger700: '#b91c1c',
    colorDanger800: '#991b1b',
    colorDanger900: '#7f1d1d',
    
    // Background colors (Dark green, not pure black)
    layoutBackgroundColor: CVA_COLORS.bgPrimary,
    layoutTextColor: CVA_COLORS.textPrimary,
    
    // Card backgrounds
    cardBackgroundColor: CVA_COLORS.bgTertiary,
    cardTextColor: CVA_COLORS.textPrimary,
    cardBorderColor: CVA_COLORS.border,
    cardBorderRadius: '12px',
    
    // Sidebar
    sidebarBackgroundColor: CVA_COLORS.bgSecondary,
    sidebarTextColor: CVA_COLORS.textPrimary,
    
    // Menu
    menuBackgroundColor: CVA_COLORS.bgSecondary,
    menuTextColor: CVA_COLORS.textSecondary,
    menuItemActiveBackgroundColor: 'rgba(0, 255, 136, 0.1)',
    menuItemActiveBg: 'rgba(0, 255, 136, 0.1)',
    menuItemActiveTextColor: CVA_COLORS.greenNeon,
    menuItemHoverBackgroundColor: 'rgba(0, 255, 136, 0.05)',
    menuItemHoverTextColor: CVA_COLORS.greenNeon,
    menuItemIconActiveColor: CVA_COLORS.greenNeon,
    
    // Header
    headerBackgroundColor: CVA_COLORS.bgSecondary,
    headerTextColor: CVA_COLORS.textPrimary,
    
    // Forms & Inputs
    inputBackgroundColor: 'rgba(30, 41, 59, 0.5)',
    inputBorderColor: CVA_COLORS.border,
    inputTextColor: CVA_COLORS.textPrimary,
    inputPlaceholderTextColor: CVA_COLORS.textMuted,
    
    // Buttons
    buttonPrimaryBackgroundColor: CVA_COLORS.greenNeon,
    buttonPrimaryTextColor: '#000000',
    buttonPrimaryHoverBackgroundColor: CVA_COLORS.greenNeonLight,
    
    // Links
    linkTextColor: CVA_COLORS.greenNeon,
    linkTextHoverColor: CVA_COLORS.greenNeonLight,
    
    // Borders & Dividers
    dividerColor: CVA_COLORS.border,
    borderColor: CVA_COLORS.border,
    
    // Chart theme variables
    temperature: {
      arcFill: [
        CVA_COLORS.greenNeon,
        CVA_COLORS.greenNeon,
        CVA_COLORS.greenNeon,
        CVA_COLORS.greenNeon,
        CVA_COLORS.greenNeon,
      ],
      arcEmpty: CVA_COLORS.bgTertiary,
      thumbBg: CVA_COLORS.bgTertiary,
      thumbBorder: CVA_COLORS.greenNeon,
    },

    solar: {
      gradientLeft: CVA_COLORS.greenNeon,
      gradientRight: CVA_COLORS.greenNeonLight,
      shadowColor: 'rgba(0, 255, 136, 0.3)',
      secondSeriesFill: CVA_COLORS.bgTertiary,
      radius: ['80%', '90%'],
    },

    traffic: {
      tooltipBg: CVA_COLORS.bgSecondary,
      tooltipBorderColor: CVA_COLORS.border,
      tooltipExtraCss: 'border-radius: 10px; padding: 4px 16px;',
      tooltipTextColor: CVA_COLORS.textPrimary,
      tooltipFontWeight: 'normal',

      yAxisSplitLine: CVA_COLORS.border,

      lineBg: CVA_COLORS.border,
      lineShadowBlur: '1',
      itemColor: CVA_COLORS.border,
      itemBorderColor: CVA_COLORS.border,
      itemEmphasisBorderColor: CVA_COLORS.greenNeon,
      shadowLineDarkBg: 'rgba(0, 0, 0, 0)',
      shadowLineShadow: 'rgba(0, 0, 0, 0)',
      gradFrom: CVA_COLORS.bgTertiary,
      gradTo: CVA_COLORS.bgTertiary,
    },

    electricity: {
      tooltipBg: CVA_COLORS.bgSecondary,
      tooltipLineColor: CVA_COLORS.textPrimary,
      tooltipLineWidth: '0',
      tooltipBorderColor: CVA_COLORS.border,
      tooltipExtraCss: 'border-radius: 10px; padding: 8px 24px;',
      tooltipTextColor: CVA_COLORS.textPrimary,
      tooltipFontWeight: 'normal',

      axisLineColor: CVA_COLORS.border,
      xAxisTextColor: CVA_COLORS.textSecondary,
      yAxisSplitLine: CVA_COLORS.border,

      itemBorderColor: CVA_COLORS.greenNeon,
      lineStyle: 'solid',
      lineWidth: '4',
      lineGradFrom: CVA_COLORS.greenNeon,
      lineGradTo: CVA_COLORS.greenNeon,
      lineShadow: 'rgba(0, 255, 136, 0.3)',

      areaGradFrom: CVA_COLORS.bgTertiary,
      areaGradTo: CVA_COLORS.bgTertiary,
      shadowLineDarkBg: 'rgba(0, 0, 0, 0)',
    },

    bubbleMap: {
      titleColor: CVA_COLORS.textPrimary,
      areaColor: CVA_COLORS.bgTertiary,
      areaHoverColor: CVA_COLORS.greenNeon,
      areaBorderColor: CVA_COLORS.border,
    },

    profitBarAnimationEchart: {
      textColor: CVA_COLORS.textPrimary,

      firstAnimationBarColor: CVA_COLORS.greenNeon,
      secondAnimationBarColor: CVA_COLORS.statusValidated,

      splitLineStyleOpacity: '1',
      splitLineStyleWidth: '1',
      splitLineStyleColor: CVA_COLORS.border,

      tooltipTextColor: CVA_COLORS.textPrimary,
      tooltipFontWeight: 'normal',
      tooltipFontSize: '16',
      tooltipBg: CVA_COLORS.bgSecondary,
      tooltipBorderColor: CVA_COLORS.border,
      tooltipBorderWidth: '1',
      tooltipExtraCss: 'border-radius: 10px; padding: 4px 16px;',
    },

    trafficBarEchart: {
      gradientFrom: CVA_COLORS.statusDraft,
      gradientTo: '#f59e0b',
      shadow: CVA_COLORS.statusDraft,
      shadowBlur: '0',

      axisTextColor: CVA_COLORS.textPrimary,
      axisFontSize: '12',

      tooltipBg: CVA_COLORS.bgSecondary,
      tooltipBorderColor: CVA_COLORS.border,
      tooltipExtraCss: 'border-radius: 10px; padding: 4px 16px;',
      tooltipTextColor: CVA_COLORS.textPrimary,
      tooltipFontWeight: 'normal',
    },

    countryOrders: {
      countryBorderColor: CVA_COLORS.border,
      countryFillColor: CVA_COLORS.bgTertiary,
      countryBorderWidth: '1',
      hoveredCountryBorderColor: CVA_COLORS.greenNeon,
      hoveredCountryFillColor: 'rgba(0, 255, 136, 0.2)',
      hoveredCountryBorderWidth: '1',

      chartAxisLineColor: CVA_COLORS.border,
      chartAxisTextColor: CVA_COLORS.textSecondary,
      chartAxisFontSize: '16',
      chartGradientTo: CVA_COLORS.greenNeon,
      chartGradientFrom: CVA_COLORS.greenNeonLight,
      chartAxisSplitLine: CVA_COLORS.border,
      chartShadowLineColor: CVA_COLORS.greenNeonLight,

      chartLineBottomShadowColor: CVA_COLORS.greenNeon,

      chartInnerLineColor: CVA_COLORS.bgTertiary,
    },

    echarts: {
      bg: CVA_COLORS.bgSecondary,
      textColor: CVA_COLORS.textPrimary,
      axisLineColor: CVA_COLORS.textPrimary,
      splitLineColor: CVA_COLORS.border,
      itemHoverShadowColor: 'rgba(0, 255, 136, 0.5)',
      tooltipBackgroundColor: CVA_COLORS.greenNeon,
      areaOpacity: '0.7',
    },

    chartjs: {
      axisLineColor: CVA_COLORS.border,
      textColor: CVA_COLORS.textPrimary,
    },

    orders: {
      tooltipBg: CVA_COLORS.bgSecondary,
      tooltipLineColor: 'rgba(0, 0, 0, 0)',
      tooltipLineWidth: '0',
      tooltipBorderColor: CVA_COLORS.border,
      tooltipExtraCss: 'border-radius: 10px; padding: 8px 24px;',
      tooltipTextColor: CVA_COLORS.textPrimary,
      tooltipFontWeight: 'normal',
      tooltipFontSize: '20',

      axisLineColor: CVA_COLORS.border,
      axisFontSize: '16',
      axisTextColor: CVA_COLORS.textSecondary,
      yAxisSplitLine: CVA_COLORS.border,

      itemBorderColor: CVA_COLORS.greenNeon,
      lineStyle: 'solid',
      lineWidth: '4',

      // first line
      firstAreaGradFrom: CVA_COLORS.bgTertiary,
      firstAreaGradTo: CVA_COLORS.bgTertiary,
      firstShadowLineDarkBg: 'rgba(0, 0, 0, 0)',

      // second line
      secondLineGradFrom: CVA_COLORS.greenNeon,
      secondLineGradTo: CVA_COLORS.greenNeon,

      secondAreaGradFrom: 'rgba(0, 255, 136, 0.2)',
      secondAreaGradTo: 'rgba(0, 255, 136, 0)',
      secondShadowLineDarkBg: 'rgba(0, 0, 0, 0)',

      // third line
      thirdLineGradFrom: CVA_COLORS.statusValidated,
      thirdLineGradTo: '#10b981',

      thirdAreaGradFrom: 'rgba(16, 185, 129, 0.2)',
      thirdAreaGradTo: 'rgba(16, 185, 129, 0)',
      thirdShadowLineDarkBg: 'rgba(0, 0, 0, 0)',
    },

    profit: {
      bg: CVA_COLORS.bgSecondary,
      textColor: CVA_COLORS.textPrimary,
      axisLineColor: CVA_COLORS.border,
      splitLineColor: CVA_COLORS.border,
      areaOpacity: '1',

      axisFontSize: '16',
      axisTextColor: CVA_COLORS.textSecondary,

      // first bar
      firstLineGradFrom: CVA_COLORS.bgTertiary,
      firstLineGradTo: CVA_COLORS.bgTertiary,
      firstLineShadow: 'rgba(0, 0, 0, 0)',

      // second bar
      secondLineGradFrom: CVA_COLORS.greenNeon,
      secondLineGradTo: CVA_COLORS.greenNeon,
      secondLineShadow: 'rgba(0, 255, 136, 0.3)',

      // third bar
      thirdLineGradFrom: CVA_COLORS.statusValidated,
      thirdLineGradTo: '#10b981',
      thirdLineShadow: 'rgba(16, 185, 129, 0.3)',
    },

    orderProfitLegend: {
      firstItem: CVA_COLORS.statusValidated,
      secondItem: CVA_COLORS.greenNeon,
      thirdItem: CVA_COLORS.bgTertiary,
    },

    visitors: {
      tooltipBg: CVA_COLORS.bgSecondary,
      tooltipLineColor: 'rgba(0, 0, 0, 0)',
      tooltipLineWidth: '0',
      tooltipBorderColor: CVA_COLORS.border,
      tooltipExtraCss: 'border-radius: 10px; padding: 8px 24px;',
      tooltipTextColor: CVA_COLORS.textPrimary,
      tooltipFontWeight: 'normal',
      tooltipFontSize: '20',

      axisLineColor: CVA_COLORS.border,
      axisFontSize: '16',
      axisTextColor: CVA_COLORS.textSecondary,
      yAxisSplitLine: CVA_COLORS.border,

      itemBorderColor: CVA_COLORS.greenNeon,
      lineStyle: 'dotted',
      lineWidth: '6',
      lineGradFrom: '#ffffff',
      lineGradTo: '#ffffff',
      lineShadow: 'rgba(0, 0, 0, 0)',

      areaGradFrom: CVA_COLORS.greenNeon,
      areaGradTo: CVA_COLORS.greenNeonLight,

      innerLineStyle: 'solid',
      innerLineWidth: '1',

      innerAreaGradFrom: CVA_COLORS.statusValidated,
      innerAreaGradTo: CVA_COLORS.statusValidated,
    },

    visitorsLegend: {
      firstIcon: CVA_COLORS.statusValidated,
      secondIcon: CVA_COLORS.greenNeon,
    },

    visitorsPie: {
      firstPieGradientLeft: CVA_COLORS.statusValidated,
      firstPieGradientRight: CVA_COLORS.statusValidated,
      firstPieShadowColor: 'rgba(0, 0, 0, 0)',
      firstPieRadius: ['70%', '90%'],

      secondPieGradientLeft: CVA_COLORS.statusDraft,
      secondPieGradientRight: '#f59e0b',
      secondPieShadowColor: 'rgba(0, 0, 0, 0)',
      secondPieRadius: ['60%', '97%'],
      shadowOffsetX: '0',
      shadowOffsetY: '0',
    },

    visitorsPieLegend: {
      firstSection: CVA_COLORS.statusDraft,
      secondSection: CVA_COLORS.statusValidated,
    },

    earningPie: {
      radius: ['65%', '100%'],
      center: ['50%', '50%'],

      fontSize: '22',

      firstPieGradientLeft: CVA_COLORS.statusValidated,
      firstPieGradientRight: CVA_COLORS.statusValidated,
      firstPieShadowColor: 'rgba(0, 0, 0, 0)',

      secondPieGradientLeft: CVA_COLORS.greenNeon,
      secondPieGradientRight: CVA_COLORS.greenNeon,
      secondPieShadowColor: 'rgba(0, 0, 0, 0)',

      thirdPieGradientLeft: CVA_COLORS.statusDraft,
      thirdPieGradientRight: CVA_COLORS.statusDraft,
      thirdPieShadowColor: 'rgba(0, 0, 0, 0)',
    },

    earningLine: {
      gradFrom: CVA_COLORS.greenNeon,
      gradTo: CVA_COLORS.greenNeonLight,

      tooltipTextColor: CVA_COLORS.textPrimary,
      tooltipFontWeight: 'normal',
      tooltipFontSize: '16',
      tooltipBg: CVA_COLORS.bgSecondary,
      tooltipBorderColor: CVA_COLORS.border,
      tooltipBorderWidth: '1',
      tooltipExtraCss: 'border-radius: 10px; padding: 4px 16px;',
    },
  },
} as NbJSThemeOptions;
