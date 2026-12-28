import { Redis } from "ioredis";

let redis: Redis | null = null;

export function getRedis() {
    if (!redis) {
        const NODE_ENV = process.env.NODE_ENV;
        const redisUrl = process.env.REDIS_URL;

        if (!redisUrl) {
            throw new Error("Something is Missing");
        }

        if (NODE_ENV == "production") {
            redis = new Redis(redisUrl, {
                tls: {
                    servername: new URL(redisUrl).hostname
                },
                maxRetriesPerRequest: null,
                retryStrategy(times) {
                    const baseDelay = 200;
                    const maxDelay = 10_000;
                    const exponentialDelay = Math.min(baseDelay * 2 ** (times - 1), maxDelay);
                    const jitter = Math.floor(Math.random() * 250);
                    return exponentialDelay + jitter;
                },
            })
        } else {
            redis = new Redis(redisUrl, { maxRetriesPerRequest: null });
        }

        redis.on("error", (err: unknown) => {
            console.log(err);
        })
    }

    return redis;
}