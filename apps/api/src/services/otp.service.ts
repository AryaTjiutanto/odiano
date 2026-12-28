import { DEFAULT_OTP_EXPIRES_TIME, ERROR_RESPONSE_CODE, OTP_PURPOSES, OtpChannels, OtpPurposes } from "@odiano/shared";
import OTP from "../models/otp.model.js";
import { customAlphabet } from "nanoid";
import { render } from "@react-email/components";
import React from "react";
import { getCache, setCache } from "@odiano/redis";
import { AppError } from "../errors/appError.error.js";
import { JOB_NAMES, QUEUE_NAMES, registerEmailJob, SendOTPData } from "@odiano/queue";

import bcrypt from "bcrypt";
import VerifyEmail from "../emails/verifyEmail.js";
import NewDeviceLoginEmail from "../emails/NewDeviceLogin.js";
import { getSessionDevice } from "../utils/userAgent.util.js";
import { ClientSession } from "mongoose";
import { AUTH_CACHE_KEYS } from "../consts/cache/auth.const.js";
import { trackAttemptHandler } from "../helpers/attempts/trackAttemptHandler.helper.js";
import { VERIFICATION_CACHE_KEY } from "../consts/cache/verificationChallenge.const.js";
import logger from "../libs/log/logger.js";

type VerifyEmailData = {
    purpose: typeof OTP_PURPOSES.VERIFY_EMAIL,
}

type NewDeviceLoginData = {
    purpose: typeof OTP_PURPOSES.NEW_DEVICE_LOGIN,
    userAgent: string | undefined | null,
}

type Data = (VerifyEmailData | NewDeviceLoginData) & {
    target: string,
    ip: string,
};

export const createAndSendOTP = async (email: string, channel: OtpChannels, data: Data) => {
    // track otp attempt
    trackAttemptHandler({
        cacheKey : AUTH_CACHE_KEYS.SEND_OTP(data.target, data.ip),
        errorMessage : "You've reached the maximum number of OTP resend requests.",
        maxAttempt : 3,
    })

    // create and send otp
    const code = String(customAlphabet("0123456789", 6)());

    const otp = await OTP.create([{
        expiresAt: new Date(Date.now() + DEFAULT_OTP_EXPIRES_TIME),
        code,
        attempt: 0,
        channel,
        purpose: data.purpose,
        target: data.target,
    }]);

    let content;

    switch (data.purpose) {
        case OTP_PURPOSES.VERIFY_EMAIL:
            content = await render(React.createElement(VerifyEmail, {
                code,
                expiresIn: DEFAULT_OTP_EXPIRES_TIME / 1000,
            }));

            break;
        case OTP_PURPOSES.NEW_DEVICE_LOGIN:
            const device = data.userAgent ? getSessionDevice(data.userAgent) : null;

            content = await render(React.createElement(NewDeviceLoginEmail, {
                code,
                os: device?.os,
                browser: device?.browser,
                expiresIn: 10 * 60,
            }));

            break;
    }

    registerEmailJob(JOB_NAMES[QUEUE_NAMES.EMAIL].SEND_OTP, {
        id: `email-otp-${otp[0]._id.toString()}`,
        email: email,
        content,
    } satisfies SendOTPData)
}

export const verifyOTP = async (target: string, code: string, purpose: OtpPurposes, session?: ClientSession) => {
    // track verification attempt
    trackAttemptHandler({
        cacheKey : VERIFICATION_CACHE_KEY.VERIFICATION_ATTEMPT(target),
    })

    // verify
    const otp = await OTP.findOne({ target, purpose }).sort({ createdAt: -1 }).select("_id +code expiresAt attempt").session(session ?? null);

    if (!otp) {
        throw new AppError(400, ERROR_RESPONSE_CODE.badRequest, "Invalid code");
    }

    if (otp.expiresAt < new Date()) {
        throw new AppError(400, ERROR_RESPONSE_CODE.badRequest, "Code expired");
    }

    if (otp.attempt >= 3) {
        throw new AppError(400, ERROR_RESPONSE_CODE.badRequest, "Too many attempts");
    }

    const isValid = await bcrypt.compare(code, otp.code);

    if (!isValid) {
        otp.attempt += 1;
        await otp.save();
        throw new AppError(400, ERROR_RESPONSE_CODE.badRequest, "Invalid code");
    }

    await otp.deleteOne().session(session ?? null);
}