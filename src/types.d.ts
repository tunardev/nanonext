/// <reference types="vite/client" />
/// <reference types="@vitejs/plugin-rsc/types" />

declare module "virtual:nanonext/routes" {
  export const routeModules: import("./rsc/page-tree.tsx").RouteModules
}
