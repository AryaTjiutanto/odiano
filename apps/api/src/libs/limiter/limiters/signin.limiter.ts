import { createRedisLimiter } from "../core/limiter.factory.js";

export const signinLimiter = createRedisLimiter({duration : 60, keyPrefix : "signin:", points : 10});