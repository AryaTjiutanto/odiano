import { getCache, setCache } from "@odiano/redis";
import { tooManyAttemptHandler } from "./tooManyAttemptHandler.helper.js";

type Props = {
    cacheKey : string,
    maxAttempt? : number,
    errorMessage? : string,
    px? : number,
}

const DEFAULT_MAX_ATTEMPT = 3;
const DEFAULT_ERROR_MESSAGE = "You've reached the maximum attempts.";
const DEFAULT_PX = 1 * 24 * 60 * 60 * 1000;

export const trackAttemptHandler = async ({cacheKey, maxAttempt = DEFAULT_MAX_ATTEMPT, errorMessage = DEFAULT_ERROR_MESSAGE, px = DEFAULT_PX} : Props) : Promise<number> => {
    let attempt = Number(await getCache(cacheKey)) | 0;

    if (attempt >= maxAttempt) {
        return tooManyAttemptHandler({ cacheKey: cacheKey, message: errorMessage});
    }

    attempt++;
    await setCache(cacheKey, attempt, { PX: px });

    return attempt;
}