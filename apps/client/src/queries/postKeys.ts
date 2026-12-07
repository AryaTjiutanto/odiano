import { store } from "../app/store";

const mainKey = "post";

export const postKeys = {
    all: [mainKey],
    explore : [mainKey, "explore"],
    detail: (publicId: string) : string[] => [mainKey, publicId],
    
    userPosts : (username : string) : string[] => [mainKey, "user" , username],

    comment : (commentId : string) : string[] => [mainKey, "comment", commentId],
    comments: (postId: string, exclude?: string | undefined | null) : string[] => {
        if(exclude) {
            return [mainKey, postId, "comments", exclude];
        }

        return [mainKey, postId, "comments"];
    },
    currentUserComments: (postId: string) : string[] => [mainKey, postId, store.getState().auth.user?.id || "anonymous", "comments", "me"],
};