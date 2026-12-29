import { createInMemoryLimiter } from "../core/limiter.factory.js";

export const reportLimiter = createInMemoryLimiter({duration : 20, points : 4, keyPrefix : "report:"});