import "@fontsource-variable/inter";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@mdi/font/css/materialdesignicons.css";
import "vuetify/styles";
import "./estilos.css";

import { createVuetify } from "vuetify";
import { es } from "vuetify/locale";

export default createVuetify({
  locale: {
    locale: "es",
    fallback: "en",
    messages: { es },
  },
  icons: {
    defaultSet: "mdi",
  },
  theme: {
    defaultTheme: "gdinamy",
    themes: {
      gdinamy: {
        dark: true,
        colors: {
          background: "#1B2470",
          surface: "#1C1F5C",
          primary: "#FFB547",
          "on-primary": "#231600",
          secondary: "#7CD4FF",
          "on-secondary": "#06213A",
          error: "#FFBDB6",
          "on-error": "#3A0705",
          info: "#7CD4FF",
          "on-info": "#06213A",
          success: "#63E2AC",
          "on-success": "#04291A",
          warning: "#FFD27A",
          "on-warning": "#2B1D00",
          "on-background": "#FFFFFF",
          "on-surface": "#FFFFFF",
        },
        variables: {
          "border-color": "#FFFFFF",
          "border-opacity": 0.18,
          "medium-emphasis-opacity": 0.82,
        },
      },
    },
  },
  defaults: {
    VContainer: { fluid: true },
    VBtn: { rounded: "pill", elevation: 0 },
    VBtnToggle: { rounded: "pill", color: "primary", variant: "outlined", divided: true },
    VCard: { rounded: "xl", elevation: 0, variant: "flat" },
    VTextField: { rounded: "lg", variant: "outlined", density: "comfortable" },
    VSelect: { rounded: "lg", variant: "outlined", density: "comfortable" },
    VTextarea: { rounded: "lg", variant: "outlined", density: "comfortable" },
    VAlert: { rounded: "lg" },
    VChip: { rounded: "pill" },
    VDataTable: { density: "comfortable" },
    VSnackbar: { rounded: "lg", location: "bottom right" },
  },
});
