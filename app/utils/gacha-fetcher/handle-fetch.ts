import { sleep } from "~/utils/gacha-fetcher/sleep.js"
import { GachaFetchApiError, GachaFetchClientError } from "~/types/errors.js"
import { FetchGachaLogResponse } from "~~/functions/api/fetch-gacha-log-v2.js"

const maxRetries = 5
const initialDelayMs = 1000
const maxDelayMs = 30_000
const RETCODE_TOO_MANY_REQUESTS = -110

export async function handleFetch(
  request: () => Promise<Response>,
): Promise<FetchGachaLogResponse & { success: true }> {
  for (let attempt = 0; ; attempt++) {
    let response: Response
    try {
      response = await request()
    } catch (e) {
      throw new GachaFetchClientError("errors.network", e)
    }
    if (!response.ok) {
      switch (response.status) {
        case 400:
          throw new GachaFetchClientError("errors.badRequest")
        case 500:
          throw new GachaFetchClientError("errors.server")
        default:
          throw new GachaFetchClientError("errors.unknown")
      }
    }

    let data: FetchGachaLogResponse
    try {
      data = FetchGachaLogResponse.parse(await response.json())
    } catch (e) {
      console.error(e)
      throw new GachaFetchClientError("errors.invalidResponse")
    }

    if (data.success) {
      return data
    }

    if (data.errorType !== "remote-api-error" || data.retcode !== RETCODE_TOO_MANY_REQUESTS) {
      throw new GachaFetchApiError(data)
    }

    if (attempt >= maxRetries) {
      throw new GachaFetchClientError("errors.tooManyRequests")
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
