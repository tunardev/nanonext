export type RouteSegment = {
  layoutFile: string | null
  loadingFile: string | null
  errorFile: string | null
}

export type RouteMatch = {
  pageFile: string
  params: Record<string, string>
  segments: RouteSegment[]
}

function toFolderNames(pageFile: string): string[] {
  return pageFile
    .slice("/app".length, -"/page.tsx".length)
    .split("/")
    .filter(Boolean)
}

function matchFolderNames(
  folderNames: string[],
  pathnameParts: string[],
): Record<string, string> | null {
  if (folderNames.length !== pathnameParts.length) return null

  const params: Record<string, string> = {}
  for (const [index, folderName] of folderNames.entries()) {
    const pathnamePart = pathnameParts[index] ?? ""
    const paramName = /^\[(.+)\]$/.exec(folderName)?.[1]
    if (paramName) params[paramName] = pathnamePart
    else if (folderName !== pathnamePart) return null
  }

  return params
}

function toSpecificityKey(folderNames: string[]): string {
  return folderNames
    .map((folderName) => (folderName.startsWith("[") ? "1" : "0"))
    .join("")
}

function findSegments(
  folderNames: string[],
  routeFiles: string[],
): RouteSegment[] {
  return ["", ...folderNames].map((_, depth) => {
    const folderPath = ["/app", ...folderNames.slice(0, depth)].join("/")
    const findSegmentFile = (fileName: string) => {
      const routeFile = `${folderPath}/${fileName}.tsx`
      return routeFiles.includes(routeFile) ? routeFile : null
    }

    return {
      layoutFile: findSegmentFile("layout"),
      loadingFile: findSegmentFile("loading"),
      errorFile: findSegmentFile("error"),
    }
  })
}

export function matchRoute(
  pathname: string,
  routeFiles: string[],
): RouteMatch | null {
  const pathnameParts = pathname
    .split("/")
    .filter(Boolean)
    .map(decodeURIComponent)

  const candidates = routeFiles
    .filter((routeFile) => routeFile.endsWith("/page.tsx"))
    .map((pageFile) => ({ pageFile, folderNames: toFolderNames(pageFile) }))
    .sort((first, second) =>
      toSpecificityKey(first.folderNames).localeCompare(
        toSpecificityKey(second.folderNames),
      ),
    )

  for (const { pageFile, folderNames } of candidates) {
    const params = matchFolderNames(folderNames, pathnameParts)
    if (!params) continue

    return { pageFile, params, segments: findSegments(folderNames, routeFiles) }
  }

  return null
}
