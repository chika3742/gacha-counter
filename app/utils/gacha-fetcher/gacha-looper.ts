import { takeWhile } from "es-toolkit"
import type { ParsedUrl } from "~/types/parsed-url.js"
import type { ClientGameMeta } from "~/types/client-game-meta.js"
import type { GameType } from "~~/functions/constants.js"
import { FetchGachaLogResponse, type FetchGachaLogRequest } from "~~/functions/api/fetch-gacha-log-v2.js"
import { GachaFetchApiError, GachaFetchClientError } from "~/types/errors.js"
import { GachaApi } from "~~/functions/utils/gacha-api.js"
import type { GachaLogResponseItemWithQueryGachaType } from "~/types/gacha-log-response-item-with-query-gacha-type.js"
import { sleep } from "~/utils/gacha-fetcher/sleep.js"
import { retryOnTooManyRequests } from "~/utils/gacha-fetcher/retry-on-too-many-requests.js"

export class GachaLooper {
  constructor(
    private readonly game: GameType,
    private readonly urlInfo: ParsedUrl,
    private readonly gameMeta: ClientGameMeta,
    private readonly untilLatestRare: boolean,
    private readonly uid: string | null,
    private readonly lang: string,
  ) {
    this.totalGachaTypes = gameMeta.gachaTypes.length
  }

  onProgress: (() => void) | undefined
  fetchedCount: number = 0
  gachaTypeProgress: number = 0
  totalGachaTypes: number
  private newResults: GachaLogResponseItemWithQueryGachaType[] = []
  consumeResults() {
    const results = this.newResults
    this.newResults = []
    return results
  }

  private async fetchGachaType(type: string, latestId: string | undefined) {
    let currentEndId = "0"
    let fetchedLowerRare = false
    let fetchedUpperRare = false

    while (true) {
      const query = new URLSearchParams({
        authkey: this.urlInfo.authkey,
        game: this.game,
        game_biz: this.urlInfo.gameBiz,
        lang: this.gameMeta.respectLang ? this.lang : "en",
        query_gacha_type: type,
        end_id: currentEndId,
        region: this.urlInfo.region,
      } satisfies FetchGachaLogRequest)
      let response: Response
      try {
        response = await retryOnTooManyRequests(() => fetch(`/api/fetch-gacha-log-v2?${query.toString()}`))
      } catch (e) {
        console.error(e)
        throw new GachaFetchClientError("errors.network")
      }

      if (!response.ok) {
        switch (response.status) {
          case 429:
            throw new GachaFetchClientError("errors.tooManyRequests")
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

      if (!data.success) {
        throw new GachaFetchApiError(data)
      }

      if (this.uid && data.list[0] && data.list[0].uid !== this.uid) {
        throw new GachaFetchClientError("errors.uidMismatch")
      }
      const newItems = takeWhile(data.list, item => item.id !== latestId)
        .map(item => ({
          ...item,
          queryGachaType: type,
        }))
      this.newResults.push(...newItems)
      this.fetchedCount += newItems.length
      this.onProgress?.()

      if (this.untilLatestRare) {
        for (const item of newItems) {
          if (item.rank_type === this.gameMeta.lowerRankType) fetchedLowerRare = true
          if (item.rank_type === this.gameMeta.upperRankType) fetchedUpperRare = true
        }
        if (fetchedLowerRare && fetchedUpperRare) {
          break
        }
      }
      if (newItems.length < GachaApi.itemsPerPage) {
        break
      }
      currentEndId = newItems.slice(-1)[0]!.id
      await sleep(800)
    }
  }

  async fetchAllGachaTypes(latestIds: Record<string, string>) {
    for (const gachaType of this.gameMeta.gachaTypes) {
      this.gachaTypeProgress++
      this.onProgress?.()
      await this.fetchGachaType(gachaType, latestIds[gachaType])
      await sleep(800)
    }
  }
}
