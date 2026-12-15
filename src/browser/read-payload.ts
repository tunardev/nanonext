const encoder = new TextEncoder()

declare global {
  var __nanonextPayload: (string | Uint8Array)[] | undefined
}

export function readPayload(): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      self.__nanonextPayload ||= []
      const payloadChunks = self.__nanonextPayload
      const enqueueChunk = (chunk: string | Uint8Array) =>
        controller.enqueue(
          typeof chunk === "string" ? encoder.encode(chunk) : chunk,
        )

      payloadChunks.forEach(enqueueChunk)
      payloadChunks.push = (...newChunks) => {
        newChunks.forEach(enqueueChunk)
        return 0
      }

      const closeStream = () => controller.close()
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", closeStream)
      } else closeStream()
    },
  })
}
