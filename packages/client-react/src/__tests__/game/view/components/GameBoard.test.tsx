import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import GameBoard from '@/game/view/components/GameBoard'

const mocks = vi.hoisted(() => ({ Canvas: vi.fn() }))

vi.mock('@react-three/fiber', () => ({
  Canvas: mocks.Canvas,
  useThree: vi.fn(),
}))

vi.mock('@/game/view/components/Board3D', () => ({ default: () => null }))
vi.mock('@/shared/ui/useToast', () => ({ useToast: () => ({ showToast: vi.fn() }) }))

describe('GameBoard', () => {
  beforeEach(() => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: false })
    mocks.Canvas.mockImplementation(() => {
      throw new Error('THREE.WebGLRenderer: Error creating WebGL context.')
    })
  })

  it('shows a usable fallback when WebGL context creation fails', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})

    render(<GameBoard />)

    expect(screen.getByRole('alert')).toHaveTextContent(/3D board is unavailable/i)
    expect(screen.getByText(/Keyboard game controls below/i)).toBeInTheDocument()
  })
})
