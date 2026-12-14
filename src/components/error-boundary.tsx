"use client"

import { Component } from "react"

export type ErrorPageProps = { error: Error; reset(): void }

type ErrorBoundaryProps = {
  fallback: React.ComponentType<ErrorPageProps>
  pathname: string
  children: React.ReactNode
}

type ErrorBoundaryState = { error: Error | null; pathname: string }

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null, pathname: this.props.pathname }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  static getDerivedStateFromProps(
    props: ErrorBoundaryProps,
    state: ErrorBoundaryState,
  ) {
    if (props.pathname === state.pathname) return null
    return { error: null, pathname: props.pathname }
  }

  reset = () => this.setState({ error: null })

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    const Fallback = this.props.fallback
    return <Fallback error={error} reset={this.reset} />
  }
}
