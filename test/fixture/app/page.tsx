import { addNote, listNotes } from "./actions.ts"

export default async function Home() {
  const notes = await listNotes()
  return (
    <>
      <h1>Home</h1>
      <ul>
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
      <form action={addNote}>
        <input name="text" />
        <button type="submit">Add</button>
      </form>
    </>
  )
}
