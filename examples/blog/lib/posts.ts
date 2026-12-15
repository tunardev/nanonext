export type Post = {
  slug: string
  title: string
  author: string
  date: string
  body: string[]
}

export type Comment = { id: number; author: string; text: string }

const posts: Post[] = [
  {
    slug: "hello-server-components",
    title: "Hello, Server Components",
    author: "Sam Lee",
    date: "2026-12-01",
    body: [
      "The first time I wrote a database query directly inside a React component, it felt a little strange. After years of keeping those two things separate, I had to stop and remind myself that this component would never run in the browser.",
      "That's what I like about Server Components. You can read a file, fetch some data, and render the result without sending any of that server-side code to the client.",
      "And when you need something interactive, like a search box or a dropdown, you can reach for a Client Component. Both can live quite happily on the same page.",
    ],
  },
  {
    slug: "why-streaming-matters",
    title: "Why Streaming Matters",
    author: "Priya Shah",
    date: "2026-12-05",
    body: [
      "Have you ever opened an article and spent a few seconds staring at a blank page, only to discover that the comments were taking forever to load?",
      "You could have been reading the article that whole time.",
      "Streaming lets us send the parts of a page that are ready while the slower ones catch up. Wrap the comments in a Suspense boundary, give them a loading placeholder, and let people start reading.",
      "It's a small change in how we build a page, but it can make a noticeable difference in how fast it feels.",
    ],
  },
  {
    slug: "forms-without-javascript",
    title: "Forms Without JavaScript",
    author: "Jordan Kim",
    date: "2026-12-09",
    body: [
      "One of my favorite things about HTML forms is how much they can do on their own. Give them somewhere to send the data, and the browser takes care of the rest.",
      "With Server Actions, you can keep that simplicity in React. A form rendered by a Server Component can accept submissions before JavaScript finishes loading, even if JavaScript is disabled altogether.",
      "Once JavaScript is available, the same form can submit without refreshing the page. It's a nice reminder that some of the oldest features of the web are still incredibly useful.",
    ],
  },
]

const commentsBySlug: Record<string, Comment[]> = {
  "hello-server-components": [
    { id: 1, author: "Alex", text: "Great introduction, thanks." },
    {
      id: 2,
      author: "Morgan",
      text: "The part about code never reaching the browser finally clicked.",
    },
  ],
}

const likeCountsBySlug: Record<string, number> = {}
let nextCommentId = 3

function waitMilliseconds(durationMilliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, durationMilliseconds))
}

export async function listPosts(): Promise<Post[]> {
  await waitMilliseconds(50)
  return posts
}

export async function findPost(slug: string): Promise<Post | null> {
  await waitMilliseconds(50)
  return posts.find((post) => post.slug === slug) ?? null
}

export async function listComments(slug: string): Promise<Comment[]> {
  await waitMilliseconds(500)
  return commentsBySlug[slug] ?? []
}

export function countComments(slug: string): number {
  return commentsBySlug[slug]?.length ?? 0
}

export function saveComment(slug: string, comment: Omit<Comment, "id">): void {
  const saved = { id: nextCommentId++, ...comment }
  commentsBySlug[slug] = [...(commentsBySlug[slug] ?? []), saved]
}

export function countLikes(slug: string): number {
  return likeCountsBySlug[slug] ?? 0
}

export function incrementLikeCount(slug: string): number {
  likeCountsBySlug[slug] = countLikes(slug) + 1
  return likeCountsBySlug[slug]
}
