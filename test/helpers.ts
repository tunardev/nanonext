import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"

import { chromium } from "playwright"

declare global {
  interface Window {
    marker?: number
  }
}

import { startDevServer } from "../src/cli.ts"

export const fixtureRoot = fileURLToPath(new URL("./fixture", import.meta.url))

export function startApp() {
  return startDevServer(fixtureRoot, 0)
}

export function startCli(
  cliPath: string,
  command: "dev" | "start",
  root: string,
): Promise<{ url: string; stop: () => void }> {
  const cliProcess = spawn("node", [cliPath, command, "--port", "0"], {
    cwd: root,
  })
  return new Promise((resolve, reject) => {
    cliProcess.stdout.on("data", (chunk: Buffer) => {
      const url = /http:\/\/\S+/.exec(chunk.toString())?.[0]
      if (url) resolve({ url, stop: () => cliProcess.kill() })
    })
    cliProcess.on("exit", (code) =>
      reject(new Error(`nanonext ${command} exited ${code}`)),
    )
  })
}

export async function fetchText(url: string): Promise<string> {
  return (await fetch(url)).text()
}

export async function openPage(
  url: string,
  options: { javaScriptEnabled?: boolean } = {},
) {
  const browser = await chromium.launch()
  const context = await browser.newContext({
    javaScriptEnabled: options.javaScriptEnabled ?? true,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(15_000)
  const rscRequests: string[] = []
  page.on("request", (request) => {
    if (request.headers().rsc === "1") rscRequests.push(request.url())
  })
  await page.goto(url)
  if (options.javaScriptEnabled ?? true) {
    await page.waitForFunction(() =>
      [
        ...document.querySelectorAll(
          "a[href], button, input:not([type=hidden]), form",
        ),
      ].every((element) =>
        Object.keys(element).some((key) => key.startsWith("__reactProps")),
      ),
    )
  }
  return { page, rscRequests, close: () => browser.close() }
}

export async function readHtmlChunks(url: string): Promise<string[]> {
  const response = await fetch(url)
  const decoder = new TextDecoder()
  const chunks: string[] = []
  for await (const chunk of response.body ?? []) {
    chunks.push(decoder.decode(chunk, { stream: true }))
  }

  return chunks
}
