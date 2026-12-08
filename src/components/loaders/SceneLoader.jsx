import { Html, useProgress } from '@react-three/drei'

// Rendered inside the Canvas as the Suspense fallback, so it only shows while the scene is preparing.
export function SceneLoader() {
  const { progress } = useProgress()
  return (
    <Html center>
      <div className="scene-loader" role="status">
        <i />
        {progress > 0 ? `${Math.round(progress)}%` : 'Starting'}
        <small>Preparing 3D scene</small>
      </div>
    </Html>
  )
}
