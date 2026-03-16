/**
 * Tests for src/components/scan/image-uploader.tsx
 *
 * Strategy
 * --------
 * - Uses React Testing Library in jsdom environment.
 * - Tests: file button, camera capture support, preview, onSelect callback.
 *
 * TDD cycle: tests written BEFORE implementation.
 *
 * @vitest-environment jsdom
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom'

// ---------------------------------------------------------------------------
// Mock URL.createObjectURL for jsdom
// ---------------------------------------------------------------------------

URL.createObjectURL = vi.fn(() => 'blob:mock-preview-url')
URL.revokeObjectURL = vi.fn()

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ImageUploader', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders a file selection button', async () => {
    const { ImageUploader } = await import('../image-uploader')
    render(<ImageUploader onSelect={vi.fn()} />)

    // Should have an input[type=file] or a button to trigger file selection
    const input = document.querySelector('input[type="file"]')
    expect(input).toBeInTheDocument()
  })

  it('supports camera capture via accept and capture attributes', async () => {
    const { ImageUploader } = await import('../image-uploader')
    render(<ImageUploader onSelect={vi.fn()} />)

    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    expect(input).toBeInTheDocument()
    expect(input.accept).toMatch(/image/)
    expect(input.getAttribute('capture')).toBe('environment')
  })

  it('shows image preview after file selection', async () => {
    const { ImageUploader } = await import('../image-uploader')
    const mockFile = new File(['fake-image-data'], 'receipt.jpg', { type: 'image/jpeg' })
    const onSelect = vi.fn()

    render(<ImageUploader onSelect={onSelect} />)

    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    await userEvent.upload(input, mockFile)

    // Preview image should appear
    await waitFor(() => {
      const preview = screen.queryByRole('img')
      expect(preview).toBeInTheDocument()
    })
  })

  it('calls onSelect callback after file selection', async () => {
    const { ImageUploader } = await import('../image-uploader')
    const mockFile = new File(['fake-image-data'], 'receipt.jpg', { type: 'image/jpeg' })
    const onSelect = vi.fn()

    render(<ImageUploader onSelect={onSelect} />)

    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    await userEvent.upload(input, mockFile)

    await waitFor(() => {
      expect(onSelect).toHaveBeenCalledWith(mockFile)
    })
  })

  it('shows a visible button/label for file selection', async () => {
    const { ImageUploader } = await import('../image-uploader')
    render(<ImageUploader onSelect={vi.fn()} />)

    // Should have some clickable UI element
    const button = screen.queryByRole('button') ?? document.querySelector('label')
    expect(button).toBeInTheDocument()
  })

  it('does not call onSelect when no file is chosen', async () => {
    const { ImageUploader } = await import('../image-uploader')
    const onSelect = vi.fn()

    render(<ImageUploader onSelect={onSelect} />)

    expect(onSelect).not.toHaveBeenCalled()
  })
})
