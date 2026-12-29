import { createInMemoryLimiter } from "../core/limiter.factory.js";

export const updateSettingLimiter = createInMemoryLimiter({
    duration : 10,
    keyPrefix : "api:setting:update:",
    points : 6
})