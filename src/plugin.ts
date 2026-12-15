import { fileURLToPath } from "node:url"

import react from "@vitejs/plugin-react"
import rsc from "@vitejs/plugin-rsc"
import type { Plugin } from "vite"

const routesModuleId = "virtual:nanonext/routes"

function resolveEntryPath(relativePath: string): string {
  return fileURLToPath(new URL(relativePath, import.meta.url))
}

function createRscDependenciesPlugin(): Plugin {
  return {
    name: "nanonext:rsc-deps",
    configEnvironment(_name, config) {
      const optimizeDeps = config.optimizeDeps
      if (!optimizeDeps?.include) return

      optimizeDeps.include = optimizeDeps.include.map((id) =>
        id.startsWith("@vitejs/plugin-rsc/") ? `nanonext > ${id}` : id,
      )
    },
  }
}

function createServerOutputPlugin(): Plugin {
  return {
    name: "nanonext:server-output",
    apply: "build",
    configEnvironment(name) {
      if (name !== "rsc" && name !== "ssr") return

      const outputOptions = {
        entryFileNames: "[name].js",
        chunkFileNames: "assets/[name]-[hash].js",
      }
      return {
        define: { "process.env.NODE_ENV": JSON.stringify("production") },
        build: { rollupOptions: { output: outputOptions } },
      }
    },
  }
}

function createRoutesPlugin(): Plugin {
  return {
    name: "nanonext:routes",
    resolveId(id) {
      if (id === routesModuleId) return `\0${routesModuleId}`
    },
    load(id) {
      if (id !== `\0${routesModuleId}`) return
      return `export const routeModules = import.meta.glob("/app/**/{page,layout,loading,error,not-found}.tsx")`
    },
  }
}

export function nanonext(): Plugin[] {
  return [
    ...rsc({
      entries: {
        rsc: resolveEntryPath("../src/rsc/entry.tsx"),
        ssr: resolveEntryPath("../src/ssr/entry.tsx"),
        client: resolveEntryPath("../src/browser/entry.tsx"),
      },
    }),
    ...react(),
    createRscDependenciesPlugin(),
    createServerOutputPlugin(),
    createRoutesPlugin(),
  ]
}
