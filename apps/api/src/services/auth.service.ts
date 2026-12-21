import { AUTH_TOKEN, AuthTokens, CurrentUserDTO, ERROR_RESPONSE_CODE, OTP_CHANNELS, OTP_PURPOSES, ROLES, TRUSTED_DEVICE_TOKEN, UserSecuritySettings } from "@odiano/shared";
import { AppError } from "../errors/appError.error.js";
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from "../libs/auth/auth.token.js";
import { User } from "../models/user.model.js";
import bcrypt from "bcrypt";
import { nanoid } from "nanoid";
import { UnauthorizedError } from "../errors/unauthorized.error.js";
import { delCache } from "@odiano/redis";
import { failedAttemptHandler } from "../helpers/attempts/failedAttemptHandler.helper.js";
import { createAndSendOTP, verifyOTP } from "./otp.service.js";
import { createAuthSession, revokeSession, updateSessionRefreshToken } from "./session.service.js";
import { Session } from "../models/session.model.js";
import { AuthResult, SigninResult } from "../types/auth.type.js";
import { createRequestVerificationToken } from "./verification.service.js";
import VerificationChallenge from "../models/verificationChallenge.model.js";
import { VERIFICATION_CHALLENGE_STATUS } from "../consts/verificationChallenge.const.js";
import { generateRequestVerificationToken } from "../libs/request-verification/verification.token.js";
import mongoose, { trusted, Types } from "mongoose";
import { AUTH_CACHE_KEYS } from "../consts/cache/auth.const.js";
import { trackAttemptHandler } from "../helpers/attempts/trackAttemptHandler.helper.js";
import { createTrustedDevice, updateTrustedDeviceValidator, verifyTrustedDevice } from "./trustedDevice.service.js";
import crypto from "node:crypto";
import { getTrustedDeviceCookieName, verifyTrustedDeviceToken } from "../helpers/auth/trustedDevice.helper.js";
import { TrustedDevice } from "../models/trustedDevice.model.js";
import addTimeToCurrentDate from "../utils/addTimeToCurrentDate.js";
import { ONE_DAY_MS } from "../consts/time.const.js";
import logger from "../libs/log/logger.js";

const oneDayAge = 1 * 24 * 60 * 60 * 1000;

type SigninData = {
    email: string,
    password: string,
    ip: string,
    userAgent: string | null,
    cookies: Record<string, string>
}

type SignupData = {
    dateOfBirth: string,
    email: string,
    password: string,
    ip: string,
    userAgent: string | null,
}

export const signIn = async ({ email, password, ip, userAgent, cookies }: SigninData): Promise<SigninResult> => {
    const MAX_EMAIL_SIGNIN_ATTEMPT = 3;
    const MAX_SIGNIN_ATTEMPT = MAX_EMAIL_SIGNIN_ATTEMPT * 6;

    // track all signin attempts
    await trackAttemptHandler({
        cacheKey: AUTH_CACHE_KEYS.SIGNIN_ATTEMPT(ip),
        errorMessage: "Too many sign-in requests detected.",
        maxAttempt: MAX_SIGNIN_ATTEMPT,
        px: 12 * 60 * 60 * 1000
    })

    // track signin attempts
    const signinAttempt = await trackAttemptHandler({
        cacheKey: AUTH_CACHE_KEYS.EMAIL_SIGNIN_ATTEMPT(email, ip),
        errorMessage: "Too many sign-in attempts for this account.",
        maxAttempt: MAX_EMAIL_SIGNIN_ATTEMPT,
        px: 12 * 60 * 60 * 1000
    })

    // check is user exist
    const currentUser = await User.findOne({ email }).select("+password cookieId settings.security.rememberMe").lean();

    if (!currentUser) {
        return failedAttemptHandler({
            MAX_ATTEMPT: MAX_EMAIL_SIGNIN_ATTEMPT,
            message: "Email or Password is wrong",
            attempt: signinAttempt
        })
    }

    if (!currentUser.password) {
        return failedAttemptHandler({
            MAX_ATTEMPT: MAX_EMAIL_SIGNIN_ATTEMPT,
            message: "Unable to sign in with email and password. Please try another sign-in method.",
            attempt: signinAttempt
        })
    }

    // check password
    const isPasswordValid = await bcrypt.compare(password, currentUser.password);

    if (!isPasswordValid) {
        return failedAttemptHandler({
            MAX_ATTEMPT: MAX_EMAIL_SIGNIN_ATTEMPT,
            message: "Email or Password is wrong",
            attempt: signinAttempt
        })
    }

    // check and verify trusted device token
    let trustedDeviceId: string | null = null;

    if (currentUser.cookieId && currentUser.settings.security.rememberMe) {
        try {
            trustedDeviceId = (await verifyTrustedDevice(cookies, currentUser.cookieId)).id;
        } catch {
            trustedDeviceId = null;
        }
    }

    // handle untrusted device
    if (!trustedDeviceId) {
        const verificationData = await createRequestVerificationToken(currentUser._id.toString());

        await createAndSendOTP(currentUser.email, OTP_CHANNELS.EMAIL, {
            purpose: OTP_PURPOSES.NEW_DEVICE_LOGIN,
            userAgent,
            target: verificationData.challengeId,
            ip
        });

        return {
            verificationChallengeId: verificationData.challengeId,
            requireVerification: true,
            requestVerificationToken: verificationData.requestVerificationToken
        }
    }

    // handle trusted device
    const token = await createAuthSession({
        userId: currentUser._id.toString(),
        trustedDeviceId,
        userAgent
    });

    return {
        requireVerification: false,
        token,
    };
}

