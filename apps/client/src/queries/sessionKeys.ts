import { store } from "../app/store"

const mainKey = "session"

export const sessionKeys = {
    "all" : [mainKey, store.getState().auth.user?.id, "all"]
}