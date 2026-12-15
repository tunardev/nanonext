import { Suspense } from "react"

import { CommentForm, Comments } from "../../../components/comments.tsx"
import { LikeButton } from "../../../components/like-button.tsx"
import { countLikes, findPost } from "../../../lib/posts.ts"

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const post = await findPost(slug)
  if (!post) return <p>No such post.</p>
  return (
    <article className="card">
      <title>{`${post.title} · Blog`}</title>
      <h1>{post.title}</h1>
      <p className="muted">{`${post.author} · ${post.date}`}</p>
      {post.body.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      <LikeButton slug={slug} initialLikeCount={countLikes(slug)} />
      <h2>Comments</h2>
      <Suspense fallback={<p className="muted">Loading comments…</p>}>
        <Comments slug={slug} />
      </Suspense>
      <CommentForm slug={slug} />
    </article>
  )
}
