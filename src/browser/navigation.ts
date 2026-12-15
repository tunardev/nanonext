import { createFromFetch } from "@vitejs/plugin-rsc/browser"
import { startTransition } from "react"

import { setNavigate } from "../components/navigate.ts"
import type { RscPayload } from "../rsc/entry.tsx"
import { rscRequestHeader } from "../rsc-headers.ts"

let replaceRoot: ((root: React.ReactNode) => void) | undefined
let pendingScrollTarget: string | null = null
let latestNavigationId = 0
const payloadsByPageKey = new Map<string, Promise<RscPayload>>()

function toPageKey(url: URL): string {
  return url.pathname + url.search
}

let currentPageKey = toPageKey(new URL(location.href))

function scrollToHash(hash: string): void {
  document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
}

export function connectRoot(replace: (root: React.ReactNode) => void): void {
  replaceRoot = replace
}

export function cachePayload(url: URL, payload: Promise<RscPayload>): void {
  payloadsByPageKey.set(toPageKey(url), payload)
}

export function fetchPayload(url: URL): Promise<RscPayload> {
  const payload = createFromFetch<RscPayload>(
    fetch(url.origin + toPageKey(url), {
      headers: { [rscRequestHeader]: "1" },
    }),
  )
  cachePayload(url, payload)
  return payload
}

export function applyPendingScroll(): void {
  if (pendingScrollTarget === "top") window.scrollTo(0, 0)
  else if (pendingScrollTarget) scrollToHash(pendingScrollTarget)
  pendingScrollTarget = null
}

export async function renderPage(
  url: URL,
  payload: Promise<RscPayload>,
  beforeRender?: () => void,
): Promise<void> {
  const navigationId = ++latestNavigationId
  const { root } = await payload
  if (navigationId !== latestNavigationId) return

  beforeRender?.()
  currentPageKey = toPageKey(url)
  startTransition(() => replaceRoot?.(root))
}

async function navigateClientSide(
  href: string,
  shouldReplace = false,
): Promise<void> {
  const url = new URL(href, location.href)
  const updateHistory = () =>
    history[shouldReplace ? "replaceState" : "pushState"](null, "", url.href)

  if (toPageKey(url) === currentPageKey && url.hash) {
    latestNavigationId++
    updateHistory()
    scrollToHash(url.hash)
    return
  }

  await renderPage(url, fetchPayload(url), () => {
    updateHistory()
    pendingScrollTarget = url.hash || "top"
  })
}

function renderHistoryEntry(): void {
  const url = new URL(location.href)
  if (toPageKey(url) === currentPageKey) return

  const cachedPayload = payloadsByPageKey.get(toPageKey(url))
  void renderPage(url, cachedPayload ?? fetchPayload(url))
}

export function startNavigation(): void {
  setNavigate((href, { replace }) => navigateClientSide(href, replace))
  addEventListener("popstate", renderHistoryEntry)
}
