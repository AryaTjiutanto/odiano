import { createRedisLimiter } from "../core/limiter.factory.js";

export const createPostLimiter = createRedisLimiter({duration:10 * 60, keyPrefix : "post:create:", points : 11})