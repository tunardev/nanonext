import { readFile, stat } from "node:fs/promises"
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http"
import type { AddressInfo } from "node:net"
import { extname, join, normalize, sep } from "node:path"
import { Readable } from "node:stream"

export type RunningApp = { url: string; close(): Promise<void> }
export type FetchHandler = (request: Request) => Promise<Response>

const contentTypesByExtension: Record<string, string> = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
}

async function findStaticFile(
  staticDirectory: string,
  pathname: string,
): Promise<string | null> {
  const filePath = normalize(
    join(staticDirectory, decodeURIComponent(pathname)),
  )
  if (!filePath.startsWith(staticDirectory + sep)) return null

  const stats = await stat(filePath).catch(() => null)
  return stats?.isFile() ? filePath : null
}

function toWebRequest(incomingMessage: IncomingMessage, url: URL): Request {
  const headers = new Headers()
  for (const [name, value] of Object.entries(incomingMessage.headers)) {
    for (const headerValue of [value ?? []].flat()) {
      headers.append(name, headerValue)
    }
  }

  const hasBody =
    incomingMessage.method !== "GET" && incomingMessage.method !== "HEAD"
  return new Request(url, {
    method: incomingMessage.method,
    headers,
    body: hasBody
      ? (Readable.toWeb(incomingMessage) as ReadableStream)
      : undefined,
    duplex: "half",
  } as RequestInit)
}

async function sendStaticFile(
  serverResponse: ServerResponse,
  staticFile: string,
): Promise<void> {
  const contentType =
    contentTypesByExtension[extname(staticFile)] ?? "application/octet-stream"
  serverResponse.writeHead(200, { "content-type": contentType })
  serverResponse.end(await readFile(staticFile))
}

async function sendWebResponse(
  serverResponse: ServerResponse,
  response: Response,
): Promise<void> {
  serverResponse.writeHead(response.status, [...response.headers].flat())
  for await (const chunk of response.body ?? []) {
    serverResponse.write(chunk)
  }
  serverResponse.end()
}

export async function serve(
  handler: FetchHandler,
  port: number,
  staticDirectory: string,
): Promise<RunningApp> {
  const server = createServer(async (incomingMessage, serverResponse) => {
    try {
      const url = new URL(
        incomingMessage.url ?? "/",
        `http://${incomingMessage.headers.host}`,
      )

      const staticFile = await findStaticFile(staticDirectory, url.pathname)
      if (staticFile && incomingMessage.method === "GET") {
        await sendStaticFile(serverResponse, staticFile)
        return
      }

      const response = await handler(toWebRequest(incomingMessage, url))
      await sendWebResponse(serverResponse, response)
    } catch (error) {
      console.error(error)
      if (!serverResponse.headersSent) serverResponse.writeHead(500)
      serverResponse.end("Internal Server Error")
    }
  })

  await new Promise<void>((resolve) => server.listen(port, resolve))
  const { port: listeningPort } = server.address() as AddressInfo

  return {
    url: `http://localhost:${listeningPort}`,
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections()
        server.close(() => resolve())
      }),
  }
}
