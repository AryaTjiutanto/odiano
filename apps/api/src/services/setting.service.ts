import { ERROR_RESPONSE_CODE, UserSecuritySettings } from "@odiano/shared";
import { AppError } from "../errors/appError.error.js";
import { User } from "../models/user.model.js";
import { SetSecuritySchema } from "../validations/settings/security.validation.js";

export const getSecuritySettings = async (userId: string): Promise<UserSecuritySettings> => {
    const data = await User.findOne({ _id: userId }).select("settings.security").lean();

    if (!data || !data.settings?.security) {
        throw new AppError(404, ERROR_RESPONSE_CODE.notFound, "not found");
    }

    return data.settings.security;
}

export const updateSecuritySetting = async (userId: string, settings: SetSecuritySchema) => {
    const updateFields = Object.fromEntries(
        Object.entries(settings).map(([key, value]) => [
            `settings.security.${key}`,
            value,
        ])
    )

    const result = await User.findOneAndUpdate({
        _id: userId
    }, {
        $set : updateFields
    });

    if (!result) {
        throw new AppError(
            404,
            ERROR_RESPONSE_CODE.notFound,
            "User not found"
        );
    }
}