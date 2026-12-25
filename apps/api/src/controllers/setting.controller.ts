import { UnauthorizedError } from "../errors/unauthorized.error.js";
import * as settingServices from "../services/setting.service.js"
import { Request, Response, NextFunction } from "express"
import { successResponseData } from "../utils/response.util.js";
import { SUCCESS_RESPONSE_CODE, UserSecuritySettings } from "@odiano/shared";
import { ReqBody } from "../types/request.type.js";
import { SetSecuritySchema } from "../validations/settings/security.validation.js";
import { getTrustedDeviceCookieName } from "../helpers/auth/trustedDevice.helper.js";
import { generateCookieOptions } from "../utils/cookieOptions.js";
import { ONE_DAY_MS } from "../consts/time.const.js";

export const getSecuritySettings = async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.userId;

    try {
        if (!userId) {
            throw new UnauthorizedError();
        }

        const settings = await settingServices.getSecuritySettings(userId);

        res.status(200).json(successResponseData<UserSecuritySettings>(SUCCESS_RESPONSE_CODE.success, "success", settings));
    } catch (err) {
        next(err);
    }
}

export const updateSecuritySetting = async (req: ReqBody<SetSecuritySchema>, res: Response, next: NextFunction) => {
    const userId = req.userId;
    const sessionId = req.sessionId;
    
    try {
        if (!userId || !sessionId) {
            throw new UnauthorizedError();
        }

        const userAgent = req.headers["user-agent"] || null;

        const result = await settingServices.updateSecuritySetting({
            settings: req.body,
            userId,
            sessionId: sessionId,
            userAgent,
            cookies : req.cookies,
        });

        // handle trusted device
        if(result.updateTrustedDeviceToken) {
            if(result.rememberMe && result.token) {
                res.cookie(getTrustedDeviceCookieName(result.userCookieId), result.token, generateCookieOptions(ONE_DAY_MS * result.forgetAfter, true));
            } else {
                res.clearCookie(getTrustedDeviceCookieName(result.userCookieId), generateCookieOptions(ONE_DAY_MS * result.forgetAfter, true));
            }
        }

        // response
        res.status(200).json(successResponseData(SUCCESS_RESPONSE_CODE.success, "success"));
    } catch (err) {
        next(err);
    }
}