export const metadata = { title: "Post" }

type PostProps = {
  params: Promise<{ id: string }>
  searchParams: Promise<{ sort?: string }>
}

export default async function Post({ params, searchParams }: PostProps) {
  const { id } = await params
  const { sort } = await searchParams
  return <h1>{`Post ${id}, sorted by ${sort ?? "date"}`}</h1>
}
