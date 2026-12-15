"use client"

export default function RootError({ error }: { error: Error }) {
  return <p>Something broke: {error.message}</p>
}
