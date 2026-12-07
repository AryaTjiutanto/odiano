import { store } from "../app/store";

const mainKey = "notification";

export const notificationKeys = {
    read: [mainKey, store.getState().auth.user?.id, "read"],
    unread: [mainKey, store.getState().auth.user?.id, "unread"],
};