export const signUp = async ({ dateOfBirth, email, ip, password, userAgent }: SignupData): Promise<AuthResult> => {
    // track signup count
    trackAttemptHandler({
        cacheKey: AUTH_CACHE_KEYS.SIGNUP_COUNT(ip),
        errorMessage: "You have create too many account.",
        maxAttempt: 6,
        px: oneDayAge * 3
    })

    // check is email already used
    const user = await User.findOne({ email }).lean();

    if (user) {
        throw new AppError(409, ERROR_RESPONSE_CODE.conflict, "Email already used");
    }

    // create user
    const currentUserCookieId = crypto.randomBytes(16).toString("hex");
    const currentUser = await User.create({
        email,
        password,
        dateOfBirth,
        username: `user_${nanoid(6).toString()}`,
        cookieId: currentUserCookieId,
    });

    // create auth session
    const trustedDevice = await createTrustedDevice(currentUser._id, userAgent, 30);
    const token = await createAuthSession({
        userId: currentUser._id.toString(),
        userAgent,
        trustedDeviceId: trustedDevice.id
    })

    // send verification email
    await createAndSendOTP(email, OTP_CHANNELS.EMAIL, { purpose: OTP_PURPOSES.VERIFY_EMAIL, target: email, ip });

    return {
        ...token,
        [TRUSTED_DEVICE_TOKEN]: trustedDevice.token,
        userCookieId: currentUserCookieId,
    };
}

export const createAuthToken = async (sessionId: string, userId: string): Promise<AuthTokens> => {
    const accessToken = generateAccessToken({ sessionId, userId });
    const refreshToken = generateRefreshToken({ sessionId, userId });

    return {
        [AUTH_TOKEN.ACCESS]: accessToken,
        [AUTH_TOKEN.REFRESH]: refreshToken,
    }
}

export const me = async (userId: string): Promise<CurrentUserDTO> => {
    const user = await User.findById(userId)
        .select("_id email username isOnboarded name profileImage dateOfBirth emailVerifiedAt role")
        .lean();

    if (!user) {
        throw new AppError(404, ERROR_RESPONSE_CODE.conflict, "User not found");
    }

    return {
        id: user?._id.toString(),
        email: user?.email,
        username: user?.username,
        isOnboarded: user?.isOnboarded,
        name: user?.name,
        profileImage: user?.profileImage,
        dateOfBirth: user?.dateOfBirth,
        isEmailVerified: !!user?.emailVerifiedAt,
        role: user?.role || ROLES.USER,
    }
}

