import { describe, expect, test } from "vitest"

import { matchRoute } from "../src/rsc/match-route.ts"

const routeFiles = [
  "/app/layout.tsx",
  "/app/page.tsx",
  "/app/posts/layout.tsx",
  "/app/posts/loading.tsx",
  "/app/posts/new/page.tsx",
  "/app/posts/[id]/page.tsx",
  "/app/posts/[id]/error.tsx",
]

describe("matchRoute", () => {
  test("prefers the static /posts/new over /posts/[id]", () => {
    expect(matchRoute("/posts/new", routeFiles)?.pageFile).toBe(
      "/app/posts/new/page.tsx",
    )
  })

  test("decodes the id hello world from /posts/hello%20world/ with a trailing slash", () => {
    expect(matchRoute("/posts/hello%20world/", routeFiles)?.params).toEqual({
      id: "hello world",
    })
  })

  test("returns the root, posts and [id] segments for /posts/7", () => {
    expect(matchRoute("/posts/7", routeFiles)?.segments).toEqual([
      { layoutFile: "/app/layout.tsx", loadingFile: null, errorFile: null },
      {
        layoutFile: "/app/posts/layout.tsx",
        loadingFile: "/app/posts/loading.tsx",
        errorFile: null,
      },
      {
        layoutFile: null,
        loadingFile: null,
        errorFile: "/app/posts/[id]/error.tsx",
      },
    ])
  })
})
