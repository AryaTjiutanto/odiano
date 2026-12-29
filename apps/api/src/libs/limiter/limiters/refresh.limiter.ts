import { createInMemoryLimiter } from "../core/limiter.factory.js";

export const refreshLimiter = createInMemoryLimiter({duration : 60, keyPrefix : "refresh:", points : 30})