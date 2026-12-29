import { createRedisLimiter } from "../core/limiter.factory.js";

export const shortUploadFileLimiter = createRedisLimiter({
    duration: 30,
    keyPrefix: "upload:file:30s:",
    points : 3,
})

export const longUploadFileLimiter = createRedisLimiter({
    duration : 1 * 24 * 60 * 60,
    keyPrefix : "upload:File:1d:",
    points : 40
})

