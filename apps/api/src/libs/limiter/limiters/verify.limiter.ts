import { createRedisLimiter } from "../core/limiter.factory.js";

export const verifyLimiter = createRedisLimiter({duration : 30, keyPrefix : "verify:", points : 5});