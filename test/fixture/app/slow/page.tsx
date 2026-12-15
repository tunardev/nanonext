export default async function Slow() {
  await new Promise((resolve) => setTimeout(resolve, 500))
  return <h1>Slow</h1>
}
