import { ERROR_RESPONSE_CODE, UserSecuritySettings } from "@odiano/shared";
import { AppError } from "../errors/appError.error.js";
import { User } from "../models/user.model.js";
import { SetSecuritySchema } from "../validations/settings/security.validation.js";
import { createTrustedDevice } from "./trustedDevice.service.js";
import { Session } from "../models/session.model.js";

type UpdateTrustedDeviceToken = {
    updateTrustedDeviceToken: true,
    userCookieId: string,
    token: string,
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

export const updateSecuritySetting = async ({ userId, settings, sessionId, userAgent }: {
    userId: string,
    settings: SetSecuritySchema,
    sessionId: string,
    userAgent: string | null,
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

    const updateResult = await User.findOneAndUpdate({
        _id: userId
    }, {
        $set: updateFields
    });

    if (!updateResult) {
        throw new AppError(
            404,
            ERROR_RESPONSE_CODE.notFound,
            "User not found"
        );
    }

    // handle remember me settings
    if ("remember me" in settings && settings.rememberMe) {
        const data = await handleRememberMeSetting(userId, sessionId, userAgent)

        result = {
            updateTrustedDeviceToken: true,
            userCookieId: data.userCookieId,
            token: data.token,
            forgetAfter : data.forgetAfter
        } satisfies UpdateSecuritySettingResult
    }

    return result;
}

const handleRememberMeSetting = async (userId: string, sessionId: string, userAgent: string | null): Promise<{
    token: string,
    userCookieId: string,
    forgetAfter : number
}> => {
    const user = await User.findById(userId).select("cookieId settings.security.forgetAfter").lean();

    if (!user) {
        throw new AppError(
            404,
            ERROR_RESPONSE_CODE.notFound,
            "User not found"
        );
    }

    // handle trusted
    const data = await createTrustedDevice(userId, userAgent, user?.settings.security.forgetAfter ?? 30);

    await Session.findOneAndUpdate({ _id: sessionId }, {
        $set: {
            trustedDevice: data.id
        }
    })

    return {
        token: data.token,
        userCookieId: user.cookieId,
        forgetAfter : user.settings.security.forgetAfter
    };
}