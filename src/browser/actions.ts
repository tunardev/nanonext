import {
  createFromFetch,
  createTemporaryReferenceSet,
  encodeReply,
} from "@vitejs/plugin-rsc/browser"

import type { RscPayload } from "../rsc/entry.tsx"
import { actionIdHeader, rscRequestHeader } from "../rsc-headers.ts"
import { cachePayload, renderPage } from "./navigation.ts"

export async function callServer(
  actionId: string,
  args: unknown[],
): Promise<unknown> {
  const temporaryReferences = createTemporaryReferenceSet()
  const responsePromise = fetch(location.href, {
    method: "POST",
    headers: { [rscRequestHeader]: "1", [actionIdHeader]: actionId },
    body: await encodeReply(args, { temporaryReferences }),
  })

  const payload = createFromFetch<RscPayload>(responsePromise, {
    temporaryReferences,
  })

  const url = new URL(location.href)
  cachePayload(url, payload)
  await renderPage(url, payload)

  const { returnValue } = await payload
  if (!returnValue?.ok) throw returnValue?.value
  return returnValue.value
}
