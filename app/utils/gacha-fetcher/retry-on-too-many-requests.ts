import { sleep } from "~/utils/gacha-fetcher/sleep.js"

type RetryOptions = {
  maxRetries?: number
  initialDelayMs?: number
  maxDelayMs?: number
}

export async function retryOnTooManyRequests(
  request: () => Promise<Response>,
  { maxRetries = 5, initialDelayMs = 1000, maxDelayMs = 60_000 }: RetryOptions = {},
): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const response = await request()
    if (response.status !== 429 || attempt >= maxRetries) {
      return response
    }

    const delayMs
      = parseRetryAfter(response.headers.get("Retry-After"))
        ?? backoff(attempt, initialDelayMs, maxDelayMs)
    await sleep(delayMs)
  }
}

function backoff(attempt: number, initialDelayMs: number, maxDelayMs: number): number {
  const cap = Math.min(initialDelayMs * 2 ** attempt, maxDelayMs)
  return cap / 2 + Math.random() * (cap / 2)
}

function parseRetryAfter(value: string | null): number | null {
  if (value === null) return null

  const trimmed = value.trim()
  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed) * 1000
  }

  const date = Date.parse(trimmed)
  if (Number.isNaN(date)) return null
  return Math.max(0, date - Date.now())
}
