/**
 * ocr-service.ts
 *
 * Server-side Google Cloud Vision API OCR service.
 * Converts a base64-encoded image to raw extracted text.
 */

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const VISION_API_URL =
  'https://vision.googleapis.com/v1/images:annotate'

// ---------------------------------------------------------------------------
// Implementation
// ---------------------------------------------------------------------------

/**
 * Sends a base64-encoded image to Google Cloud Vision API and returns
 * the full text extracted by OCR.
 *
 * @param base64Image - Pure base64 string (not a data URL)
 * @returns Raw OCR text, or empty string if no text found
 * @throws Error if API key is missing or the API returns an error
 */
export async function performOcr(base64Image: string): Promise<string> {
  const apiKey = process.env.GOOGLE_CLOUD_VISION_API_KEY
  if (!apiKey) {
    throw new Error(
      'Missing environment variable: GOOGLE_CLOUD_VISION_API_KEY'
    )
  }

  const url = `${VISION_API_URL}?key=${apiKey}`

  const body = JSON.stringify({
    requests: [
      {
        image: { content: base64Image },
        features: [{ type: 'TEXT_DETECTION', maxResults: 1 }],
      },
    ],
  })

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    const message =
      (errorData as { error?: { message?: string } }).error?.message ??
      `HTTP ${response.status}`
    throw new Error(`Google Vision API error: ${message}`)
  }

  type VisionResponse = {
    responses: Array<{
      fullTextAnnotation?: { text: string }
    }>
  }

  const data = (await response.json()) as VisionResponse
  return data.responses?.[0]?.fullTextAnnotation?.text ?? ''
}
