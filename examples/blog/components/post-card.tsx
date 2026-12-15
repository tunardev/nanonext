import Link from "nanonext/link"

import { countComments, type Post } from "../lib/posts.ts"

export function PostCard({ post }: { post: Post }) {
  const comments = countComments(post.slug)
  return (
    <article className="card">
      <h2>
        <Link href={`/posts/${post.slug}`}>{post.title}</Link>
      </h2>
      <p className="muted">
        {`${post.author} · ${post.date} · ${comments === 1 ? "1 comment" : `${comments} comments`}`}
      </p>
      <p>{post.body[0]}</p>
    </article>
  )
}
