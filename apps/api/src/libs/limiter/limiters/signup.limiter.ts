import { createRedisLimiter } from "../core/limiter.factory.js";

export const signupLimiter = createRedisLimiter({duration : (60 * 3), keyPrefix : "signup:", points : 15});