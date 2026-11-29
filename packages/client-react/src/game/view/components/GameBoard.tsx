import React, { Suspense, useRef, memo, useEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera, OrthographicCamera } from '@react-three/drei'
import { OrthographicCamera as OrthoImpl, PerspectiveCamera as PerspImpl } from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import Board3D from './Board3D'
import type { DebugState } from '@/game/model/debugState'
import { useToast } from '@/shared/ui/useToast'
import './GameBoard.css'

export type CameraType = 'perspective' | 'orthographic'

interface CanvasErrorBoundaryProps {
  children: React.ReactNode
  fallback: React.ReactNode
}

class CanvasErrorBoundary extends React.Component<CanvasErrorBoundaryProps, { hasError: boolean }> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children
  }
}

const boardUnavailable = (
  <div className="game-board-canvas__fallback" role="alert">
    <h2>3D board is unavailable</h2>
    <p>
      Your browser could not start WebGL. You can still play with Keyboard game controls below. Reload the page or
      enable hardware acceleration to try the 3D board again.
    </p>
  </div>
)

interface GameBoardProps {
  debugState?: Pick<DebugState, 'showAxis' | 'showBoundingBoxes' | 'useSampleBoard'>
  onCellClick?: (x: number, y: number) => void
  cameraType?: CameraType
  canPlay?: boolean
}

// Camera settings
const ORTHO_POSITION: [number, number, number] = [10, 10, 10]
const PERSP_POSITION: [number, number, number] = [6, 6, 6] // Closer for perspective
const ORTHO_ZOOM = 1
const PERSP_FOV = 50
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const BOARD_EXTENT = 3.5 // How much world space to fit (smaller = board fills more screen)

// Resize handler - adjusts cameras to fit board in viewport
const CameraResizeHandler: React.FC<{
  orthoRef: React.RefObject<OrthoImpl | null>
  perspRef: React.RefObject<PerspImpl | null>
  isOrtho: boolean
}> = ({ orthoRef, perspRef, isOrtho }) => {
  const { size } = useThree()

  useEffect(() => {
    const aspect = size.width / size.height

    // Adjust orthographic frustum
    if (orthoRef.current) {
      const cam = orthoRef.current
      if (aspect >= 1) {
        cam.top = BOARD_EXTENT
        cam.bottom = -BOARD_EXTENT
        cam.left = -BOARD_EXTENT * aspect
        cam.right = BOARD_EXTENT * aspect
      } else {
        cam.left = -BOARD_EXTENT
        cam.right = BOARD_EXTENT
        cam.top = BOARD_EXTENT / aspect
        cam.bottom = -BOARD_EXTENT / aspect
      }
      cam.updateProjectionMatrix()
    }

    // Adjust perspective aspect
    if (perspRef.current) {
      perspRef.current.aspect = aspect
      perspRef.current.updateProjectionMatrix()
    }
  }, [size, orthoRef, perspRef, isOrtho])

  return null
}

const GameBoard: React.FC<GameBoardProps> = memo(({ debugState, onCellClick, cameraType = 'orthographic', canPlay = true }) => {
  const { showToast } = useToast()
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const orthoRef = useRef<OrthoImpl | null>(null)
  const perspRef = useRef<PerspImpl | null>(null)
  const isOrtho = cameraType === 'orthographic'

  return (
    <div role="region" aria-label="Santorini game board" className="game-board-canvas">
      <CanvasErrorBoundary fallback={boardUnavailable}>
        <Canvas fallback={boardUnavailable} shadows style={{ width: '100%', height: '100%' }}>
          <Suspense fallback={
            <mesh position={[0, 1, 0]}>
              <boxGeometry args={[1, 1, 1]} />
              <meshStandardMaterial color="#888888" />
            </mesh>
          }>
            {/* Resize handler */}
            <CameraResizeHandler
              orthoRef={orthoRef}
              perspRef={perspRef}
              isOrtho={isOrtho}
            />

            {/* Two cameras - only one is active via makeDefault */}
            <OrthographicCamera
              ref={orthoRef}
              makeDefault={isOrtho}
              position={ORTHO_POSITION}
              zoom={ORTHO_ZOOM}
              near={0.1}
              far={1000}
            />
            <PerspectiveCamera
              ref={perspRef}
              makeDefault={!isOrtho}
              position={PERSP_POSITION}
              fov={PERSP_FOV}
              near={0.1}
              far={1000}
            />

            {/* Lighting */}
            <ambientLight intensity={0.4} />
            <directionalLight
              position={[10, 10, 5]}
              intensity={1}
              castShadow
              shadow-mapSize-width={2048}
              shadow-mapSize-height={2048}
            />

            {/* Environment */}
            <color attach="background" args={['#87CEEB']} />
            <hemisphereLight args={['#87CEEB', '#8B4513', 0.6]} />

            {/* 3D Board */}
            <Board3D debugState={debugState} onCellClick={onCellClick} canPlay={canPlay} onMoveError={(message) => showToast(message, 'error')} />

            {/* Camera Controls */}
            <OrbitControls
              ref={controlsRef}
              enablePan={false}
              enableZoom={true}
              enableRotate={true}
              enableDamping={!prefersReducedMotion()}
              target={[0, 0, 0]}
              maxPolarAngle={Math.PI / 2.2}
              minZoom={isOrtho ? 0.5 : undefined}
              maxZoom={isOrtho ? 3 : undefined}
              minDistance={isOrtho ? undefined : 6}
              maxDistance={isOrtho ? undefined : 20}
            />
          </Suspense>
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  )
})

export default GameBoard
