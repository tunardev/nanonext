import { fileURLToPath } from "node:url"

import { afterAll, beforeAll, describe, expect, test } from "vitest"

import { startDevServer } from "../../../src/cli.ts"
import { readHtmlChunks } from "../../../test/helpers.ts"

const root = fileURLToPath(new URL("..", import.meta.url))

let app: Awaited<ReturnType<typeof startDevServer>>

beforeAll(async () => {
  app = await startDevServer(root, 0)
  await readHtmlChunks(`${app.url}/posts/hello-server-components`)
})

afterAll(() => app.close())

describe("Blog example", () => {
  test("streams a post's comments after the post", async () => {
    const chunks = await readHtmlChunks(
      `${app.url}/posts/hello-server-components`,
    )

    const post = chunks.findIndex((chunk) =>
      chunk.includes("Hello, Server Components"),
    )
    const comment = chunks.findIndex((chunk) =>
      chunk.includes("Great introduction"),
    )
    expect(post).toBeGreaterThanOrEqual(0)
    expect(comment).toBeGreaterThan(post)
  })
})
