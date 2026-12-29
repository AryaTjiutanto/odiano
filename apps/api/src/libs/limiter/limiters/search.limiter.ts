import { createInMemoryLimiter } from "../core/limiter.factory.js";

export const searchLimiter = createInMemoryLimiter({duration : 8, keyPrefix : "search:", points : 6});