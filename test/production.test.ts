import { execFile, spawn } from "node:child_process"
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"

import { afterAll, beforeAll, describe, expect, test } from "vitest"

import { fetchText, fixtureRoot, openPage } from "./helpers.ts"

const execFileAsync = promisify(execFile)
const cliPath = fileURLToPath(new URL("../src/cli.ts", import.meta.url))

let appUrl: string
let stopApp: () => void

async function runCli(args: string[]) {
  try {
    const { stdout, stderr } = await execFileAsync("node", [cliPath, ...args], {
      cwd: fixtureRoot,
    })
    return { code: 0, stdout, stderr }
  } catch (error) {
    const { code, stdout, stderr } = error as {
      code: number
      stdout: string
      stderr: string
    }
    return { code, stdout, stderr }
  }
}

function startBuiltApp(): Promise<{ url: string; stop: () => void }> {
  const cliProcess = spawn("node", [cliPath, "start", "--port", "0"], {
    cwd: fixtureRoot,
  })
  return new Promise((resolve, reject) => {
    cliProcess.stdout.on("data", (chunk: Buffer) => {
      const url = /http:\/\/\S+/.exec(chunk.toString())?.[0]
      if (url) resolve({ url, stop: () => cliProcess.kill() })
    })
    cliProcess.on("exit", (code) =>
      reject(new Error(`nanonext start exited ${code}`)),
    )
  })
}

beforeAll(async () => {
  const buildResult = await runCli(["build"])
  expect(buildResult.code, buildResult.stderr).toBe(0)
  const builtApp = await startBuiltApp()
  appUrl = builtApp.url
  stopApp = builtApp.stop
}, 180_000)

afterAll(() => stopApp())

describe("nanonext CLI", () => {
  test("serves /posts/7 and hydrates the counter after a build", async () => {
    const html = await fetchText(`${appUrl}/posts/7?sort=new`)
    const { page, close } = await openPage(`${appUrl}/`)

    await page.click("nav button")

    const counter = await page.textContent("nav button")
    await close()
    expect(html).toContain("<h1>Post 7, sorted by new</h1>")
    expect(counter).toBe("Count: 1 (255,0,128)")
  })

  test("omits the error message from the production error page", async () => {
    const { page, close } = await openPage(`${appUrl}/broken`)

    await page.waitForSelector("text=Something broke")

    const main = await page.textContent("main")
    await close()
    expect(main).not.toContain("bad data")
  })

  test("excludes React development builds from the server bundle", async () => {
    const ssrBundle = await readFile(
      join(fixtureRoot, "dist/ssr/index.js"),
      "utf8",
    )

    expect(ssrBundle).not.toContain("react-dom-server.edge.development")
  })

  test("exits with code 2 for the unknown command serve", async () => {
    const result = await runCli(["serve"])

    expect(result).toEqual({
      code: 2,
      stdout: "",
      stderr: 'nanonext: unknown command "serve".\n',
    })
  })
})
