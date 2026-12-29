import { createInMemoryLimiter } from "../core/limiter.factory.js";

export const postIndexLimiter = createInMemoryLimiter({duration : 30, keyPrefix : "posts:index:", points : 10}); 