import type { GameType } from "../constants.js"
import { serverGameMeta } from "../constants.js"
import type { RemoteGachaLogResponseItem } from "../types/remote.js"
import { RemoteGachaLogResponse } from "../types/remote.js"
import { RemoteApiError } from "../types/errors.js"

const headers = {
  "User-Agent": "Mozilla/5.0 (iPad; CPU OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
  "Origin": "https://gs.hoyoverse.com",
  "Referer": "https://gs.hoyoverse.com/",
  "Sec-Fetch-Site": "same-site",
  "Sec-Fetch-Mode": "cors",
  "Sec-Fetch-Dest": "empty",
}

const itemsPerPage = 20

export interface GetGachaLogOptions {
  game: GameType
  queryGachaType: string
  endId: string | undefined
  lang: string
  game_biz: string
  authkey: string
  region: string
}

export const getGachaLog = async ({ game, queryGachaType, endId, lang, game_biz, authkey, region }: GetGachaLogOptions): Promise<RemoteGachaLogResponseItem[]> => {
  const gameMeta = serverGameMeta[game]
  const params = {
    authkey_ver: "1",
    sign_type: "2",
    auth_appid: "webview_gacha",
    game_biz,
    size: itemsPerPage.toString(),
    authkey,
    region,
    [gameMeta.queryKey]: queryGachaType,
    lang,
    end_id: endId ?? "0",
  }
  const endpoint = gameMeta.endpointOverrides?.[queryGachaType] ?? gameMeta.endpoint
  const url = new URL(`${endpoint}?${new URLSearchParams(params).toString()}`)

  const result = await fetch(url, {
    headers,
  })
  if (!result.ok) {
    throw new Error(`Request failed with status ${result.status} ${result.statusText}`)
  }
  const parsedResult = RemoteGachaLogResponse.parse(await result.json())
  if (parsedResult.retcode !== 0 || !parsedResult.data) {
    throw new RemoteApiError(parsedResult)
  }
  return parsedResult.data.list
}
