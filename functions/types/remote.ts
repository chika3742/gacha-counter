import { z } from "zod"

export const RemoteGachaLogResponseItem = z.looseObject({
  item_type: z.string(),
  uid: z.string(),
  time: z.string(),
  lang: z.string(),
  rank_type: z.string(),
  id: z.string(),
  gacha_type: z.string(),
  name: z.string(),
})

export const RemoteGachaLogResponse = z.looseObject({
  retcode: z.number(),
  message: z.string(),
  data: z.looseObject({
    list: z.array(RemoteGachaLogResponseItem),
  }).nullable().optional(),
})
export type RemoteGachaLogResponse = z.input<typeof RemoteGachaLogResponse>

export type RemoteGachaLogResponseItem = z.input<typeof RemoteGachaLogResponseItem>