export const refresh = async ({ userId, token, sessionId, cookies }: {
    userId: string,
    token: string,
    sessionId: string,
    cookies: Record<string, string>,
}): Promise<AuthResult> => {
    const session = await Session.findOne({_id : sessionId, revokedAt : null}).select("userId refreshToken").lean();

    if (!session || !session.refreshToken) {
        throw new UnauthorizedError();
    }

    const isTokenValid = await bcrypt.compare(token, session.refreshToken);

    if (!isTokenValid) {
        throw new UnauthorizedError();
    }

    if (session.userId.toString() !== userId) {
        throw new AppError(401, ERROR_RESPONSE_CODE.unauthorized, "Invalid owner token");
    }

    const newAccessToken = generateAccessToken({ userId, sessionId });
    const newRefreshToken = generateRefreshToken({ sessionId, userId });

    // update data
    await updateSessionRefreshToken(sessionId, newRefreshToken, {
        updateExpireAt : true,
        updateLastLogin : true,
    });

    // update trusted device - optional 
    let newDeviceValidator: string | null = null;
    const user = await User.findById(userId).select("cookieId settings.security.forgetAfter settings.security.rememberMe").lean();

    if (user && user.cookieId && user.settings.security.rememberMe) {
        const token = cookies[getTrustedDeviceCookieName(user.cookieId)];

        if (token) {
            try {
                const decoded = verifyTrustedDeviceToken(token);
    
                newDeviceValidator = await updateTrustedDeviceValidator(decoded.identifier, userId, user.settings.security.forgetAfter);
            } catch {
                logger.warn(`user ${userId} trusted Device token is invalid`)
            }
        }
    }

    // update trusted device validator
    return {
        [AUTH_TOKEN.ACCESS]: newAccessToken,
        [AUTH_TOKEN.REFRESH]: newRefreshToken,
        ...((newDeviceValidator && user?.cookieId) ? {
            [TRUSTED_DEVICE_TOKEN]: newDeviceValidator,
            userCookieId: user?.cookieId,
            forgetAfter : user.settings.security.forgetAfter
        } : {})
    }
}

export const logout = async (refreshToken: string, cookies: Record<string, string>) : Promise<{
    trustedDeviceRemoved: boolean;
    cookieName?: string;
    forgetAfter?: number;
} | null> => {
    const decoded = verifyRefreshToken(refreshToken);

    const user = await User.findById(decoded.userId)
        .select("cookieId settings.security.rememberMe settings.security.forgetAfter")
        .lean();

    if (!user) return null;

    // Revoke session
    await Session.updateOne(
        { _id: decoded.sessionId },
        { $set: { revokedAt: new Date() } }
    );

    const cookieName = user.cookieId;
    if (!cookieName) return { trustedDeviceRemoved: false };

    const token = cookies[cookieName];
    if (!token) return { trustedDeviceRemoved: false };

    const trustedDevice = verifyTrustedDeviceToken(token);

    const filter = {
        _id: trustedDevice.identifier,
        userId: decoded.userId
    };

    // Remove trusted device
    if (!user.settings.security.rememberMe) {
        await TrustedDevice.deleteOne(filter);

        return {
            trustedDeviceRemoved: true,
            cookieName,
            forgetAfter : user.settings.security.forgetAfter
        };
    }

    // Extend trusted device expiration
    await TrustedDevice.updateOne(filter, {
        $set: {
            expireAt: addTimeToCurrentDate(
                ONE_DAY_MS * user.settings.security.forgetAfter
            )
        }
    });

    return { trustedDeviceRemoved: false };
};

export const sendEmailVerification = async (currentUserId: string, ip: string) => {
    const user = await User.findById(currentUserId).select("email emailVerifiedAt").lean();

    if (!user) {
        throw new AppError(404, ERROR_RESPONSE_CODE.notFound, "User not found");
    }

    if (user.emailVerifiedAt) {
        throw new AppError(400, ERROR_RESPONSE_CODE.badRequest, "Email already verified");
    }

    // send otp to email
    await createAndSendOTP(user.email, OTP_CHANNELS.EMAIL, { purpose: OTP_PURPOSES.VERIFY_EMAIL, target: user.email, ip });
}

