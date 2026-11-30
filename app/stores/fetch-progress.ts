import { toGachaLogEntry } from "~/types/db.js"
import { db } from "~/dexie/db.js"
import type { ParsedUrl } from "~/types/parsed-url.js"
import { GachaLooper } from "~/utils/gacha-fetcher/gacha-looper.js"
import type { GameType } from "~~/functions/constants.js"
import { clientGameMeta } from "~/constants/client-game-meta.js"

export const useFetchProgressStore = defineStore("fetch-progress", {
  state: () => ({
    inProgress: false,
    game: null as GameType | null,
    fetchedCount: 0,
    gachaTypeProgress: 0,
    totalGachaTypes: 0,
  }),
  actions: {
    /// Returns the number of history fetched.
    async fetch(game: GameType, parsed: ParsedUrl, untilLatestRare: boolean, uid: string | null, lang: string, latestIds: Record<string, string>): Promise<number> {
      const looper = new GachaLooper(
        game, parsed, clientGameMeta[game], untilLatestRare, uid, lang,
      )

      this.inProgress = true
      this.game = game
      this.fetchedCount = 0
      this.gachaTypeProgress = 0
      this.totalGachaTypes = looper.totalGachaTypes
      looper.onProgress = () => {
        this.fetchedCount = looper.fetchedCount
        this.gachaTypeProgress = looper.gachaTypeProgress

        const data = looper.consumeResults()
        const list = data.map(e => toGachaLogEntry(e, game))
        db.gachaLogs.bulkAdd(list)
      }

      try {
        await looper.fetchAllGachaTypes(latestIds)
      } finally {
        this.inProgress = false
      }

      return looper.fetchedCount
    },
  },
})
