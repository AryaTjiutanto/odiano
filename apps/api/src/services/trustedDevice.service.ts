import { trusted, Types } from "mongoose";
import { generateTrustedDeviceToken, getTrustedDeviceCookieName, verifyTrustedDeviceToken } from "../helpers/auth/trustedDevice.helper.js";
import { TrustedDevice } from "../models/trustedDevice.model.js";
import addTimeToCurrentDate from "../utils/addTimeToCurrentDate.js";
import crypto from "node:crypto";
import { ERROR_RESPONSE_CODE, UserSecuritySettings } from "@odiano/shared";
import { AppError } from "../errors/appError.error.js";
import { ONE_DAY_MS } from "../consts/time.const.js";
import logger from "../libs/log/logger.js";

export const verifyTrustedDevice = async (cookies: Record<string, string>, userCookieId: string): Promise<{
    id: string,
}> => {
    // check trusted device token
    const token = cookies[getTrustedDeviceCookieName(userCookieId)];

    if (!token) {
        throw new Error("Token not found");
    }

    const decoded = verifyTrustedDeviceToken(token);

    // get trusted device
    const trustedDevice = await TrustedDevice.findOne({
        identifier: decoded.identifier,
        revokedAt: null
    }).select('validator identifier');

    if (!trustedDevice) {
        throw new AppError(
            401,
            ERROR_RESPONSE_CODE.unauthorized,
            "Invalid trusted device"
        );
    }

    // verify device
    const hashedValidator = crypto
        .createHash("sha256")
        .update(decoded.validator)
        .digest("hex");

    const storedValidator = Buffer.from(
        trustedDevice.validator,
        "hex"
    );

    const receivedValidator = Buffer.from(
        hashedValidator,
        "hex"
    );

    const isValid =
        storedValidator.length === receivedValidator.length &&
        crypto.timingSafeEqual(storedValidator, receivedValidator);

    if (!isValid) {
        throw new AppError(
            401,
            ERROR_RESPONSE_CODE.unauthorized,
            "Invalid trusted device"
        );
    }

    // update trusted device
    await trustedDevice.updateOne({
        $set: {
            lastLogin: new Date()
        }
    });

    return {
        id: trustedDevice._id.toString()
    };
}

export const createTrustedDevice = async (userId: string | Types.ObjectId, userAgent: string | null, forgetAfter : number): Promise<{
    token: string,
    id: string,
}> => {
    const identifier = crypto.randomBytes(16).toString("hex");
    const validator = crypto.randomBytes(32).toString("hex");

    const trustedDevice = await TrustedDevice.create({
        identifier,
        validator,
        expireAt: addTimeToCurrentDate(ONE_DAY_MS * Math.ceil(forgetAfter)),
        userAgent,
        lastLogin: new Date(),
        userId,
    })

    const token = generateTrustedDeviceToken({
        identifier,
        validator
    });

    return {
        token,
        id: trustedDevice._id.toString()
    }
}

export const updateTrustedDeviceValidator = async (identifier: string, userId: string, forgetAfter: number): Promise<string> => {
    const validator = crypto.randomBytes(32).toString("hex");

    const trustedDevice = await TrustedDevice.findOne({ identifier, userId }).select("_id");

    if (!trustedDevice) {
        throw new Error("Trusted device not found");
    }

    trustedDevice.validator = validator;
    trustedDevice.lastLogin = new Date();
    trustedDevice.expireAt = addTimeToCurrentDate(ONE_DAY_MS * Math.ceil(forgetAfter));

    trustedDevice.save();

    return validator;
}