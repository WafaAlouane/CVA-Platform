import { NbJSThemeOptions, DEFAULT_THEME as baseTheme } from '@nebular/theme';

const baseThemeVariables = baseTheme.variables;

// CVA Light Theme - Clear & Calm for Older Users
const CVA_LIGHT_COLORS = {
  // Primary Blue (Navy)
  blueDark: '#0c2340',
  blue: '#1d6fa4',
  blueLight: '#38bdf8',
  
  // Natural Green
  greenDark: '#166534',
  green: '#16a34a',
  greenLight: '#22c55e',
  
  // Light Backgrounds
  bgPrimary: '#ffffff',
  bgSecondary: '#f8fafc',
  bgTertiary: '#f1f5f9',
  
  // Text colors for light theme
  textPrimary: '#0f172a',
  textSecondary: '#475569',
  textMuted: '#94a3b8',
  
  // Status colors
  statusSuccess: '#10b981',
  statusInfo: '#3b82f6',
  statusWarning: '#f59e0b',
  statusDanger: '#ef4444',
  
  // Borders & effects
  border: '#e2e8f0',
  borderLight: '#cbd5e1',
  shadowCard: '0 4px 20px rgba(22, 163, 74, 0.10)',
  shadowHeader: '0 1px 4px rgba(0, 0, 0, 0.07)',
};

