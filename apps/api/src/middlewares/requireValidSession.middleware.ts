import { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/appError.error.js";
import { AUTH_TOKEN, ERROR_RESPONSE_CODE } from "@odiano/shared";
import { checkIsSessionRevoked } from "../services/session.service.js";
import { UnauthorizedError } from "../errors/unauthorized.error.js";
import { User } from "../models/user.model.js";
import { authCookieOptions } from "../libs/auth/auth.cookie.js";
import { getTrustedDeviceCookieName } from "../helpers/auth/trustedDevice.helper.js";
import { generateCookieOptions } from "../utils/cookieOptions.js";
import { ONE_DAY_MS } from "../consts/time.const.js";
const requireValidSession = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.userId;
        const sessionId = req.sessionId;

        if(!sessionId || !userId) {
            throw UnauthorizedError;
        }

        // validate session
        const isRevoked = await checkIsSessionRevoked(sessionId);
        if (isRevoked) {
            // delete cookies
            const user = await User.findById(userId).select("cookieId settings.security.forgetAfter").lean();
        
            res.clearCookie(AUTH_TOKEN.REFRESH, authCookieOptions());
            
            if (user?.cookieId) {
                res.clearCookie(getTrustedDeviceCookieName(user.cookieId), generateCookieOptions(ONE_DAY_MS * user.settings.security.forgetAfter, true));
            }
        
            throw new AppError(401, ERROR_RESPONSE_CODE.revokedSession, "revoked session");
        }

        next();
    } catch (err) {
        next(err);
    }
}

export default requireValidSession;