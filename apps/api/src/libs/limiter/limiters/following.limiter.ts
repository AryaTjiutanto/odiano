import { createInMemoryLimiter } from "../core/limiter.factory.js";

export const followingLimiter = createInMemoryLimiter({duration : 30, keyPrefix : "following:",points: 50});