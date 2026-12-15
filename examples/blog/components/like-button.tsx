"use client"

import { useState, useTransition } from "react"

import { likePost } from "../lib/actions.ts"

export function LikeButton({
  slug,
  initialLikeCount,
}: {
  slug: string
  initialLikeCount: number
}) {
  const [likeCount, setLikeCount] = useState(initialLikeCount)
  const [isPending, startTransition] = useTransition()
  function handleClick() {
    startTransition(async () => setLikeCount(await likePost(slug)))
  }
  return (
    <p className="likes">
      <button type="button" onClick={handleClick} disabled={isPending}>
        Like
      </button>{" "}
      {likeCount === 1 ? "1 like" : `${likeCount} likes`}
    </p>
  )
}
