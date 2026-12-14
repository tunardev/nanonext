import { Suspense } from "react"

import {
  ErrorBoundary,
  type ErrorPageProps,
} from "../components/error-boundary.tsx"
import type { RouteMatch, RouteSegment } from "./match-route.ts"

type RouteProps = Record<string, unknown>

export type RouteModule<Props = RouteProps> = {
  default: React.ComponentType<Props>
  metadata?: { title?: string }
}
export type RouteModules = Record<string, () => Promise<RouteModule>>

type Params = Promise<Record<string, string>>

async function importRouteModule<Props = RouteProps>(
  routeModules: RouteModules,
  routeFile: string,
): Promise<RouteModule<Props>> {
  const importModule = routeModules[routeFile]
  if (!importModule) throw new Error(`The route file ${routeFile} is missing.`)

  return (await importModule()) as RouteModule<Props>
}

function toSearchParams(
  urlSearchParams: URLSearchParams,
): Record<string, string | string[]> {
  const searchParams: Record<string, string | string[]> = {}
  for (const key of new Set(urlSearchParams.keys())) {
    const values = urlSearchParams.getAll(key)
    searchParams[key] =
      values.length > 1 ? values : (urlSearchParams.get(key) ?? "")
  }

  return searchParams
}

async function wrapSegment(
  segment: RouteSegment,
  children: React.ReactNode,
  routeModules: RouteModules,
  params: Params,
  pathname: string,
): Promise<React.ReactNode> {
  let tree = children
  if (segment.loadingFile) {
    const { default: Loading } = await importRouteModule(
      routeModules,
      segment.loadingFile,
    )
    tree = <Suspense fallback={<Loading />}>{tree}</Suspense>
  }

  if (segment.errorFile) {
    const { default: fallback } = await importRouteModule<ErrorPageProps>(
      routeModules,
      segment.errorFile,
    )
    tree = (
      <ErrorBoundary fallback={fallback} pathname={pathname}>
        {tree}
      </ErrorBoundary>
    )
  }

  if (segment.layoutFile) {
    const { default: Layout } = await importRouteModule(
      routeModules,
      segment.layoutFile,
    )
    tree = <Layout params={params}>{tree}</Layout>
  }
  return tree
}

async function createNotFoundTree(
  routeModules: RouteModules,
): Promise<React.ReactNode> {
  const { default: Layout, metadata } = await importRouteModule(
    routeModules,
    "/app/layout.tsx",
  )

  const { default: NotFound } = routeModules["/app/not-found.tsx"]
    ? await importRouteModule(routeModules, "/app/not-found.tsx")
    : { default: () => <h1>404: This page could not be found.</h1> }
  return (
    <Layout params={Promise.resolve({})}>
      {metadata?.title && <title>{metadata.title}</title>}
      <NotFound />
    </Layout>
  )
}

async function resolveTitle(
  match: RouteMatch,
  routeModules: RouteModules,
): Promise<string | undefined> {
  const layoutFiles = match.segments.flatMap(
    (segment) => segment.layoutFile ?? [],
  )

  let title: string | undefined
  for (const routeFile of [...layoutFiles, match.pageFile]) {
    const { metadata } = await importRouteModule(routeModules, routeFile)
    title = metadata?.title ?? title
  }

  return title
}

export async function createPageTree(
  match: RouteMatch | null,
  routeModules: RouteModules,
  url: URL,
): Promise<React.ReactNode> {
  if (!match) return createNotFoundTree(routeModules)

  const params = Promise.resolve(match.params)
  const { default: Page } = await importRouteModule(
    routeModules,
    match.pageFile,
  )
  const title = await resolveTitle(match, routeModules)

  let tree: React.ReactNode = (
    <>
      {title && <title>{title}</title>}
      <Page
        params={params}
        searchParams={Promise.resolve(toSearchParams(url.searchParams))}
      />
    </>
  )

  for (const segment of [...match.segments].reverse()) {
    tree = await wrapSegment(segment, tree, routeModules, params, url.pathname)
  }
  return tree
}
