/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ADMOB_APP_ID: string;
  readonly VITE_ADMOB_BANNER_UNIT_ID: string;
  readonly VITE_ADMOB_NATIVE_UNIT_ID: string;
  readonly VITE_ADMOB_VIDEO_UNIT_ID: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
