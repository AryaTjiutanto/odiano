import { createLimiter } from "../core/limiter.factory.js";

export const updateSettingLimiter = createLimiter({
    duration : 10,
    keyPrefix : "api:setting:update:",
    points : 6
})