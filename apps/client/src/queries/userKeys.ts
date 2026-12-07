const mainKey = "user";

export const userKeys = {
    profile: (id?: string) => [mainKey, id, "profile"],
    checkUsername: (username: string) => [mainKey, "check", username],
    isFollowing: (currentId : string, targetId: string) => [mainKey, currentId, 'is-following', targetId],

    sidebarSuggestions: [mainKey, "suggestions", "sidebar"],
    exploreSuggestions: [mainKey, "suggestions", "explore"],

    // mutuals: (id: string | undefined | null) => {
    //     if (!id) return [mainKey, "mutuals"];

    //     return [mainKey, id, "mutuals"]
    // },

    // following
    currentUserFollowing : (currentUserId : string) => [mainKey, currentUserId, 'following'],

    userFollowing: (currentId : string, targetId: string) => [mainKey, currentId , "target", targetId, "following"],
    userFollowers: (currentId : string, targetId: string) => [mainKey, currentId , "target", targetId, "followers"],

    // settings
    securitySettings : (id : string) => [mainKey, id, "settings", "security"]
}