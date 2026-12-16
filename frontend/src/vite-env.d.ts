/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Backend origin for a deployed build, e.g. https://orun-api.onrender.com. Unset in dev (Vite proxy). */
  readonly VITE_API_URL?: string
}
