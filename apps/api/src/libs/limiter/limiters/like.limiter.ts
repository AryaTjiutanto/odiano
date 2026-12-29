import { createInMemoryLimiter } from "../core/limiter.factory.js";

export const likeLimiter = createInMemoryLimiter({duration : 15, keyPrefix : "like:", points: 10});