"use server"

const notes: string[] = []

export async function addNote(formData: FormData) {
  notes.push(String(formData.get("text")))
}

export async function listNotes() {
  return notes
}
