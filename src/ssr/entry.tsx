import {
  createFromReadableStream,
  getClientEntryUrl,
} from "@vitejs/plugin-rsc/ssr"
import { use } from "react"
import type { ReactFormState } from "react-dom/client"
import { renderToReadableStream } from "react-dom/server.edge"

import type { RscPayload } from "../rsc/entry.tsx"
import { injectPayload } from "./inject-payload.ts"

const payloadsByStream = new WeakMap<
  ReadableStream<Uint8Array>,
  Promise<RscPayload>
>()

function SsrRoot({ stream }: { stream: ReadableStream<Uint8Array> }) {
  let payload = payloadsByStream.get(stream)
  if (!payload) {
    payload = createFromReadableStream<RscPayload>(stream)
    payloadsByStream.set(stream, payload)
  }

  return use(payload).root
}

function renderFallbackDocument(
  bootstrapScriptContent: string,
): Promise<ReadableStream<Uint8Array>> {
  return renderToReadableStream(
    <html lang="en">
      <body />
    </html>,
    {
      bootstrapScriptContent: `self.__nanonextShouldRenderInBrowser = true;${bootstrapScriptContent}`,
    },
  )
}

export async function renderHtml(
  rscStream: ReadableStream<Uint8Array>,
  formState?: ReactFormState,
): Promise<ReadableStream<Uint8Array>> {
  const [streamForHtml, streamForBrowser] = rscStream.tee()

  const bootstrapScriptContent = `import(${JSON.stringify(getClientEntryUrl())})`

  let htmlStream: ReadableStream<Uint8Array>
  try {
    htmlStream = await renderToReadableStream(
      <SsrRoot stream={streamForHtml} />,
      {
        bootstrapScriptContent,
        formState,
      },
    )
  } catch {
    htmlStream = await renderFallbackDocument(bootstrapScriptContent)
  }

  return injectPayload(htmlStream, streamForBrowser)
}
