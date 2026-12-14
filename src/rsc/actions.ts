import {
  createTemporaryReferenceSet,
  decodeAction,
  decodeFormState,
  decodeReply,
  loadServerAction,
} from "@vitejs/plugin-rsc/rsc/server"
import type { ReactFormState } from "react-dom/client"

import { actionIdHeader } from "../rsc-headers.ts"

export type ActionReturnValue = { ok: boolean; value: unknown }

export type ActionResult = {
  returnValue?: ActionReturnValue
  formState?: ReactFormState
  status?: number
  temporaryReferences?: unknown
}

async function runFormAction(request: Request): Promise<ActionResult> {
  const formData = await request.formData()
  const action = await decodeAction(formData)
  return { formState: await decodeFormState(await action(), formData) }
}

type TemporaryReferences = ReturnType<typeof createTemporaryReferenceSet>

async function decodeActionArguments(
  request: Request,
  temporaryReferences: TemporaryReferences,
): Promise<unknown[]> {
  const isMultipart = request.headers
    .get("content-type")
    ?.startsWith("multipart/form-data")
  const body = isMultipart ? await request.formData() : await request.text()
  return decodeReply(body, { temporaryReferences })
}

export async function runServerAction(request: Request): Promise<ActionResult> {
  const actionId = request.headers.get(actionIdHeader)
  if (!actionId) return runFormAction(request)

  const temporaryReferences = createTemporaryReferenceSet()
  const args = await decodeActionArguments(request, temporaryReferences)
  const action = await loadServerAction(actionId)

  try {
    const value = await action(...args)
    return { returnValue: { ok: true, value }, temporaryReferences }
  } catch (error) {
    return {
      returnValue: { ok: false, value: error },
      temporaryReferences,
      status: 500,
    }
  }
}
