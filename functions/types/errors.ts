import type { RemoteGachaLogResponse } from "./remote.js"

export class RemoteApiError extends Error {
  constructor(public readonly response: RemoteGachaLogResponse) {
    super()
  }
}
