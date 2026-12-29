import { createInMemoryLimiter } from "../core/limiter.factory.js";

export const apiLimiter = createInMemoryLimiter({duration : 30, points : 30, keyPrefix : "api:"});