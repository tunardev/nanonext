# nanonext

### The Next.js App Router in 945 lines.

Sometimes, all you want is to understand what actually happens between `page.tsx` and the browser, without digging through hundreds of thousands of lines. nanonext rebuilds the core of the Next.js App Router small enough to read in an evening, and real enough to run actual apps.

## Installing nanonext

nanonext needs Node 24 or newer. Install it next to React, then create an `app/` folder just like in Next.js.

```sh
npm install nanonext react react-dom
```

There's no config file to write. nanonext sets up Vite for you.

```sh
npx nanonext dev      # development server with hot reload
npx nanonext build    # production build
npx nanonext start    # production server
```

## Example

Below is a page that reads a file on the server, and a form that saves a note through a Server Action. It works before the JavaScript loads, and even with JavaScript turned off. No, there's no API route hiding anywhere. That's all of it.

```tsx
// app/layout.tsx
export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
```

```tsx
// app/page.tsx
import { readFile, writeFile } from "node:fs/promises"

async function saveNote(formData: FormData) {
  "use server"
  await writeFile("notes.txt", String(formData.get("note")))
}

export default async function Home() {
  const note = await readFile("notes.txt", "utf8").catch(() => "")
  return (
    <form action={saveNote}>
      <textarea name="note" defaultValue={note} />
      <button type="submit">Save</button>
    </form>
  )
}
```

## Reading the code

1. [`plugin.ts`](src/plugin.ts) sets up Vite's three environments and the list of route files.
2. [`rsc/`](src/rsc) matches the URL, builds the page tree, runs Server Actions and renders the RSC stream.
3. [`ssr/`](src/ssr) turns that stream into HTML and inlines the stream for hydration.
4. [`browser/`](src/browser) hydrates the page and handles client-side navigation.
5. [`components/`](src/components) holds `Link` and the error boundary, which run in both places.
6. [`cli.ts`](src/cli.ts) and [`serve.ts`](src/serve.ts) build and serve your app in production.

## Acknowledgments

nanonext takes heavy inspiration from [Next.js](https://github.com/vercel/next.js), and believes in the core philosophies behind Dan Abramov's [RSC From Scratch](https://github.com/reactwg/server-components/discussions/5), [nanoGPT](https://github.com/karpathy/nanoGPT) and [micrograd](https://github.com/karpathy/micrograd). Feel free to check them out if you want to learn more.
