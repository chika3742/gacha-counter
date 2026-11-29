import { z } from "zod"
import { gameTypes } from "../constants.js"
import { getGachaLog } from "../utils/gacha-api-v2.js"
import { RemoteGachaLogResponse } from "../types/remote.js"
import { RemoteApiError } from "../types/errors.js"

const FetchGachaLogRequest = z.looseObject({
  game: z.enum(gameTypes),
  query_gacha_type: z.coerce.number(),
  authkey: z.string().nonempty(),
  game_biz: z.string().nonempty(),
  region: z.string().nonempty(),
  lang: z.string().nonempty(),
  end_id: z.string().nonempty(),
})
export type FetchGachaLogRequest = z.input<typeof FetchGachaLogRequest>

export const FetchGachaLogResponse = z.union([
  z.object({
    success: z.literal(true),
    list: z.array(RemoteGachaLogResponse.shape.data.shape.list.element),
  }),
  z.object({
    success: z.literal(false),
    errorType: z.literal("remote-api-error"),
    retcode: z.number(),
  }),
  z.object({
    success: z.literal(false),
    errorType: z.literal("unknown"),
  }),
])
export type FetchGachaLogResponse = z.input<typeof FetchGachaLogResponse>

export const onRequest: PagesFunction = async (context) => {
  if (context.request.method !== "GET") {
    return new Response("Method Not Allowed", { status: 405 })
  }

  const rawQuery = Object.fromEntries(new URL(context.request.url).searchParams.entries())
  const queryParseResult = FetchGachaLogRequest.safeParse(rawQuery)
  if (!queryParseResult.success) {
    console.error("Failed to parse the request", queryParseResult.error)
    return new Response("Invalid query", { status: 400 })
  }
  const request = queryParseResult.data

  try {
    const result = await getGachaLog({
      game: request.game,
      queryGachaType: request.query_gacha_type.toString(),
      region: request.region,
      lang: request.lang,
      endId: request.end_id,
      authkey: request.authkey,
      game_biz: request.game_biz,
    })
    return Response.json({
      success: true,
      list: result,
    } satisfies FetchGachaLogResponse)
  } catch (e) {
    if (e instanceof RemoteApiError) {
      return Response.json({
        success: false,
        errorType: "remote-api-error",
        retcode: e.response.retcode,
      } satisfies FetchGachaLogResponse, { status: 500 })
    } else {
      return Response.json({
        success: false,
        errorType: "unknown",
      } satisfies FetchGachaLogResponse, { status: 500 })
    }
  }
}
