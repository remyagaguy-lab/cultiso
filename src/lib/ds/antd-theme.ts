// Adaptateur Ant Design 6 : aligné sur Cultiso DS v3 (« Lin Minéral & Basalte »).
import { theme, type ThemeConfig } from "antd";
import light from "@/styles/ds/antd-cultiso-light.json";
import dark from "@/styles/ds/antd-cultiso-dark.json";

const FONT_TEXT =
  "var(--font-inter), 'Inter', var(--font-plus-jakarta), 'Plus Jakarta Sans', system-ui, sans-serif";
const FONT_TITLE =
  "var(--font-plus-jakarta), 'Plus Jakarta Sans', var(--font-inter), system-ui, sans-serif";

function build(src: typeof light, algorithm: ThemeConfig["algorithm"]): ThemeConfig {
  const { wireframe: _w, controlHeight: _h, ...token } = src.token;
  void _w;
  void _h;

  const isDark = src.theme === "dark";
  const surfaceCanvas = src.token.colorBgBase;
  const surfaceRaised = src.token.colorBgContainer;
  const surfaceSunken = src.token.colorBgLayout;
  const surfaceOverlay = src.token.colorBgElevated;
  const borderDefault = src.token.colorBorderSecondary;
  const borderInput = src.token.colorBorder;
  const textDefault = src.token.colorText;
  const textSubtle = src.token.colorTextSecondary;
  const actionPrimary = src.token.colorPrimary;
  const onActionPrimary = src.token.colorTextLightSolid;
  const brandAccent = src.cultiso.brandAccent;
  const brandLink = src.token.colorLink;
  const selectedBg = src.cultiso.backgroundSelected;

  return {
    algorithm,
    token: {
      ...token,
      colorPrimary: actionPrimary,
      colorLink: brandLink,
      colorLinkHover: src.token.colorLinkHover,
      colorBgBase: surfaceCanvas,
      colorBgContainer: surfaceRaised,
      colorBgLayout: surfaceSunken,
      colorBgElevated: surfaceOverlay,
      colorBorder: borderInput,
      colorBorderSecondary: borderDefault,
      colorTextBase: textDefault,
      colorText: textDefault,
      colorTextSecondary: textSubtle,
      colorTextPlaceholder: src.cultiso.placeholderText,
      colorTextLightSolid: onActionPrimary,
      colorIcon: textSubtle,
      colorIconHover: textDefault,
      fontFamily: FONT_TEXT,
      controlHeight: 34,
      borderRadius: 10,
      boxShadow: isDark
        ? "0 18px 44px rgba(10, 12, 11, 0.56), 0 4px 12px rgba(10, 12, 11, 0.34)"
        : "0 14px 36px rgba(21, 24, 22, 0.09), 0 2px 8px rgba(21, 24, 22, 0.05)",
      boxShadowSecondary: isDark
        ? "0 10px 28px rgba(10, 12, 11, 0.44)"
        : "0 6px 20px rgba(21, 24, 22, 0.06)",
    },
    components: {
      Typography: { fontFamily: FONT_TITLE },
      Card: {
        borderRadiusLG: 16,
        colorBgContainer: surfaceRaised,
        colorBorderSecondary: borderDefault,
        boxShadowTertiary: "none",
      },
      Table: {
        borderRadius: 12,
        colorBgContainer: surfaceRaised,
        headerBg: src.cultiso.tableHeaderBackground,
        headerColor: textSubtle,
        rowHoverBg: src.cultiso.tableRowHover,
        borderColor: borderDefault,
      },
      Input: {
        borderRadius: 10,
        borderRadiusLG: 12,
        controlHeight: 36,
        controlHeightLG: 40,
        colorBgContainer: src.cultiso.inputBg,
        colorBorder: borderDefault,
        activeBorderColor: brandLink,
        hoverBorderColor: borderInput,
        activeShadow: "none",
      },
      Select: {
        borderRadius: 10,
        borderRadiusLG: 12,
        controlHeight: 36,
        controlHeightLG: 40,
        selectorBg: src.cultiso.inputBg,
        colorBgContainer: src.cultiso.inputBg,
        colorBgElevated: surfaceOverlay,
        colorBorder: borderDefault,
        colorText: textDefault,
        colorTextPlaceholder: src.cultiso.placeholderText,
        optionSelectedBg: selectedBg,
        optionSelectedColor: src.cultiso.textSelected,
        optionActiveBg: src.cultiso.optionActiveBg,
      },
      Button: {
        borderRadius: 9999,
        borderRadiusLG: 9999,
        borderRadiusSM: 9999,
        controlHeight: 34,
        controlHeightLG: 40,
        controlHeightSM: 28,
        paddingInline: 15,
        paddingInlineLG: 20,
        paddingInlineSM: 12,
        fontWeight: 600,
        colorPrimary: actionPrimary,
        colorPrimaryHover: src.cultiso.actionHover,
        colorPrimaryActive: src.cultiso.actionActive,
        defaultBg: surfaceRaised,
        defaultColor: textDefault,
        defaultBorderColor: borderDefault,
        defaultHoverBg: src.cultiso.defaultHoverBg,
        defaultHoverColor: textDefault,
        defaultHoverBorderColor: borderInput,
        primaryColor: onActionPrimary,
        primaryShadow: "none",
        defaultShadow: "none",
      },
      Tabs: {
        inkBarColor: brandAccent,
        itemActiveColor: brandAccent,
        itemSelectedColor: src.cultiso.textSelected,
        itemHoverColor: textDefault,
      },
      Checkbox: {
        colorPrimary: brandAccent,
        colorPrimaryHover: brandAccent,
        colorWhite: src.cultiso.onBrandAccent,
      },
      Radio: {
        colorPrimary: brandAccent,
        colorPrimaryHover: brandAccent,
        dotColorDisabled: src.token.colorTextDisabled,
      },
      Switch: {
        colorPrimary: brandAccent,
        colorPrimaryHover: brandAccent,
      },
      Tag: {
        borderRadiusSM: 9999,
      },
      Modal: {
        borderRadiusLG: 20,
        contentBg: surfaceRaised,
        headerBg: surfaceRaised,
      },
      Drawer: {
        colorBgElevated: surfaceRaised,
        colorText: textDefault,
        colorIcon: textSubtle,
      },
      Popover: {
        colorBgElevated: surfaceOverlay,
        colorText: textDefault,
        borderRadiusLG: 16,
      },
      Tooltip: {
        colorBgSpotlight: src.cultiso.tooltipBackground,
        colorTextLightSolid: src.cultiso.tooltipText,
        borderRadius: 10,
      },
    },
  };
}

export const antdThemes = {
  light: build(light, theme.defaultAlgorithm),
  dark: build(dark, theme.darkAlgorithm),
};

export const antdTheme = antdThemes.light;
