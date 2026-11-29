import type { FetchGachaLogResponse } from "~~/functions/api/fetch-gacha-log-v2.js"

export class GachaFetchApiError extends Error {
  constructor(public readonly errorResponse: FetchGachaLogResponse & { success: false }) {
    super()
  }

  get messageI18nKey() {
    switch (this.errorResponse.errorType) {
      case "remote-api-error":
        switch (this.errorResponse.retcode) {
          case -101:
            return "errors.authKeyTimeout"
          case -100:
            return "errors.invalidAuthKey"
          case -1:
            return "errors.authkeyInvalidOrTimeout"
          case -110:
            return "errors.tooManyRequests"
          default:
            return "errors.unknown"
        }
      case "unknown":
        return "errors.unknown"
    }
  }
}

export class GachaFetchClientError extends Error {
  constructor(public readonly messageI18nKey: string, cause?: unknown) {
    super(messageI18nKey, { cause })
  }
}