export const verifyEmail = async (currentUserId: string, code: null | undefined | string) => {
    if (!code) {
        throw new AppError(400, ERROR_RESPONSE_CODE.badRequest, "Code is required");
    }

    if (code.length !== 6) {
        throw new AppError(400, ERROR_RESPONSE_CODE.badRequest, "Code is invalid");
    }

    // get user email
    const user = await User.findById(currentUserId).select("email emailVerifiedAt").lean();

    if (!user) {
        throw new AppError(404, ERROR_RESPONSE_CODE.notFound, "User not found");
    }

    if (user.emailVerifiedAt) {
        throw new AppError(400, ERROR_RESPONSE_CODE.badRequest, "Email already verified");
    }

    // verify otp
    await verifyOTP(user.email, code, OTP_PURPOSES.VERIFY_EMAIL);

    await User.updateOne({ _id: currentUserId }, { emailVerifiedAt: new Date() });
}

export const resendSessionVerification = async (verificationChallengeId: string, userAgent: string | null | undefined, ip: string) => {
    const verificationChallenge = await VerificationChallenge.findById(verificationChallengeId).populate<{ user: { email: string } }>("user", "email");

    if (
        !verificationChallenge ||
        verificationChallenge.status !== VERIFICATION_CHALLENGE_STATUS.PENDING ||
        verificationChallenge.expireAt < new Date()
    ) {
        throw new AppError(
            403,
            ERROR_RESPONSE_CODE.invalidRequestVerificationToken,
            "Invalid or expired verification challenge"
        );
    }

    await createAndSendOTP(verificationChallenge.user.email, OTP_CHANNELS.EMAIL, {
        purpose: OTP_PURPOSES.NEW_DEVICE_LOGIN,
        userAgent,
        target: verificationChallenge._id.toString(),
        ip,
    })
}

export const verifySession = async (verificationChallengeId: string, code: string, ip: string, userAgent: string | null): Promise<AuthResult> => {
    let result: AuthResult | null = null;
    const session = await mongoose.startSession()

    try {
        await session.withTransaction(async () => {
            // get and validate verification challenge
            const verificationChallenge = await VerificationChallenge.findById(verificationChallengeId).populate<{
                user: {
                    _id: Types.ObjectId,
                    email: string,
                    cookieId?: string | null,
                    settings: {
                        security: UserSecuritySettings
                    }
                }
            }>("user", "email cookieId settings.security.rememberMe settings.security.forgetAfter").session(session).lean();

            if (
                !verificationChallenge ||
                verificationChallenge.status !== VERIFICATION_CHALLENGE_STATUS.PENDING ||
                verificationChallenge.expireAt < new Date()
            ) {
                throw new AppError(
                    403,
                    ERROR_RESPONSE_CODE.invalidRequestVerificationToken,
                    "Invalid or expired verification challenge"
                );
            }

            // validate otp
            await verifyOTP(verificationChallengeId, code, OTP_PURPOSES.NEW_DEVICE_LOGIN, session);

            // create session
            const currentUser = verificationChallenge.user;
            let trustedDevice;

            if (currentUser.settings.security.rememberMe) {
                trustedDevice = await createTrustedDevice(currentUser._id, userAgent, currentUser.settings.security.forgetAfter);
            }

            const token = await createAuthSession({
                userId: currentUser._id.toString(),
                ...(trustedDevice?.id ? { trustedDeviceId: trustedDevice.id } : {}),
                userAgent: userAgent,
            })

            result = {
                ...token,
                ...(trustedDevice ? {
                    [TRUSTED_DEVICE_TOKEN]: trustedDevice.token,
                    forgetAfter : currentUser.settings.security.forgetAfter,
                    ...(currentUser.cookieId ? { userCookieId: currentUser.cookieId } : {})
                } : {})
            }

            // clear signin attempt
            const emailSigninAttemptsCacheKey = AUTH_CACHE_KEYS.EMAIL_SIGNIN_ATTEMPT(currentUser.email, ip);

            await delCache(emailSigninAttemptsCacheKey);
        })
    } finally {
        await session.endSession();
    }

    if (!result) {
        throw new AppError(500, ERROR_RESPONSE_CODE.internalServerError, "Something went wrong")
    }

    return result;
}

export const getRequestVerificationToken = async (challengeId: string | null | undefined): Promise<string | null> => {
    if (!challengeId) return null;

    const challenge = await VerificationChallenge.findById(challengeId).select("expireAt user status");

    if (!challenge || challenge.expireAt < new Date() || challenge.status != VERIFICATION_CHALLENGE_STATUS.PENDING) return null;

    return generateRequestVerificationToken({
        expireAt: challenge.expireAt,
        verificationChallengeId: challengeId
    });
}