const closingTags = "</body></html>"
const encoder = new TextEncoder()

function toPayloadScript(chunkExpression: string): string {
  const code = `(self.__nanonextPayload ||= []).push(${chunkExpression})`
  const escapedCode = code
    .replace(/<!--/g, "<\\!--")
    .replace(/<\/(script)/gi, "</\\$1")
  return `<script>${escapedCode}</script>`
}

function toChunkExpression(decoder: TextDecoder, chunk: Uint8Array): string {
  try {
    return JSON.stringify(decoder.decode(chunk, { stream: true }))
  } catch {
    const base64 = JSON.stringify(Buffer.from(chunk).toString("base64"))
    return `Uint8Array.from(atob(${base64}), (c) => c.charCodeAt(0))`
  }
}

function withoutClosingTags(html: string): string {
  return html.endsWith(closingTags) ? html.slice(0, -closingTags.length) : html
}

export function injectPayload(
  htmlStream: ReadableStream<Uint8Array>,
  rscStream: ReadableStream<Uint8Array>,
): ReadableStream<Uint8Array> {
  const htmlDecoder = new TextDecoder()
  let bufferedHtml = ""
  let flushTimer: ReturnType<typeof setTimeout> | undefined
  let payloadWriting: Promise<void> | undefined
  let outputController: TransformStreamDefaultController<Uint8Array>
  let isCancelled = false

  function enqueueText(text: string) {
    if (isCancelled) return
    try {
      outputController.enqueue(encoder.encode(text))
    } catch {
      isCancelled = true
    }
  }

  async function writePayloadScripts() {
    const payloadDecoder = new TextDecoder("utf-8", { fatal: true })
    for await (const chunk of rscStream) {
      if (isCancelled) break
      enqueueText(toPayloadScript(toChunkExpression(payloadDecoder, chunk)))
    }
  }

  return htmlStream.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      start(transformController) {
        outputController = transformController
      },
      transform(chunk) {
        bufferedHtml += htmlDecoder.decode(chunk, { stream: true })
        flushTimer ??= setTimeout(() => {
          flushTimer = undefined
          enqueueText(withoutClosingTags(bufferedHtml))
          bufferedHtml = ""
          payloadWriting ??= writePayloadScripts()
          payloadWriting.catch(() => undefined)
        }, 0)
      },
      async flush() {
        clearTimeout(flushTimer)
        enqueueText(withoutClosingTags(bufferedHtml + htmlDecoder.decode()))
        await (payloadWriting ?? writePayloadScripts())
        enqueueText(closingTags)
      },
    }),
  )
}
