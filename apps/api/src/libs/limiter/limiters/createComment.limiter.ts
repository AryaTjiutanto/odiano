import { createRedisLimiter } from "../core/limiter.factory.js";

const commentLimiter = createRedisLimiter({
    duration : 1 * 30,
    points : 6,
    keyPrefix : "comment:create:",
});

export default commentLimiter;