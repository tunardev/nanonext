import { addComment } from "../lib/actions.ts"
import { listComments } from "../lib/posts.ts"

export async function Comments({ slug }: { slug: string }) {
  const comments = await listComments(slug)
  return (
    <ul className="comments">
      {comments.map((comment) => (
        <li key={comment.id}>
          <strong>{comment.author}</strong>
          <p>{comment.text}</p>
        </li>
      ))}
      {comments.length === 0 && <li className="muted">No comments yet.</li>}
    </ul>
  )
}

export function CommentForm({ slug }: { slug: string }) {
  return (
    <form action={addComment.bind(null, slug)} className="comment-form">
      <input name="author" placeholder="Your name" />
      <textarea name="text" placeholder="Write a comment" required />
      <button type="submit">Post comment</button>
    </form>
  )
}
