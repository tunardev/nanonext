import { routeModules } from "virtual:nanonext/routes"
import { renderToReadableStream } from "@vitejs/plugin-rsc/rsc/server"
import type { ReactFormState } from "react-dom/client"

import { rscRequestHeader } from "../rsc-headers.ts"
import {
  type ActionResult,
  type ActionReturnValue,
  runServerAction,
} from "./actions.ts"
import { matchRoute } from "./match-route.ts"
import { createPageTree } from "./page-tree.tsx"

export type RscPayload = {
  root: React.ReactNode
  returnValue?: ActionReturnValue
  formState?: ReactFormState
}

function isCrossOrigin(request: Request, url: URL): boolean {
  const origin = request.headers.get("origin")
  return origin !== null && new URL(origin).host !== url.host
}

function createRscResponse(
  rscStream: ReadableStream<Uint8Array>,
  status: number,
): Response {
  return new Response(rscStream, {
    status,
    headers: {
      vary: rscRequestHeader,
      "content-type": "text/x-component;charset=utf-8",
    },
  })
}

async function createHtmlResponse(
  rscStream: ReadableStream<Uint8Array>,
  formState: ReactFormState | undefined,
  status: number,
): Promise<Response> {
  const ssrEntry = await import.meta.viteRsc.loadModule<
    typeof import("../ssr/entry.tsx")
  >("ssr", "index")
  return new Response(await ssrEntry.renderHtml(rscStream, formState), {
    status,
    headers: {
      vary: rscRequestHeader,
      "content-type": "text/html;charset=utf-8",
    },
  })
}

async function handleRequest(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const isPost = request.method === "POST"
  if (isPost && isCrossOrigin(request, url)) {
    return new Response("Forbidden", { status: 403 })
  }

  const actionResult: ActionResult = isPost
    ? await runServerAction(request)
    : {}

  const match = matchRoute(url.pathname, Object.keys(routeModules))
  const root = await createPageTree(match, routeModules, url)

  const { returnValue, formState, temporaryReferences } = actionResult
  const rscStream = renderToReadableStream<RscPayload>(
    { root, returnValue, formState },
    { temporaryReferences },
  )

  const status = actionResult.status ?? (match ? 200 : 404)
  const isRscRequest = request.headers.get(rscRequestHeader) === "1"
  return isRscRequest
    ? createRscResponse(rscStream, status)
    : createHtmlResponse(rscStream, formState, status)
}

export default { fetch: handleRequest }

if (import.meta.hot) import.meta.hot.accept()
