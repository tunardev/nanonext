import {
  createFromReadableStream,
  setServerCallback,
} from "@vitejs/plugin-rsc/browser"
import { useLayoutEffect, useState } from "react"
import { createRoot, hydrateRoot } from "react-dom/client"

import type { RscPayload } from "../rsc/entry.tsx"
import { callServer } from "./actions.ts"
import {
  applyPendingScroll,
  cachePayload,
  connectRoot,
  fetchPayload,
  renderPage,
  startNavigation,
} from "./navigation.ts"
import { readPayload } from "./read-payload.ts"

declare global {
  var __nanonextShouldRenderInBrowser: boolean | undefined
}

function BrowserRoot({ initialRoot }: { initialRoot: React.ReactNode }) {
  const [root, setRoot] = useState(initialRoot)
  connectRoot(setRoot)
  useLayoutEffect(applyPendingScroll)
  return root
}

startNavigation()
setServerCallback(callServer)

const initialPayload = createFromReadableStream<RscPayload>(readPayload())
cachePayload(new URL(location.href), initialPayload)
const { root, formState } = await initialPayload
const browserRoot = <BrowserRoot initialRoot={root} />
if (self.__nanonextShouldRenderInBrowser) {
  createRoot(document).render(browserRoot)
} else {
  hydrateRoot(document, browserRoot, { formState })
}

import.meta.hot?.on("rsc:update", () => {
  const url = new URL(location.href)
  void renderPage(url, fetchPayload(url))
})
