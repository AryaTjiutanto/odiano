import { store } from "../app/store";

const mainKey = "search";

export const searchKeys = {
    usersSearchResult : (query : string | undefined) : string[] => {
        const returnKey = [mainKey, "users"];

        if(query) returnKey.push(query);

        return returnKey;
    },
    postsSearchResult : (query :string | undefined) : string[] => {
        const returnKey = [mainKey, "posts"];

        if(query) returnKey.push(query);

        return returnKey;
    },
    postsMediaSearchResult : (query :string | undefined) : string[] => {
        const returnKey = [mainKey, "postsMedia"];

        if(query) returnKey.push(query);

        return returnKey;
    },
    hashtagsSearchResult : (query :string | undefined) : string[] => {
        const returnKey = [mainKey, "hashtags"];

        if(query) returnKey.push(query);

        return returnKey;
    },
    searchSuggestions : (query : string | undefined) : string[] => {
        const returnKey = [mainKey, "suggestions"];

        if(query) returnKey.push(query);

        return returnKey;
    },
    history : [mainKey, store.getState().auth.user?.id || "anonymous", "history"]
}