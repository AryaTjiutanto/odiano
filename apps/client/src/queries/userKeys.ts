import { store } from "../app/store";

const mainKey = "user";

export const userKeys = {
    profile: (username: string | undefined | null) : string[] => [mainKey, username ?? "anonymous", "profile"],
    checkUsername: (username: string) => [mainKey, "check", username],
    isFollowing: (targetId: string) : string[] => [mainKey, store.getState().auth.user?.id || "anonymous", 'is-following', targetId],

    sidebarSuggestions: [mainKey, "suggestions", "sidebar"],
    exploreSuggestions: [mainKey, "suggestions", "explore"],

    // mutuals: (id: string | undefined | null) => {
    //     if (!id) return [mainKey, "mutuals"];

    //     return [mainKey, id, "mutuals"]
    // },

    // following
    userFollowing: (targetId?: string | null | undefined ) : string[] => {
        const currentUserId = store.getState().auth.user?.id || "anonymous";

        if(targetId && targetId != currentUserId) {
            return [mainKey, currentUserId, "target", targetId, "following"]
        }

        return [mainKey, currentUserId, "following"]
    },
    userFollowers: (targetId?: string | null | undefined) : string[] => {
        const currentUserId = store.getState().auth.user?.id || "anonymous";

        if(targetId && targetId != currentUserId) {
            return [mainKey, currentUserId , "target", targetId, "followers"]
        }
        
        return [mainKey, currentUserId, "followers"]
    },

    // settings
    securitySettings : [mainKey, store.getState().auth.user?.id || "anonymous", "settings", "security"]
}