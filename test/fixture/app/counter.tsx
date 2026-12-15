"use client"

import { useState } from "react"

export function Counter({ bytes }: { bytes: Uint8Array }) {
  const [count, setCount] = useState(0)
  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      {`Count: ${count} (${[...bytes].join(",")})`}
    </button>
  )
}
