/**
 * Tests for src/lib/services/image-compressor.ts
 *
 * Strategy
 * --------
 * - compressImage uses browser Canvas API, so we mock canvas, File, Blob,
 *   createObjectURL, and Image in a jsdom-like environment.
 * - Tests verify: compression, resize, passthrough for small images.
 *
 * TDD cycle: tests written BEFORE implementation.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'

// ---------------------------------------------------------------------------
// Canvas / browser API mocks
// ---------------------------------------------------------------------------

const mockToDataURL = vi.fn()
const mockGetContext = vi.fn()
const mockDrawImage = vi.fn()
const mockCanvasCtx = {
  drawImage: mockDrawImage,
}

const mockCanvas = {
  getContext: mockGetContext,
  toDataURL: mockToDataURL,
  width: 0,
  height: 0,
}

vi.stubGlobal('document', {
  createElement: vi.fn((tag: string) => {
    if (tag === 'canvas') return mockCanvas
    return {}
  }),
})

// Mock Image constructor
class MockImage {
  onload: (() => void) | null = null
  onerror: ((e: unknown) => void) | null = null
  src = ''
  naturalWidth = 0
  naturalHeight = 0

  constructor() {
    // simulate async load triggered by src setter
  }
}

vi.stubGlobal('Image', MockImage)

// createObjectURL / revokeObjectURL — patch onto the existing URL class
URL.createObjectURL = vi.fn(() => 'blob:mock-url')
URL.revokeObjectURL = vi.fn()

// ---------------------------------------------------------------------------
// Helper: build a mock File of a given size (in bytes)
// ---------------------------------------------------------------------------

function makeMockFile(sizeBytes: number, type = 'image/jpeg'): File {
  const content = new Uint8Array(sizeBytes).fill(0xff)
  return new File([content], 'test.jpg', { type })
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('compressImage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetContext.mockReturnValue(mockCanvasCtx)
    // Default: return a valid base64 data URL
    mockToDataURL.mockReturnValue('data:image/jpeg;base64,/9j/abc123')
  })

  it('returns base64 string without data URL prefix', async () => {
    const { compressImage } = await import('../image-compressor')

    const file = makeMockFile(100 * 1024) // 100 KB – small enough
    mockToDataURL.mockReturnValue('data:image/jpeg;base64,RESULTBASE64')

    // Trigger image load
    const origImage = global.Image
    global.Image = class {
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      naturalWidth = 800
      naturalHeight = 600
      set src(_v: string) {
        setTimeout(() => this.onload?.(), 0)
      }
    } as unknown as typeof Image

    const result = await compressImage(file)

    expect(result).toBe('RESULTBASE64')
    expect(result).not.toContain('data:')

    global.Image = origImage
  })

  it('compresses images over 200KB', async () => {
    vi.resetModules()
    const { compressImage } = await import('../image-compressor')

    const bigFile = makeMockFile(300 * 1024) // 300 KB

    const origImage = global.Image
    global.Image = class {
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      naturalWidth = 2000
      naturalHeight = 1500
      set src(_v: string) {
        setTimeout(() => this.onload?.(), 0)
      }
    } as unknown as typeof Image

    mockToDataURL
      .mockReturnValueOnce(
        // First call: still over limit — return big fake data
        'data:image/jpeg;base64,' + 'A'.repeat(300 * 1024)
      )
      .mockReturnValue('data:image/jpeg;base64,COMPRESSED')

    const result = await compressImage(bigFile, { maxSizeKB: 200 })
    expect(typeof result).toBe('string')
    expect(result.length).toBeGreaterThan(0)

    global.Image = origImage
  })

  it('resizes image to max 1200px width when wider', async () => {
    vi.resetModules()
    const { compressImage } = await import('../image-compressor')

    const wideFile = makeMockFile(50 * 1024)

    const origImage = global.Image
    global.Image = class {
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      naturalWidth = 3000
      naturalHeight = 2000
      set src(_v: string) {
        setTimeout(() => this.onload?.(), 0)
      }
    } as unknown as typeof Image

    mockToDataURL.mockReturnValue('data:image/jpeg;base64,RESIZED')

    await compressImage(wideFile, { maxWidthPx: 1200 })

    // Canvas width should be capped at 1200
    expect(mockCanvas.width).toBe(1200)
    // Height should maintain aspect ratio: 2000 * (1200/3000) = 800
    expect(mockCanvas.height).toBe(800)

    global.Image = origImage
  })

  it('does not resize when image is within maxWidthPx', async () => {
    vi.resetModules()
    const { compressImage } = await import('../image-compressor')

    const smallFile = makeMockFile(50 * 1024)

    const origImage = global.Image
    global.Image = class {
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      naturalWidth = 800
      naturalHeight = 600
      set src(_v: string) {
        setTimeout(() => this.onload?.(), 0)
      }
    } as unknown as typeof Image

    mockToDataURL.mockReturnValue('data:image/jpeg;base64,SMALL')

    await compressImage(smallFile, { maxWidthPx: 1200 })

    expect(mockCanvas.width).toBe(800)
    expect(mockCanvas.height).toBe(600)

    global.Image = origImage
  })

  it('throws on image load error', async () => {
    vi.resetModules()
    const { compressImage } = await import('../image-compressor')

    const file = makeMockFile(10 * 1024)

    const origImage = global.Image
    global.Image = class {
      onload: (() => void) | null = null
      onerror: ((e: unknown) => void) | null = null
      naturalWidth = 0
      naturalHeight = 0
      set src(_v: string) {
        setTimeout(() => this.onerror?.(new Error('load error')), 0)
      }
    } as unknown as typeof Image

    await expect(compressImage(file)).rejects.toThrow()

    global.Image = origImage
  })

  it('supports JPEG, PNG, and HEIC file types', async () => {
    vi.resetModules()
    const { compressImage } = await import('../image-compressor')

    const types = ['image/jpeg', 'image/png', 'image/heic']

    const origImage = global.Image
    global.Image = class {
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      naturalWidth = 400
      naturalHeight = 300
      set src(_v: string) {
        setTimeout(() => this.onload?.(), 0)
      }
    } as unknown as typeof Image

    mockToDataURL.mockReturnValue('data:image/jpeg;base64,OK')

    for (const type of types) {
      const file = makeMockFile(50 * 1024, type)
      const result = await compressImage(file)
      expect(typeof result).toBe('string')
    }

    global.Image = origImage
  })
})
