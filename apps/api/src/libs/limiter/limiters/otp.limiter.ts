import { createLimiter } from "../core/limiter.factory.js";

export const otpLimiter = createLimiter({
    duration : 12,
    points: 2,
    keyPrefix: "otp:",
})