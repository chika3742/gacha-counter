import type { GameType } from "~~/functions/constants.js"
import type { ClientGameMeta } from "~/types/client-game-meta.js"

export const clientGameMeta: Record<GameType, ClientGameMeta> = {
  genshin: {
    respectLang: false,
    lowerRankType: "4",
    upperRankType: "5",
    gachaTypes: ["301", "302", "500", "200"],
  },
  hsr: {
    respectLang: false,
    lowerRankType: "4",
    upperRankType: "5",
    gachaTypes: ["11", "12", "21", "22", "1"],
  },
  zzz: {
    respectLang: true,
    lowerRankType: "3",
    upperRankType: "4",
    gachaTypes: ["2", "3", "1", "5"],
  },
}
