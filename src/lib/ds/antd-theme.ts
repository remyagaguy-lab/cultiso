// Thème Ant Design 6 du design system Cultiso v1 (19/12/2026), calculé à partir des mêmes jetons que les variables CSS
// (src/design-system/jetons.ts, généré depuis tokens.json) : une seule source de valeurs, deux thèmes (Clair, Nuit).
import { theme, type ThemeConfig } from "antd";
import { ombres, roles, type ThemeId } from "@/design-system/jetons";

const FONT_TEXT = "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif";
const FONT_TITRE = "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif";

function build(id: ThemeId): ThemeConfig {
  const r = roles[id];
  const sombre = id === "dark";
  // Une carte posée sur la page : surface-container-lowest en Clair, un niveau de surface plus haut en Nuit.
  const carte = sombre ? r["surface-container-low"] : r["surface-container-lowest"];
  const superpose = sombre ? r["surface-container"] : r["surface-container-lowest"];
  const champ = carte;

  return {
    algorithm: sombre ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      colorPrimary: r.primary,
      colorSuccess: r.success,
      colorWarning: r.warning,
      colorError: r.error,
      colorInfo: r.info,
      colorBgBase: r.surface,
      colorBgLayout: r.surface,
      colorBgContainer: carte,
      colorBgElevated: superpose,
      colorTextBase: r["on-surface"],
      colorText: r["on-surface"],
      colorTextSecondary: r["on-surface-variant"],
      colorTextTertiary: r["on-surface-muted"],
      colorTextQuaternary: r["on-surface-muted"],
      colorTextPlaceholder: r["on-surface-muted"],
      colorTextDisabled: r["on-surface-muted"],
      colorTextLightSolid: r["on-primary"],
      colorBorder: r.outline,
      colorBorderSecondary: r["outline-variant"],
      colorSplit: r["outline-variant"],
      colorLink: r.primary,
      colorLinkHover: r["primary-hover"],
      colorLinkActive: r["primary-hover"],
      colorIcon: r["on-surface-variant"],
      colorIconHover: r["on-surface"],
      controlOutline: r["focus-ring"],
      colorFillSecondary: r["surface-container"],
      colorFillTertiary: r["surface-container-low"],
      colorFillQuaternary: r["surface-container-low"],
      fontFamily: FONT_TEXT,
      fontSize: 16,
      fontSizeSM: 14,
      lineHeight: 1.5,
      borderRadius: 8,
      borderRadiusSM: 4,
      borderRadiusLG: 12,
      controlHeight: 44,
      controlHeightLG: 48,
      controlHeightSM: 36,
      motionDurationFast: "0.15s",
      motionDurationMid: "0.25s",
      motionDurationSlow: "0.4s",
      motionEaseInOut: "cubic-bezier(0.2, 0, 0, 1)",
      motionEaseOut: "cubic-bezier(0.05, 0.7, 0.1, 1)",
      boxShadow: ombres["elev-3"][id],
      boxShadowSecondary: ombres["elev-2"][id],
      wireframe: false,
    },
    components: {
      Typography: { fontFamilyCode: FONT_TEXT, titleMarginTop: 0 },
      Button: {
        borderRadius: 8,
        borderRadiusLG: 8,
        borderRadiusSM: 8,
        fontWeight: 600,
        paddingInline: 20,
        paddingInlineLG: 24,
        paddingInlineSM: 16,
        colorPrimary: r.primary,
        colorPrimaryHover: r["primary-hover"],
        colorPrimaryActive: r["primary-hover"],
        primaryColor: r["on-primary"],
        primaryShadow: "none",
        defaultShadow: "none",
        dangerShadow: "none",
        defaultBg: "transparent",
        defaultColor: r.primary,
        defaultBorderColor: r.outline,
        defaultHoverBg: r["primary-container"],
        defaultHoverColor: r["on-primary-container"],
        defaultHoverBorderColor: r.primary,
        defaultActiveBg: r["primary-container"],
        textHoverBg: r["primary-container"],
      },
      Card: {
        borderRadiusLG: 12,
        colorBgContainer: carte,
        colorBorderSecondary: r["outline-variant"],
        boxShadowTertiary: "none",
        headerFontSize: 18,
      },
      Table: {
        borderRadius: 12,
        fontSize: 15,
        colorBgContainer: carte,
        headerBg: r["surface-container-low"],
        headerColor: r["on-surface-variant"],
        headerSplitColor: "transparent",
        rowHoverBg: r["surface-container-low"],
        borderColor: r["outline-variant"],
      },
      Input: {
        borderRadius: 8,
        borderRadiusLG: 8,
        borderRadiusSM: 8,
        colorBgContainer: champ,
        colorBorder: r.outline,
        activeBorderColor: r.primary,
        hoverBorderColor: r.primary,
        activeShadow: `0 0 0 1px ${r.primary}`,
      },
      Select: {
        borderRadius: 8,
        borderRadiusLG: 8,
        borderRadiusSM: 8,
        selectorBg: champ,
        colorBgContainer: champ,
        colorBgElevated: superpose,
        colorBorder: r.outline,
        optionSelectedBg: r["primary-container"],
        optionSelectedColor: r["on-primary-container"],
        optionActiveBg: r["surface-container-low"],
      },
      Tabs: {
        inkBarColor: r.primary,
        itemActiveColor: r.primary,
        itemSelectedColor: r.primary,
        itemHoverColor: r["on-surface"],
        itemColor: r["on-surface-variant"],
      },
      Checkbox: { colorPrimary: r.primary, colorPrimaryHover: r["primary-hover"], colorWhite: r["on-primary"], borderRadiusSM: 4 },
      Radio: { colorPrimary: r.primary, colorPrimaryHover: r["primary-hover"] },
      Switch: { colorPrimary: r.primary, colorPrimaryHover: r["primary-hover"] },
      Tag: { borderRadiusSM: 4 },
      Modal: { borderRadiusLG: 16, contentBg: superpose, headerBg: superpose, titleFontSize: 22 },
      Drawer: { colorBgElevated: superpose, colorText: r["on-surface"], colorIcon: r["on-surface-variant"] },
      Popover: { colorBgElevated: superpose, colorText: r["on-surface"], borderRadiusLG: 12 },
      Tooltip: { colorBgSpotlight: r["inverse-surface"], colorTextLightSolid: r["inverse-on-surface"], borderRadius: 8 },
      Message: { contentBg: r["inverse-surface"], colorText: r["inverse-on-surface"] },
      Alert: { borderRadiusLG: 12 },
      Progress: { defaultColor: r.primary },
    },
  };
}

export const antdThemes = {
  light: build("light"),
  dark: build("dark"),
};

export const antdTheme = antdThemes.light;
