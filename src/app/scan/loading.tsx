/**
 * loading.tsx
 *
 * Next.js loading UI for the scan page.
 */

export default function ScanLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div
        className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent"
        role="status"
        aria-label="読み込み中"
      />
    </div>
  )
}
