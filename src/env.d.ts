/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_RESULTS_ENDPOINT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare global {
  interface Window {
    QUESTIONNAIRE_RESULTS_ENDPOINT?: string;
  }
}
export {};
