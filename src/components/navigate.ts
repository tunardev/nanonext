export type Navigate = (
  href: string,
  options: { replace?: boolean },
) => Promise<void>

let clientSideNavigate: Navigate | undefined

export function setNavigate(navigateClientSide: Navigate): void {
  clientSideNavigate = navigateClientSide
}

export async function navigate(
  href: string,
  options: { replace?: boolean } = {},
): Promise<void> {
  if (clientSideNavigate) {
    await clientSideNavigate(href, options)
    return
  }
  location.assign(href)
}
