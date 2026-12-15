import { readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"

import type { Page } from "playwright"
import { afterAll, beforeAll, describe, expect, test } from "vitest"

import {
  fetchText,
  fixtureRoot,
  openPage,
  readHtmlChunks,
  startApp,
} from "./helpers.ts"

let app: Awaited<ReturnType<typeof startApp>>

beforeAll(async () => {
  app = await startApp()
  await readHtmlChunks(`${app.url}/slow`)
})

afterAll(() => app.close())

async function delayRscRequests(
  page: Page,
  pathname: string,
  delayMilliseconds: number,
) {
  await page.route(
    (url) => url.pathname === pathname,
    async (route) => {
      if (route.request().headers().rsc === "1") {
        await new Promise((resolve) => setTimeout(resolve, delayMilliseconds))
      }
      await route.continue()
    },
  )
}

describe("Routing", () => {
  test("renders /posts/7?sort=new with the metadata title Post", async () => {
    const html = await fetchText(`${app.url}/posts/7?sort=new`)

    expect(html).toContain("<h1>Post 7, sorted by new</h1>")
    expect(html).toContain("<title>Post</title>")
  })

  test("returns 404 with the not-found page for /missing", async () => {
    const response = await fetch(`${app.url}/missing`)

    expect(response.status).toBe(404)
    expect(await response.text()).toContain(
      "<h1>404: This page could not be found.</h1>",
    )
  })
})

describe("Streaming", () => {
  test("streams the loading.tsx fallback before the /slow page content", async () => {
    const chunks = await readHtmlChunks(`${app.url}/slow`)

    const loading = chunks.findIndex((chunk) =>
      chunk.includes("Loading slow page"),
    )
    const content = chunks.findIndex((chunk) => chunk.includes("<h1>Slow</h1>"))
    expect(loading).toBeGreaterThanOrEqual(0)
    expect(content).toBeGreaterThan(loading)
  })

  test("returns 200 for /slow after an earlier request aborts mid-stream", async () => {
    const controller = new AbortController()

    const response = await fetch(`${app.url}/slow`, {
      signal: controller.signal,
    })
    await response.body?.getReader().read()
    controller.abort()
    await new Promise((resolve) => setTimeout(resolve, 800))

    expect((await fetch(`${app.url}/slow`)).status).toBe(200)
  })
})

describe("Client-side navigation", () => {
  test("navigates to /posts/7 with one RSC request and preserves the layout state", async () => {
    const { page, rscRequests, close } = await openPage(`${app.url}/`)
    await page.evaluate(() => (window.marker = 1))

    await page.click("button:text('Count')")
    await page.click("nav >> text=Post")
    await page.waitForSelector("text=Post 7, sorted by new")

    const marker = await page.evaluate(() => window.marker)
    const counter = await page.textContent("nav button")
    await close()
    expect(marker).toBe(1)
    expect(counter).toBe("Count: 1 (255,0,128)")
    expect(rscRequests).toEqual([`${app.url}/posts/7?sort=new`])
  })

  test("keeps the page at / when a link is opened in a new tab", async () => {
    const { page, close } = await openPage(`${app.url}/`)

    await page.click("nav >> text=Post", { modifiers: ["ControlOrMeta"] })
    await page.waitForTimeout(300)

    const url = page.url()
    await close()
    expect(url).toBe(`${app.url}/`)
  })

  test("renders the latest clicked page when an earlier response arrives later", async () => {
    const { page, close } = await openPage(`${app.url}/`)
    await delayRscRequests(page, "/slow", 1500)

    await page.click("nav >> text=Slow")
    await page.waitForTimeout(100)
    await page.click("nav >> text=Post")
    await page.waitForTimeout(2500)

    const heading = await page.textContent("h1")
    await close()
    expect(heading).toBe("Post 7, sorted by new")
  })

  test("scrolls to #bottom after navigating to /long#bottom", async () => {
    const { page, close } = await openPage(`${app.url}/`)

    await page.click("nav >> text=Long")
    await page.waitForSelector("h1:text('Long')")
    await page.waitForTimeout(300)

    const scrollY = await page.evaluate(() => window.scrollY)
    await close()
    expect(scrollY).toBeGreaterThan(1000)
  })
})

describe("Error pages", () => {
  test("displays the error page for /broken and clears it after navigating home", async () => {
    const { page, close } = await openPage(`${app.url}/`)

    await page.click("nav >> text=Broken")
    await page.waitForSelector("text=Something broke: bad data")
    await page.click("nav >> text=Home")
    await page.waitForSelector("h1:text('Home')")

    const main = await page.textContent("main")
    await close()
    expect(main).not.toContain("Something broke")
  })
})

describe("Server Actions", () => {
  test("adds a note without JavaScript", async () => {
    const { page, close } = await openPage(`${app.url}/`, {
      javaScriptEnabled: false,
    })

    await page.fill("input[name=text]", "Call mom")
    await page.click("text=Add")
    await page.waitForLoadState("load")

    const list = await page.textContent("ul")
    await close()
    expect(list).toContain("Call mom")
  })

  test("adds a note with JavaScript enabled", async () => {
    const { page, close } = await openPage(`${app.url}/`)

    await page.fill("input[name=text]", "Buy milk")
    await page.click("text=Add")

    await page.waitForSelector("li:text('Buy milk')")
    await close()
  })

  test("returns 403 for an action request from another origin", async () => {
    const response = await fetch(`${app.url}/`, {
      method: "POST",
      headers: { origin: "http://evil.example", "x-rsc-action": "any" },
      body: "[]",
    })

    expect(response.status).toBe(403)
  })
})

describe("Hot reload", () => {
  test("updates the open page when its file changes", async () => {
    const pagePath = join(fixtureRoot, "app/long/page.tsx")
    const originalSource = await readFile(pagePath, "utf8")
    const { page, close } = await openPage(`${app.url}/long`)

    try {
      for (let attempt = 1; attempt <= 5; attempt++) {
        await writeFile(
          pagePath,
          originalSource.replace("<h1>Long</h1>", "<h1>Edited</h1>"),
        )
        const isUpdated = await page
          .waitForSelector("h1:text('Edited')", { timeout: 3_000 })
          .then(
            () => true,
            () => false,
          )
        if (isUpdated) break
        if (attempt === 5) {
          throw new Error("The page still shows Long after 5 saves.")
        }
      }
    } finally {
      await writeFile(pagePath, originalSource)
      await close()
    }
  })
})
