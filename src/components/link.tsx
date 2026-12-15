"use client"

import { navigate } from "./navigate.ts"

type LinkProps = React.ComponentProps<"a"> & { href: string; replace?: boolean }

function shouldNavigateClientSide(
  event: React.MouseEvent<HTMLAnchorElement>,
): boolean {
  const { target, origin } = event.currentTarget
  const isPrimaryButton = event.button === 0
  const hasModifierKey =
    event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
  const opensInCurrentTab = !target || target === "_self"
  const isSameOrigin = origin === location.origin

  return (
    !event.defaultPrevented &&
    isPrimaryButton &&
    !hasModifierKey &&
    opensInCurrentTab &&
    isSameOrigin
  )
}

export default function Link({ href, replace, onClick, ...props }: LinkProps) {
  function handleClick(event: React.MouseEvent<HTMLAnchorElement>) {
    onClick?.(event)
    if (!shouldNavigateClientSide(event)) return
    event.preventDefault()
    void navigate(href, { replace })
  }
  return <a {...props} href={href} onClick={handleClick} />
}
