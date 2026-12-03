import { NbJSThemeOptions, DEFAULT_THEME as baseTheme } from '@nebular/theme';

const baseThemeVariables = baseTheme.variables;

// CVA Light Theme - Clear & Calm for Older Users
const CVA_LIGHT_COLORS = {
  // Primary Blue
  blueDark: '#004577',
  blue: '#006699',
  blueLight: '#4e8bcc',
  
  // Natural Green
  greenDark: '#008554',
  green: '#00a86b',
  greenLight: '#2a8f83',
  
  // Accents & Secondary
  accent: '#19497c',
  accentAlt: '#ff9933',
  secondaryGray: 'rgba(234, 181, 116, 0.79)',
  
  // Light Backgrounds
  bgPrimary: '#ffffff',
  bgSecondary: '#f9f9f9',
  bgTertiary: '#f1f5f9',
  
  // Text colors for light theme
  textPrimary: '#004577',
  textSecondary: '#475569',
  textMuted: '#94a3b8',

  // Status colors
  statusSuccess: '#00a86b',
  statusInfo: '#2196f3',
  statusWarning: '#ff9933',
  statusDanger: '#f44336',
  
  // Borders & effects
  border: '#e0e0e0',
  borderLight: '#e0e0e0',
  shadowCard: '0 4px 20px rgba(0, 69, 119, 0.10)',
  shadowHeader: '0 1px 4px rgba(0, 0, 0, 0.07)',
};

export const CVA_LIGHT_THEME = {
  name: 'cva-light',
  base: 'default',
  variables: {
    // Primary colors (Blue)
    colorPrimary100: '#e6f0f7',
    colorPrimary200: '#b3cce2',
    colorPrimary300: '#80a8cc',
    colorPrimary400: '#4d85b8',
    colorPrimary500: CVA_LIGHT_COLORS.blue,
    colorPrimary600: CVA_LIGHT_COLORS.blueDark,
    colorPrimary700: '#003a63',
    colorPrimary800: '#002d4d',
    colorPrimary900: '#001f38',
    
    // Success color
    colorSuccess100: '#e8f5e9',
    colorSuccess200: '#c8e6c9',
    colorSuccess300: '#a5d6a7',
    colorSuccess400: '#81c784',
    colorSuccess500: CVA_LIGHT_COLORS.statusSuccess,
    colorSuccess600: '#43a047',
    colorSuccess700: '#388e3c',
    colorSuccess800: '#2e7d32',
    colorSuccess900: '#1b5e20',
    
    // Info color (Blue)
    colorInfo100: '#e3f2fd',
    colorInfo200: '#bbdefb',
    colorInfo300: '#90caf9',
    colorInfo400: '#64b5f6',
    colorInfo500: CVA_LIGHT_COLORS.statusInfo,
    colorInfo600: '#1e88e5',
    colorInfo700: '#1976d2',
    colorInfo800: '#1565c0',
    colorInfo900: '#0d47a1',
    
    // Warning color (Amber/Yellow)
    colorWarning100: '#fff8e1',
    colorWarning200: '#ffecb3',
    colorWarning300: '#ffe082',
    colorWarning400: '#ffd54f',
    colorWarning500: CVA_LIGHT_COLORS.statusWarning,
    colorWarning600: '#fb8c00',
    colorWarning700: '#f57c00',
    colorWarning800: '#ef6c00',
    colorWarning900: '#e65100',
    
    // Danger color (Red)
    colorDanger100: '#ffebee',
    colorDanger200: '#ffcdd2',
    colorDanger300: '#ef9a9a',
    colorDanger400: '#e57373',
    colorDanger500: CVA_LIGHT_COLORS.statusDanger,
    colorDanger600: '#e53935',
    colorDanger700: '#d32f2f',
    colorDanger800: '#c62828',
    colorDanger900: '#b71c1c',
    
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
    menuItemActiveBackgroundColor: 'linear-gradient(135deg, #1f5f8b 0%, #1e6f8f 35%, #1f7f8a 60%, #2a8f83 80%, #3aa08a 100%)',
    menuItemActiveBg: 'linear-gradient(135deg, #1f5f8b 0%, #1e6f8f 35%, #1f7f8a 60%, #2a8f83 80%, #3aa08a 100%)',
    menuItemActiveTextColor: '#ffffff',
    menuItemHoverBackgroundColor: CVA_LIGHT_COLORS.bgSecondary,
    menuItemHoverTextColor: CVA_LIGHT_COLORS.blue,
    menuItemIconActiveColor: '#ffffff',
    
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
    buttonPrimaryBackgroundColor: 'linear-gradient(135deg, #004577, #006699)',
    buttonPrimaryTextColor: '#ffffff',
    buttonPrimaryHoverBackgroundColor: 'linear-gradient(135deg, #19497c, #4e8bcc)',
    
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
      shadowColor: 'rgba(0, 102, 153, 0.15)',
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
      lineShadow: 'rgba(0, 102, 153, 0.2)',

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
      gradientTo: '#ff9800',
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
      hoveredCountryFillColor: 'rgba(0, 102, 153, 0.1)',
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
      itemHoverShadowColor: 'rgba(0, 102, 153, 0.2)',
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

      secondAreaGradFrom: 'rgba(0, 102, 153, 0.1)',
      secondAreaGradTo: 'rgba(0, 102, 153, 0)',
      secondShadowLineDarkBg: 'rgba(0, 0, 0, 0)',

      thirdLineGradFrom: CVA_LIGHT_COLORS.statusSuccess,
      thirdLineGradTo: '#4caf50',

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
      secondLineShadow: 'rgba(25, 73, 124, 0.15)',

      thirdLineGradFrom: CVA_LIGHT_COLORS.green,
      thirdLineGradTo: CVA_LIGHT_COLORS.green,
      thirdLineShadow: 'rgba(0, 102, 153, 0.15)',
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
      secondPieGradientRight: '#ff9800',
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
