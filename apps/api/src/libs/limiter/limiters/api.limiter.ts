import { createLimiter } from "../core/limiter.factory.js";

export const apiLimiter = createLimiter({duration : 30, points : 30, keyPrefix : "api:"});