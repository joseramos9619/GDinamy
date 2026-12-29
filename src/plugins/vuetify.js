import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/chakra-petch/500.css";
import "@fontsource/chakra-petch/600.css";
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
          background: "#101A3F",
          surface: "#17234F",
          "superficie-alta": "#2A3A75",
          primary: "#FFB547",
          "on-primary": "#231600",
          secondary: "#7CD4FF",
          "on-secondary": "#06213A",
          error: "#FF8A80",
          "on-error": "#3A0705",
          info: "#7CD4FF",
          "on-info": "#06213A",
          success: "#63E2AC",
          "on-success": "#04291A",
          warning: "#FFD27A",
          "on-warning": "#2B1D00",
          "on-background": "#EAEEFF",
          "on-surface": "#EAEEFF",
        },
        variables: {
          "border-color": "#8FA3E8",
          "border-opacity": 0.22,
          "medium-emphasis-opacity": 0.74,
        },
      },
    },
  },
  defaults: {
    VContainer: { fluid: true },
    VBtn: { rounded: "lg", elevation: 0 },
    VBtnToggle: { color: "primary", variant: "outlined", divided: true },
    VCard: { rounded: "lg", elevation: 0, variant: "flat" },
    VTextField: { variant: "outlined", density: "comfortable" },
    VSelect: { variant: "outlined", density: "comfortable" },
    VTextarea: { variant: "outlined", density: "comfortable" },
    VChip: { rounded: "pill" },
    VDataTable: { density: "comfortable" },
    VSnackbar: { location: "bottom right" },
  },
});
