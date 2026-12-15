import { execFile } from "node:child_process"
import { cp, mkdtemp, realpath, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"

import { afterAll, beforeAll, describe, expect, test } from "vitest"

import { fixtureRoot, openPage, startCli } from "./helpers.ts"

const execFileAsync = promisify(execFile)
const packageRoot = fileURLToPath(new URL("..", import.meta.url))

let appRoot: string
let cliPath: string

async function navigateToPost(command: "dev" | "start") {
  const app = await startCli(cliPath, command, appRoot)
  try {
    const { page, rscRequests, close } = await openPage(`${app.url}/`)
    await page.click("nav >> text=Post")
    await page.waitForSelector("text=Post 7, sorted by new")
    await close()
    return rscRequests.map((url) => url.replace(app.url, ""))
  } finally {
    app.stop()
  }
}

beforeAll(async () => {
  appRoot = await realpath(await mkdtemp(join(tmpdir(), "nanonext-")))
  cliPath = join(appRoot, "node_modules/.bin/nanonext")
  await cp(join(fixtureRoot, "app"), join(appRoot, "app"), { recursive: true })
  await writeFile(join(appRoot, "package.json"), '{ "private": true }\n')

  const tarballPath = join(appRoot, "nanonext.tgz")
  await execFileAsync("pnpm", ["pack", "--out", tarballPath], {
    cwd: packageRoot,
  })
  await execFileAsync(
    "npm",
    [
      "install",
      tarballPath,
      "react@19.3.1",
      "react-dom@19.3.1",
      "@types/react@19.3.4",
    ],
    { cwd: appRoot },
  )
}, 180_000)

afterAll(() => rm(appRoot, { recursive: true, force: true }))

describe("Installed package", () => {
  test("navigates client-side under nanonext dev", async () => {
    expect(await navigateToPost("dev")).toEqual(["/posts/7?sort=new"])
  })

  test("navigates client-side after nanonext build and start", async () => {
    await execFileAsync("node", [cliPath, "build"], { cwd: appRoot })

    expect(await navigateToPost("start")).toEqual(["/posts/7?sort=new"])
  })

  test("typechecks an app that imports Link", async () => {
    const pagePath = join(appRoot, "typed-page.tsx")
    await writeFile(
      pagePath,
      'import Link from "nanonext/link"\nexport default () => <Link href="/">Home</Link>\n',
    )

    const { stdout } = await execFileAsync(
      join(packageRoot, "node_modules/.bin/tsc"),
      [
        ...["--noEmit", "--strict", "--skipLibCheck", "--ignoreConfig"],
        ...["--jsx", "react-jsx", "--module", "esnext"],
        ...["--moduleResolution", "bundler", pagePath],
      ],
      { cwd: appRoot },
    ).catch((error: { stdout: string }) => error)

    expect(stdout).toBe("")
  })
})
