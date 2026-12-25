import { getRedis } from "./client.js";

type CacheOptions = {
    NX? : boolean,
    PX? : number,
};

const redis = getRedis();

export const setCache = async (key : string, payload : object | string | number, options : CacheOptions) => {
    let data = typeof payload == "object" ? JSON.stringify(payload) : payload;

    console.log(`log (info) : set cache key`, {
        key,
        payload,
        options
    })

    try {
        if(options.NX && options.PX) {
            await redis.set(key, data, "PX", options.PX, "NX");
        } else if(options.NX) {
            await redis.set(key, data, "NX");
        } else if(options.PX) {
            await redis.set(key, data, "PX", options.PX);
        } else {
            await redis.set(key, data);
        }

        return true;
    } catch {
        throw new Error("Error went set the data");
    }
}

export const getCache = async <T>(key : string) : Promise<T | null> => {
    console.log(`log (info) : get cache`, {
        key,
    })

    try {
        const cache = await redis.get(key);

        if(!cache) {
            return null;
        }

        try {
            return JSON.parse(cache);
        } catch {
            return cache as T
        }
    } catch {
        throw new Error("Failed to get cache");
    }
}

export const delCache = async (key : string) => {
    console.log(`log (info) : del cache`, {
        key,
    })
    
    try {
        await redis.del(key);

        return true;
    } catch {
        throw new Error("Failed to delete cache");
    }
}

export const getCachePTTL = async (key : string) => {
    console.log(`log (info) : get cache ttl`, {
        key,
    })

    try {
        const ttl = await redis.pttl(key);

        if(ttl === -2) {
            return null;
        }

        if(ttl === -1) {
            return Infinity;
        }

        return ttl;
    } catch {
        throw new Error("Failed to get Cache TTL");
    }
}

export const isCacheExist = async (key : string) => {
    console.log(`log (info) : is cache exist`, {
        key,
    })

    try {
        return await redis.exists(key);
    } catch {
        throw new Error("Failed to check Cache");
    }
}