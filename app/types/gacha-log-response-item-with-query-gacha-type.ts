import type { RemoteGachaLogResponseItem } from "~~/functions/types/remote.js"

export type GachaLogResponseItemWithQueryGachaType = RemoteGachaLogResponseItem & { queryGachaType: string }