export const CVA_LIGHT_THEME = {
  name: 'cva-light',
  base: 'default',
  variables: {
    // Primary colors
    colorPrimary100: '#f0fdf4',
    colorPrimary200: '#dcfce7',
    colorPrimary300: '#bbf7d0',
    colorPrimary400: '#86efac',
    colorPrimary500: CVA_LIGHT_COLORS.green,
    colorPrimary600: CVA_LIGHT_COLORS.greenDark,
    colorPrimary700: '#15803d',
    colorPrimary800: '#166534',
    colorPrimary900: '#0d3818',
    
    // Success color
    colorSuccess100: '#f0fdf4',
    colorSuccess200: '#dcfce7',
    colorSuccess300: '#bbf7d0',
    colorSuccess400: '#86efac',
    colorSuccess500: CVA_LIGHT_COLORS.statusSuccess,
    colorSuccess600: '#059669',
    colorSuccess700: '#047857',
    colorSuccess800: '#065f46',
    colorSuccess900: '#064e3b',
    
    // Info color (Blue)
    colorInfo100: '#f0f9ff',
    colorInfo200: '#e0f2fe',
    colorInfo300: '#bae6fd',
    colorInfo400: '#7dd3fc',
    colorInfo500: CVA_LIGHT_COLORS.blueLight,
    colorInfo600: CVA_LIGHT_COLORS.blue,
    colorInfo700: '#0369a1',
    colorInfo800: '#075985',
    colorInfo900: '#0c2340',
    
    // Warning color (Amber/Yellow)
    colorWarning100: '#fef3c7',
    colorWarning200: '#fde68a',
    colorWarning300: '#fcd34d',
    colorWarning400: '#fbbf24',
    colorWarning500: CVA_LIGHT_COLORS.statusWarning,
    colorWarning600: '#d97706',
    colorWarning700: '#b45309',
    colorWarning800: '#92400e',
    colorWarning900: '#78350f',
    
    // Danger color (Red)
    colorDanger100: '#fee2e2',
    colorDanger200: '#fecaca',
    colorDanger300: '#fca5a5',
    colorDanger400: '#f87171',
    colorDanger500: CVA_LIGHT_COLORS.statusDanger,
    colorDanger600: '#dc2626',
    colorDanger700: '#b91c1c',
    colorDanger800: '#991b1b',
    colorDanger900: '#7f1d1d',
    
    // Background colors (Light)
    layoutBackgroundColor: CVA_LIGHT_COLORS.bgPrimary,
    layoutTextColor: CVA_LIGHT_COLORS.textPrimary,
    
    // Card backgrounds
    cardBackgroundColor: CVA_LIGHT_COLORS.bgPrimary,
    cardTextColor: CVA_LIGHT_COLORS.textPrimary,
    cardBorderColor: CVA_LIGHT_COLORS.border,
    cardBorderRadius: '16px',
    
    // Sidebar
    sidebarBackgroundColor: CVA_LIGHT_COLORS.bgPrimary,
    sidebarTextColor: CVA_LIGHT_COLORS.textSecondary,
    sidebarBorderColor: CVA_LIGHT_COLORS.border,
    
    // Menu
    menuBackgroundColor: CVA_LIGHT_COLORS.bgPrimary,
    menuTextColor: CVA_LIGHT_COLORS.textSecondary,
    menuItemActiveBackgroundColor: 'linear-gradient(135deg, #eff6ff 0%, #f0fdf4 100%)',
    menuItemActiveBg: 'linear-gradient(135deg, #eff6ff 0%, #f0fdf4 100%)',
    menuItemActiveTextColor: CVA_LIGHT_COLORS.blueDark,
    menuItemHoverBackgroundColor: '#f0f9ff',
    menuItemHoverTextColor: CVA_LIGHT_COLORS.blue,
    menuItemIconActiveColor: CVA_LIGHT_COLORS.blueDark,
    
    // Header
    headerBackgroundColor: CVA_LIGHT_COLORS.bgPrimary,
    headerTextColor: CVA_LIGHT_COLORS.textPrimary,
    headerBorderColor: CVA_LIGHT_COLORS.border,
    
    // Forms & Inputs
    inputBackgroundColor: CVA_LIGHT_COLORS.bgSecondary,
    inputBorderColor: CVA_LIGHT_COLORS.borderLight,
    inputTextColor: CVA_LIGHT_COLORS.textPrimary,
    inputPlaceholderTextColor: CVA_LIGHT_COLORS.textMuted,
    
    // Buttons
    buttonPrimaryBackgroundColor: 'linear-gradient(135deg, #0c2340, #16a34a)',
    buttonPrimaryTextColor: '#ffffff',
    buttonPrimaryHoverBackgroundColor: 'linear-gradient(135deg, #1a3a5c, #22c55e)',
    
    // Links
    linkTextColor: CVA_LIGHT_COLORS.blue,
    linkTextHoverColor: CVA_LIGHT_COLORS.blueDark,
    
    // Borders & Dividers
    dividerColor: CVA_LIGHT_COLORS.border,
    borderColor: CVA_LIGHT_COLORS.border,
    
    // Chart theme variables
    temperature: {
      arcFill: [
        CVA_LIGHT_COLORS.green,
        CVA_LIGHT_COLORS.green,
        CVA_LIGHT_COLORS.green,
        CVA_LIGHT_COLORS.green,
        CVA_LIGHT_COLORS.green,
      ],
      arcEmpty: CVA_LIGHT_COLORS.bgTertiary,
      thumbBg: CVA_LIGHT_COLORS.bgTertiary,
      thumbBorder: CVA_LIGHT_COLORS.green,
    },

    solar: {
      gradientLeft: CVA_LIGHT_COLORS.blueDark,
      gradientRight: CVA_LIGHT_COLORS.green,
      shadowColor: 'rgba(22, 163, 74, 0.15)',
      secondSeriesFill: CVA_LIGHT_COLORS.bgTertiary,
      radius: ['80%', '90%'],
    },

    traffic: {
      tooltipBg: CVA_LIGHT_COLORS.bgPrimary,
      tooltipBorderColor: CVA_LIGHT_COLORS.border,
      tooltipExtraCss: 'border-radius: 10px; padding: 4px 16px; box-shadow: 0 4px 16px rgba(0,0,0,0.08);',
      tooltipTextColor: CVA_LIGHT_COLORS.textPrimary,
      tooltipFontWeight: 'normal',

      yAxisSplitLine: CVA_LIGHT_COLORS.borderLight,

      lineBg: CVA_LIGHT_COLORS.borderLight,
      lineShadowBlur: '1',
      itemColor: CVA_LIGHT_COLORS.borderLight,
      itemBorderColor: CVA_LIGHT_COLORS.borderLight,
      itemEmphasisBorderColor: CVA_LIGHT_COLORS.green,
      shadowLineDarkBg: 'rgba(0, 0, 0, 0)',
      shadowLineShadow: 'rgba(0, 0, 0, 0)',
      gradFrom: CVA_LIGHT_COLORS.bgTertiary,
      gradTo: CVA_LIGHT_COLORS.bgTertiary,
    },

    electricity: {
      tooltipBg: CVA_LIGHT_COLORS.bgPrimary,
      tooltipLineColor: CVA_LIGHT_COLORS.textPrimary,
      tooltipLineWidth: '0',
      tooltipBorderColor: CVA_LIGHT_COLORS.border,
      tooltipExtraCss: 'border-radius: 10px; padding: 8px 24px; box-shadow: 0 4px 16px rgba(0,0,0,0.08);',
      tooltipTextColor: CVA_LIGHT_COLORS.textPrimary,
      tooltipFontWeight: 'normal',

      axisLineColor: CVA_LIGHT_COLORS.borderLight,
      xAxisTextColor: CVA_LIGHT_COLORS.textSecondary,
      yAxisSplitLine: CVA_LIGHT_COLORS.borderLight,

      itemBorderColor: CVA_LIGHT_COLORS.green,
      lineStyle: 'solid',
      lineWidth: '4',
      lineGradFrom: CVA_LIGHT_COLORS.blue,
      lineGradTo: CVA_LIGHT_COLORS.green,
      lineShadow: 'rgba(22, 163, 74, 0.2)',

      areaGradFrom: CVA_LIGHT_COLORS.bgTertiary,
      areaGradTo: CVA_LIGHT_COLORS.bgTertiary,
      shadowLineDarkBg: 'rgba(0, 0, 0, 0)',
    },

    bubbleMap: {
      titleColor: CVA_LIGHT_COLORS.textPrimary,
      areaColor: CVA_LIGHT_COLORS.bgTertiary,
      areaHoverColor: CVA_LIGHT_COLORS.greenLight,
      areaBorderColor: CVA_LIGHT_COLORS.border,
    },

    profitBarAnimationEchart: {
      textColor: CVA_LIGHT_COLORS.textPrimary,

      firstAnimationBarColor: CVA_LIGHT_COLORS.blue,
      secondAnimationBarColor: CVA_LIGHT_COLORS.green,

      splitLineStyleOpacity: '1',
      splitLineStyleWidth: '1',
      splitLineStyleColor: CVA_LIGHT_COLORS.borderLight,

      tooltipTextColor: CVA_LIGHT_COLORS.textPrimary,
      tooltipFontWeight: 'normal',
      tooltipFontSize: '16',
      tooltipBg: CVA_LIGHT_COLORS.bgSecondary,
      tooltipBorderColor: CVA_LIGHT_COLORS.border,
      tooltipBorderWidth: '1',
      tooltipExtraCss: 'border-radius: 10px; padding: 4px 16px;',
    },

    trafficBarEchart: {
      gradientFrom: CVA_LIGHT_COLORS.statusWarning,
      gradientTo: '#f59e0b',
      shadow: CVA_LIGHT_COLORS.statusWarning,
      shadowBlur: '0',

      axisTextColor: CVA_LIGHT_COLORS.textPrimary,
      axisFontSize: '12',

      tooltipBg: CVA_LIGHT_COLORS.bgSecondary,
      tooltipBorderColor: CVA_LIGHT_COLORS.border,
      tooltipExtraCss: 'border-radius: 10px; padding: 4px 16px;',
      tooltipTextColor: CVA_LIGHT_COLORS.textPrimary,
      tooltipFontWeight: 'normal',
    },

    countryOrders: {
      countryBorderColor: CVA_LIGHT_COLORS.border,
      countryFillColor: CVA_LIGHT_COLORS.bgTertiary,
      countryBorderWidth: '1',
      hoveredCountryBorderColor: CVA_LIGHT_COLORS.green,
      hoveredCountryFillColor: 'rgba(22, 163, 74, 0.1)',
      hoveredCountryBorderWidth: '1',

      chartAxisLineColor: CVA_LIGHT_COLORS.borderLight,
      chartAxisTextColor: CVA_LIGHT_COLORS.textSecondary,
      chartAxisFontSize: '16',
      chartGradientTo: CVA_LIGHT_COLORS.green,
      chartGradientFrom: CVA_LIGHT_COLORS.greenLight,
      chartAxisSplitLine: CVA_LIGHT_COLORS.borderLight,
      chartShadowLineColor: CVA_LIGHT_COLORS.greenLight,

      chartLineBottomShadowColor: CVA_LIGHT_COLORS.green,

      chartInnerLineColor: CVA_LIGHT_COLORS.bgTertiary,
    },

    echarts: {
      bg: CVA_LIGHT_COLORS.bgSecondary,
      textColor: CVA_LIGHT_COLORS.textPrimary,
      axisLineColor: CVA_LIGHT_COLORS.textPrimary,
      splitLineColor: CVA_LIGHT_COLORS.borderLight,
      itemHoverShadowColor: 'rgba(22, 163, 74, 0.2)',
      tooltipBackgroundColor: CVA_LIGHT_COLORS.bgPrimary,
      areaOpacity: '0.7',
    },

    chartjs: {
      axisLineColor: CVA_LIGHT_COLORS.borderLight,
      textColor: CVA_LIGHT_COLORS.textPrimary,
    },

    orders: {
      tooltipBg: CVA_LIGHT_COLORS.bgPrimary,
      tooltipLineColor: 'rgba(0, 0, 0, 0)',
      tooltipLineWidth: '0',
      tooltipBorderColor: CVA_LIGHT_COLORS.border,
      tooltipExtraCss: 'border-radius: 10px; padding: 8px 24px;',
      tooltipTextColor: CVA_LIGHT_COLORS.textPrimary,
      tooltipFontWeight: 'normal',
      tooltipFontSize: '20',

      axisLineColor: CVA_LIGHT_COLORS.borderLight,
      axisFontSize: '16',
      axisTextColor: CVA_LIGHT_COLORS.textSecondary,
      yAxisSplitLine: CVA_LIGHT_COLORS.borderLight,

      itemBorderColor: CVA_LIGHT_COLORS.green,
      lineStyle: 'solid',
      lineWidth: '4',

      firstAreaGradFrom: CVA_LIGHT_COLORS.bgTertiary,
      firstAreaGradTo: CVA_LIGHT_COLORS.bgTertiary,
      firstShadowLineDarkBg: 'rgba(0, 0, 0, 0)',

      secondLineGradFrom: CVA_LIGHT_COLORS.green,
      secondLineGradTo: CVA_LIGHT_COLORS.greenLight,

      secondAreaGradFrom: 'rgba(22, 163, 74, 0.1)',
      secondAreaGradTo: 'rgba(22, 163, 74, 0)',
      secondShadowLineDarkBg: 'rgba(0, 0, 0, 0)',

      thirdLineGradFrom: CVA_LIGHT_COLORS.statusSuccess,
      thirdLineGradTo: '#10b981',

      thirdAreaGradFrom: 'rgba(16, 185, 129, 0.1)',
      thirdAreaGradTo: 'rgba(16, 185, 129, 0)',
      thirdShadowLineDarkBg: 'rgba(0, 0, 0, 0)',
    },

    profit: {
      bg: CVA_LIGHT_COLORS.bgSecondary,
      textColor: CVA_LIGHT_COLORS.textPrimary,
      axisLineColor: CVA_LIGHT_COLORS.borderLight,
      splitLineColor: CVA_LIGHT_COLORS.borderLight,
      areaOpacity: '1',

      axisFontSize: '16',
      axisTextColor: CVA_LIGHT_COLORS.textSecondary,

      firstLineGradFrom: CVA_LIGHT_COLORS.bgTertiary,
      firstLineGradTo: CVA_LIGHT_COLORS.bgTertiary,
      firstLineShadow: 'rgba(0, 0, 0, 0)',

      secondLineGradFrom: CVA_LIGHT_COLORS.blue,
      secondLineGradTo: CVA_LIGHT_COLORS.blue,
      secondLineShadow: 'rgba(29, 111, 164, 0.15)',

      thirdLineGradFrom: CVA_LIGHT_COLORS.green,
      thirdLineGradTo: CVA_LIGHT_COLORS.green,
      thirdLineShadow: 'rgba(22, 163, 74, 0.15)',
    },

    orderProfitLegend: {
      firstItem: CVA_LIGHT_COLORS.statusSuccess,
      secondItem: CVA_LIGHT_COLORS.green,
      thirdItem: CVA_LIGHT_COLORS.bgTertiary,
    },

    visitors: {
      tooltipBg: CVA_LIGHT_COLORS.bgPrimary,
      tooltipLineColor: 'rgba(0, 0, 0, 0)',
      tooltipLineWidth: '0',
      tooltipBorderColor: CVA_LIGHT_COLORS.border,
      tooltipExtraCss: 'border-radius: 10px; padding: 8px 24px;',
      tooltipTextColor: CVA_LIGHT_COLORS.textPrimary,
      tooltipFontWeight: 'normal',
      tooltipFontSize: '20',

      axisLineColor: CVA_LIGHT_COLORS.borderLight,
      axisFontSize: '16',
      axisTextColor: CVA_LIGHT_COLORS.textSecondary,
      yAxisSplitLine: CVA_LIGHT_COLORS.borderLight,

      itemBorderColor: CVA_LIGHT_COLORS.green,
      lineStyle: 'dotted',
      lineWidth: '6',
      lineGradFrom: CVA_LIGHT_COLORS.blue,
      lineGradTo: CVA_LIGHT_COLORS.blue,
      lineShadow: 'rgba(0, 0, 0, 0)',

      areaGradFrom: CVA_LIGHT_COLORS.blue,
      areaGradTo: CVA_LIGHT_COLORS.green,

      innerLineStyle: 'solid',
      innerLineWidth: '1',

      innerAreaGradFrom: CVA_LIGHT_COLORS.statusSuccess,
      innerAreaGradTo: CVA_LIGHT_COLORS.statusSuccess,
    },

    visitorsLegend: {
      firstIcon: CVA_LIGHT_COLORS.statusSuccess,
      secondIcon: CVA_LIGHT_COLORS.green,
    },

    visitorsPie: {
      firstPieGradientLeft: CVA_LIGHT_COLORS.statusSuccess,
      firstPieGradientRight: CVA_LIGHT_COLORS.statusSuccess,
      firstPieShadowColor: 'rgba(0, 0, 0, 0)',
      firstPieRadius: ['70%', '90%'],

      secondPieGradientLeft: CVA_LIGHT_COLORS.statusWarning,
      secondPieGradientRight: '#f59e0b',
      secondPieShadowColor: 'rgba(0, 0, 0, 0)',
      secondPieRadius: ['60%', '97%'],
      shadowOffsetX: '0',
      shadowOffsetY: '0',
    },

    visitorsPieLegend: {
      firstSection: CVA_LIGHT_COLORS.statusWarning,
      secondSection: CVA_LIGHT_COLORS.statusSuccess,
    },

    earningPie: {
      radius: ['65%', '100%'],
      center: ['50%', '50%'],

      fontSize: '22',

      firstPieGradientLeft: CVA_LIGHT_COLORS.statusSuccess,
      firstPieGradientRight: CVA_LIGHT_COLORS.statusSuccess,
      firstPieShadowColor: 'rgba(0, 0, 0, 0)',

      secondPieGradientLeft: CVA_LIGHT_COLORS.green,
      secondPieGradientRight: CVA_LIGHT_COLORS.green,
      secondPieShadowColor: 'rgba(0, 0, 0, 0)',

      thirdPieGradientLeft: CVA_LIGHT_COLORS.statusWarning,
      thirdPieGradientRight: CVA_LIGHT_COLORS.statusWarning,
      thirdPieShadowColor: 'rgba(0, 0, 0, 0)',
    },

    earningLine: {
      gradFrom: CVA_LIGHT_COLORS.blue,
      gradTo: CVA_LIGHT_COLORS.green,

      tooltipTextColor: CVA_LIGHT_COLORS.textPrimary,
      tooltipFontWeight: 'normal',
      tooltipFontSize: '16',
      tooltipBg: CVA_LIGHT_COLORS.bgSecondary,
      tooltipBorderColor: CVA_LIGHT_COLORS.border,
      tooltipBorderWidth: '1',
      tooltipExtraCss: 'border-radius: 10px; padding: 4px 16px;',
    },
  },
} as NbJSThemeOptions;
