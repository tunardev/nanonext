import Link from "nanonext/link"

import { Counter } from "./counter.tsx"

export const metadata = { title: "Fixture" }

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        <nav>
          <Link href="/">Home</Link> <Link href="/posts/7?sort=new">Post</Link>{" "}
          <Link href="/slow">Slow</Link> <Link href="/long#bottom">Long</Link>{" "}
          <Link href="/broken">Broken</Link>{" "}
          <Counter bytes={new Uint8Array([255, 0, 128])} />
        </nav>
        <main>{children}</main>
      </body>
    </html>
  )
}
