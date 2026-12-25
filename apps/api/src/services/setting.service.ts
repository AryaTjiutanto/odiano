import { ERROR_RESPONSE_CODE, UserSecuritySettings } from "@odiano/shared";
import { AppError } from "../errors/appError.error.js";
import { User } from "../models/user.model.js";
import { SetSecuritySchema } from "../validations/settings/security.validation.js";
import { createTrustedDevice } from "./trustedDevice.service.js";
import { Session } from "../models/session.model.js";
import { generateTrustedDeviceToken, getTrustedDeviceCookieName, verifyTrustedDeviceToken } from "../helpers/auth/trustedDevice.helper.js";
import { TrustedDevice } from "../models/trustedDevice.model.js";
import addTimeToCurrentDate from "../utils/addTimeToCurrentDate.js";
import { ONE_DAY_MS } from "../consts/time.const.js";
import logger from "../libs/log/logger.js";

type UpdateTrustedDeviceToken = {
    updateTrustedDeviceToken: true,
    rememberMe: boolean,
    userCookieId: string,
    token?: string,
    forgetAfter: number,
}

type UpdateSecuritySettingResult = UpdateTrustedDeviceToken | {
    updateTrustedDeviceToken: false,
}

export const getSecuritySettings = async (userId: string): Promise<UserSecuritySettings> => {
    const data = await User.findOne({ _id: userId }).select("settings.security").lean();

    if (!data || !data.settings?.security) {
        throw new AppError(404, ERROR_RESPONSE_CODE.notFound, "not found");
    }

    return data.settings.security;
}

export const updateSecuritySetting = async ({ userId, settings, sessionId, userAgent, cookies }: {
    userId: string,
    settings: SetSecuritySchema,
    sessionId: string,
    userAgent: string | null,
    cookies: Record<string, string>,
}): Promise<UpdateSecuritySettingResult> => {
    let result: UpdateSecuritySettingResult = {
        updateTrustedDeviceToken: false
    };

    // update settings
    const updateFields = Object.fromEntries(
        Object.entries(settings).map(([key, value]) => [
            `settings.security.${key}`,
            value,
        ])
    )

    const user = await User.findOneAndUpdate({
        _id: userId
    }, {
        $set: updateFields
    }).select("cookieId settings.security.forgetAfter");

    if (!user) {
        throw new AppError(
            404,
            ERROR_RESPONSE_CODE.notFound,
            "User not found"
        );
    }

    // handler
    let updateTrustedDeviceResult = {
        updateTrustedDeviceToken: true,
        rememberMe: true,
        userCookieId: user.cookieId,
        forgetAfter: user.settings.security.forgetAfter,
    }

    // handle remember me settings
    if ("rememberMe" in settings) {
        if (settings.rememberMe) {
            const data = await createRememberSession(sessionId, userAgent, {
                id: userId,
                cookieId: user.cookieId,
                forgetAfter: user.settings.security.forgetAfter
            })

            result = {
                ...updateTrustedDeviceResult,
                token: data.token,
            } satisfies UpdateSecuritySettingResult
        } else {
            try {
                await handleRevokeRememberMeSetting(cookies, {
                    id: userId,
                    cookieId: user.cookieId,
                    forgetAfter: user.settings.security.forgetAfter
                });

                result = {
                    forgetAfter: user.settings.security.forgetAfter,
                    userCookieId: user.cookieId,
                    updateTrustedDeviceToken: true,
                    rememberMe: false,
                }
            } catch (err) {
                logger.error(err);
            }
        }
    }

    // handle forgot after settings
    if ("forgetAfter" in settings) {
        try {
            const data = await handleForgetAfterSetting(cookies, {
                id: userId,
                cookieId: user.cookieId,
                forgetAfter: user.settings.security.forgetAfter,
            });

            result = {
                token: data.token,
                ...updateTrustedDeviceResult
            } satisfies UpdateSecuritySettingResult
        } catch {
            const data = await createRememberSession(sessionId, userAgent, {
                id: userId,
                cookieId: user.cookieId,
                forgetAfter: user.settings.security.forgetAfter
            })

            result = {
                token: data.token,
                ...updateTrustedDeviceResult
            } satisfies UpdateSecuritySettingResult
        }
    }

    return result;
}

const createRememberSession = async (sessionId: string, userAgent: string | null, userData: {
    id: string,
    cookieId: string,
    forgetAfter: number,
}): Promise<{
    token: string,
}> => {
    // handle trusted
    const data = await createTrustedDevice(userData.id, userAgent, userData.forgetAfter ?? 30);

    await Session.findOneAndUpdate({ _id: sessionId }, {
        $set: {
            trustedDevice: data.id
        }
    })

    return {
        token: data.token,
    };
}

const handleRevokeRememberMeSetting = async (cookies: Record<string, string>, userData: {
    id: string
    cookieId: string,
    forgetAfter: number,
}) => {
    // get device token
    const trustedDeviceToken = cookies[getTrustedDeviceCookieName(userData.cookieId)];

    if (!trustedDeviceToken) throw new Error("trusted device token not found");

    const decoded = verifyTrustedDeviceToken(cookies[trustedDeviceToken]);

    // revoke trusted device
    await TrustedDevice.updateOne({
        userId: userData.id,
        identifier: decoded.identifier,
    }, {
        $set: {
            expireAt: addTimeToCurrentDate(ONE_DAY_MS * 14),
            revokedAt: new Date(),
        }
    });
}

const handleForgetAfterSetting = async (cookies: Record<string, string>, userData: {
    id: string
    cookieId: string,
    forgetAfter: number,
}): Promise<{
    token: string
}> => {
    // decode token
    const token = cookies[userData.cookieId];
    if (!token) throw new Error("Trusted device token is missing");

    const decoded = verifyTrustedDeviceToken(token);

    // create new token
    const newToken = generateTrustedDeviceToken({
        identifier: decoded.identifier,
        validator: decoded.validator,
    }, userData.forgetAfter)

    // update trusted device
    await TrustedDevice.updateOne({
        userId: userData.id,
        identifier: decoded.identifier
    }, {
        $set: {
            expireAt: addTimeToCurrentDate(userData.forgetAfter * ONE_DAY_MS)
        }
    })

    return {
        token: newToken
    }
}