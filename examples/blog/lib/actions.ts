"use server"

import { incrementLikeCount, saveComment } from "./posts.ts"

export async function likePost(slug: string): Promise<number> {
  return incrementLikeCount(slug)
}

export async function addComment(slug: string, formData: FormData) {
  const author = String(formData.get("author") ?? "").trim()
  const text = String(formData.get("text") ?? "").trim()
  if (!text) return
  saveComment(slug, { author: author || "Anonymous", text })
}
