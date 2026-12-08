import { Component } from 'react'

/** Keeps the lesson usable if WebGL or the 3D chunk fails. */
export class SceneBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(err) { console.warn('3D scene unavailable:', err) }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="stage-fallback scene-error" role="alert">
        <b>The 3D view could not start on this device.</b>
        <span>The lesson still works. Use the stage buttons below to move through the loop.</span>
      </div>
    )
  }
}