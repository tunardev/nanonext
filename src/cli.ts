#!/usr/bin/env node
import { existsSync } from "node:fs"
import { writeFile } from "node:fs/promises"
import { join } from "node:path"
import { pathToFileURL } from "node:url"
import { parseArgs } from "node:util"

import { createBuilder, createServer, type InlineConfig } from "vite"

import { nanonext } from "./plugin.ts"
import { type RunningApp, serve } from "./serve.ts"

function createViteConfig(root: string): InlineConfig {
  return {
    root,
    configFile: false,
    cacheDir: join(root, "node_modules/.vite"),
    plugins: [nanonext()],
    logLevel: "warn",
  }
}

export async function startDevServer(
  root: string,
  port: number,
): Promise<RunningApp> {
  const server = await createServer({
    ...createViteConfig(root),
    server: { port },
  })
  await server.listen()

  const [url] = server.resolvedUrls?.local ?? []
  if (!url) throw new Error(`The dev server for ${root} has no local URL.`)

  return { url: url.replace(/\/$/, ""), close: () => server.close() }
}

export async function buildApp(root: string): Promise<void> {
  const builder = await createBuilder({
    ...createViteConfig(root),
    mode: "production",
  })
  await builder.buildApp()

  await writeFile(join(root, "dist/package.json"), '{ "type": "module" }\n')
}

export async function startProductionServer(
  root: string,
  port: number,
): Promise<RunningApp> {
  const serverEntryPath = join(root, "dist/rsc/index.js")
  if (!existsSync(serverEntryPath)) {
    throw new Error(`there is no build in ${root}.`)
  }

  const { default: serverEntry } = await import(
    pathToFileURL(serverEntryPath).href
  )
  return serve(serverEntry.fetch, port, join(root, "dist/client"))
}

async function runCli(args: string[]): Promise<void> {
  const { positionals, values } = parseArgs({
    args,
    allowPositionals: true,
    options: { port: { type: "string", default: "3000" } },
  })
  const [command] = positionals
  const root = process.cwd()

  if (!["dev", "build", "start"].includes(command ?? "")) {
    throw new Error(`unknown command "${command ?? ""}".`)
  }
  if (!existsSync(join(root, "app"))) {
    throw new Error(`there is no app folder in ${root}.`)
  }

  const port = Number(values.port)
  if (command !== "dev") process.env.NODE_ENV = "production"
  if (command === "build") return buildApp(root)

  const runningApp =
    command === "dev"
      ? await startDevServer(root, port)
      : await startProductionServer(root, port)
  console.log(`nanonext ${command} · ${runningApp.url}`)
}

if (import.meta.main) {
  runCli(process.argv.slice(2)).catch((error: Error) => {
    console.error(`nanonext: ${error.message}`)
    process.exit(2)
  })
}
