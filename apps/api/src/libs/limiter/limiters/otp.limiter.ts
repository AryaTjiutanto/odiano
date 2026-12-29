import { createRedisLimiter } from "../core/limiter.factory.js";

export const otpLimiter = createRedisLimiter({
    duration : 12,
    points: 2,
    keyPrefix: "otp:",
})