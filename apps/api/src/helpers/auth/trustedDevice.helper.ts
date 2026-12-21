import "../../bootstraps/env.bootstrap.js";
import jwt from "jsonwebtoken";
import { TokenPayload } from "../../libs/auth/auth.types.js";
import { UnauthorizedError } from "../../errors/unauthorized.error.js";
import logger from "../../libs/log/logger.js";

type TrustedDeviceTokenPayload = {
    identifier: string,
    validator: string,
}

export const getTrustedDeviceCookieName = (userCookieId : string) : string => {
    return `odiano-device-${userCookieId}`;
}

export const generateTrustedDeviceToken = (payload: TrustedDeviceTokenPayload) => {
    const trustedDeviceTokenSecret = process.env.TRUSTED_DEVICE_SECRET;

    if (!trustedDeviceTokenSecret) {
        throw new Error("Trusted Device token secret is missing");
    }

    return jwt.sign(payload, trustedDeviceTokenSecret, {
        expiresIn: "30d",
    })
}

export const verifyTrustedDeviceToken = (token: string): TokenPayload<TrustedDeviceTokenPayload> => {
    const trustedDeviceTokenSecret = process.env.TRUSTED_DEVICE_SECRET;
    
    if (!trustedDeviceTokenSecret) {
        throw new Error("Trusted Device token secret is missing");
    }

    try {
        const decoded = jwt.verify(token, trustedDeviceTokenSecret);

        if (typeof decoded === "string") {
            throw new UnauthorizedError();
        }

        return decoded as TokenPayload<TrustedDeviceTokenPayload>;
    } catch (err) {
        if (err instanceof UnauthorizedError) {
            throw err
        }

        throw new UnauthorizedError("Expired or invalid token");
    }
}
