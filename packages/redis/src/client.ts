import { Redis, type RedisOptions } from "ioredis";

let redis: Redis | null = null;
let lastErrorLog = 0;

export function getRedis(): Redis {
    if (redis) return redis;

    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl) {
        throw new Error("REDIS_URL is missing");
    }

    const isProduction = process.env.NODE_ENV === "production";
    const useTls = redisUrl.startsWith("rediss://");

    const options: RedisOptions = {
        maxRetriesPerRequest: null,
        enableReadyCheck: true,
        ...(isProduction && useTls
            ? {
                  tls: {
                      servername: new URL(redisUrl).hostname,
                  },
              }
            : {}),
        retryStrategy(times) {
            const baseDelay = 200;
            const maxDelay = 10_000;
            const exponentialDelay = Math.min(baseDelay * 2 ** (times - 1), maxDelay);
            const jitter = Math.floor(Math.random() * 250);
            return exponentialDelay + jitter;
        },
    };

    const client = new Redis(redisUrl, options);

    client.on("error", (err: Error) => {
        const now = Date.now();
        
        if (now - lastErrorLog > 30_000) {
            lastErrorLog = now;
            console.error("[redis] connection error:", err.message);
        }
    });

    client.on("ready", () => {
        console.log("[redis] ready");
    });

    redis = client;
    return redis;
}
