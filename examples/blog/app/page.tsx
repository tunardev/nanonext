import { PostCard } from "../components/post-card.tsx"
import { listPosts } from "../lib/posts.ts"

export const metadata = { title: "Blog" }

export default async function Posts() {
  const posts = await listPosts()
  return posts.map((post) => <PostCard key={post.slug} post={post} />)
}
