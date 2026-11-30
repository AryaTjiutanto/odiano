import { AUTH_CACHE_KEYS, AUTH_TOKEN, AuthToken, CurrentUserDTO, ERROR_RESPONSE_CODE, OTP_CHANNELS, OTP_PURPOSES, ROLES } from "@odiano/shared";
import { AppError } from "../errors/appError.error.js";
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from "../libs/auth/auth.token.js";
import { User } from "../models/user.model.js";
import bcrypt from "bcrypt";
import { RefreshToken } from "../models/refreshToken.model.js";
import { nanoid } from "nanoid";
import { UnauthorizedError } from "../errors/unauthorized.error.js";
import { delCache, getCache, setCache } from "@odiano/redis";
import { failedAttemptHandler } from "../helpers/attempts/failedAttemptHandler.helper.js";
import { tooManyAttemptHandler } from "../helpers/attempts/tooManyAttemptHandler.helper.js";
import { createAndSendOTP, verifyOTP } from "./otp.service.js";
import { createSession, updateExistsSession } from "./session.service.js";
import { Session } from "../models/session.model.js";
import { SigninResult } from "../types/auth.type.js";
import { createRequestVerificationToken } from "./verification.service.js";
import VerificationChallenge from "../models/verificationChallenge.model.js";
import { VERIFICATION_CHALLENGE_STATUS } from "../consts/verificationChallenge.const.js";
import { generateRequestVerificationToken } from "../libs/request-verification/verification.token.js";
import mongoose from "mongoose";

const oneDayAge = 1 * 24 * 60 * 60 * 1000;

type SigninData = {
    email: string,
    password: string,
    ip: string,
    userAgent: string | null,
    deviceId: string
}

type SignupData = {
    dateOfBirth: string,
    email: string,
    password: string,
    ip: string,
    deviceId: string,
    userAgent: string | null,
}

export const signIn = async ({ email, password, ip, userAgent, deviceId }: SigninData): Promise<SigninResult> => {
    const MAX_EMAIL_SIGNIN_ATTEMPT = 3;
    const MAX_SIGNIN_ATTEMPT = MAX_EMAIL_SIGNIN_ATTEMPT * 6;

    // get, check and increase signin attempt
    const signinAttemptsCacheKey = AUTH_CACHE_KEYS.SIGNIN_ATTEMPT(ip);
    let signinAttempts = Number(await getCache(signinAttemptsCacheKey)) | 0;

    if (signinAttempts >= MAX_SIGNIN_ATTEMPT) {
        return tooManyAttemptHandler({ cacheKey: signinAttemptsCacheKey, message: "Too many sign-in requests detected." });
    }

    signinAttempts++;
    await setCache(signinAttemptsCacheKey, signinAttempts, { PX: 6 * 60 * 60 * 1000 });


    // get and check email signin attempt 
    const emailSigninAttemptsCacheKey = AUTH_CACHE_KEYS.EMAIL_SIGNIN_ATTEMPT(email, ip);
    let attempt = Number(await getCache(emailSigninAttemptsCacheKey) || 0);

    if (attempt >= MAX_EMAIL_SIGNIN_ATTEMPT) {
        return tooManyAttemptHandler({ cacheKey: emailSigninAttemptsCacheKey, message: "Too many sign-in attempts for this account." });
    }

    // check is user exist
    const currentUser = await User.findOne({ email }).select("+password").lean();

    if (!currentUser) {
        return failedAttemptHandler({
            cacheKey: emailSigninAttemptsCacheKey,
            MAX_ATTEMPT: MAX_EMAIL_SIGNIN_ATTEMPT,
            message: "Email or Password is wrong",
            attempt
        })
    }

    if (!currentUser.password) {
        return failedAttemptHandler({
            cacheKey: emailSigninAttemptsCacheKey,
            MAX_ATTEMPT: MAX_EMAIL_SIGNIN_ATTEMPT,
            message: "Unable to sign in with email and password. Please try another sign-in method.",
            attempt,
        })
    }

    // check password
    const isPasswordValid = await bcrypt.compare(password, currentUser.password);

    if (!isPasswordValid) {
        return failedAttemptHandler({
            cacheKey: emailSigninAttemptsCacheKey,
            MAX_ATTEMPT: MAX_EMAIL_SIGNIN_ATTEMPT,
            message: "Email or Password is wrong",
            attempt
        })
    }

    // delete attempt cache
    await delCache(emailSigninAttemptsCacheKey);

    // update session or request verification
    const sessionId = await updateExistsSession(deviceId, userAgent, currentUser._id);

    // session unverified
    if (!sessionId) {
        const verificationData = await createRequestVerificationToken(currentUser._id.toString());

        await createAndSendOTP(currentUser.email, OTP_CHANNELS.EMAIL, {
            purpose: OTP_PURPOSES.NEW_DEVICE_LOGIN,
            userAgent,
            target: verificationData.challengeId
        });

        return {
            verificationChallengeId: verificationData.challengeId,
            requireVerification: true,
            requestVerificationToken: verificationData.requestVerificationToken
        }
    }

    // session verified
    const token = await createAuthToken(sessionId.toString(), currentUser._id.toString());

    return {
        requireVerification: false,
        token,
    };
}

export const signUp = async ({ dateOfBirth, deviceId, email, ip, password, userAgent }: SignupData): Promise<AuthToken> => {
    const MAX_SIGNUP_COUNT = 2;

    // get and check signup count
    const cacheKey = AUTH_CACHE_KEYS.SIGNUP_COUNT(ip);
    let count = Number(await getCache(cacheKey)) | 0;

    if (count >= MAX_SIGNUP_COUNT) {
        return tooManyAttemptHandler({ cacheKey, message: "You have create too many account." });
    }

    // check is email already used
    const user = await User.findOne({ email }).lean();

    if (user) {
        throw new AppError(409, ERROR_RESPONSE_CODE.conflict, "Email already used");
    }

    // create user
    const currentUser = await User.create({
        email,
        password,
        dateOfBirth,
        username: `user_${nanoid(6).toString()}`,
    });

    // create session
    const sessionId = await createSession(deviceId, userAgent, currentUser._id);
    const token = await createAuthToken(sessionId, currentUser._id.toString());

    // send verification email
    await createAndSendOTP(email, OTP_CHANNELS.EMAIL, { purpose: OTP_PURPOSES.VERIFY_EMAIL, target: email });

    // increate signup count
    count++;
    await setCache(cacheKey, count, { PX: oneDayAge * 3 });

    return token;
}

export const createAuthToken = async (sessionId: string, userId: string): Promise<AuthToken> => {
    const accessToken = generateAccessToken({ sessionId, userId });
    const refreshToken = await createRefreshToken(sessionId, userId);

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

export const refresh = async (userId: string, tokenId: string, token: string, sessionId: string): Promise<AuthToken> => {
    const refreshToken = await RefreshToken.findOne({ tokenId });

    if (!refreshToken) {
        throw new UnauthorizedError();
    }

    const isTokenValid = await bcrypt.compare(token, refreshToken.tokenHash);

    if (!isTokenValid) {
        throw new UnauthorizedError();
    }

    if (Date.now() > refreshToken.expiresAt.getTime()) {
        throw new AppError(401, ERROR_RESPONSE_CODE.unauthorized, "Token expired");
    }

    if (refreshToken.userId.toString() !== userId) {
        throw new AppError(401, ERROR_RESPONSE_CODE.unauthorized, "Invalid owner token");
    }

    const newAccessToken = generateAccessToken({ userId, sessionId });
    const newRefreshToken = await createRefreshToken(sessionId, userId);

    await refreshToken.deleteOne();

    // update session last login
    await Session.findOneAndUpdate({
        _id: sessionId
    }, {
        $set: {
            lastLogin: new Date()
        }
    })

    return {
        [AUTH_TOKEN.ACCESS]: newAccessToken,
        [AUTH_TOKEN.REFRESH]: newRefreshToken,
    }
}

export const createRefreshToken = async (sessionId: string, userId: string) => {
    const tokenId = nanoid(12);
    const refreshToken = generateRefreshToken({ sessionId, userId, tokenId });

    await RefreshToken.create({
        tokenHash: refreshToken,
        tokenId,
        userId: userId,
        sessionId,
        expiresAt: new Date(Date.now() + oneDayAge * 30)
    })

    return refreshToken;
}

export const logout = async (refreshToken: string) => {
    const decoded = verifyRefreshToken(refreshToken);
    const result = await RefreshToken.deleteOne({ tokenId: decoded.tokenId });

    return result;
};

export const sendEmailVerification = async (currentUserId: string) => {
    const user = await User.findById(currentUserId).select("email emailVerifiedAt").lean();

    if (!user) {
        throw new AppError(404, ERROR_RESPONSE_CODE.notFound, "User not found");
    }

    if (user.emailVerifiedAt) {
        throw new AppError(400, ERROR_RESPONSE_CODE.badRequest, "Email already verified");
    }

    // send otp to email
    await createAndSendOTP(user.email, OTP_CHANNELS.EMAIL, { purpose: OTP_PURPOSES.VERIFY_EMAIL, target: user.email });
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

export const resendSessionVerification = async (verificationChallengeId: string, userAgent: string | null | undefined) => {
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
    })
}

export const verifySession = async (verificationChallengeId: string, code: string, deviceId: string, userAgent: string | null): Promise<AuthToken> => {
    let token;
    const session = await mongoose.startSession()

    try {
        await session.withTransaction(async () => {
            // get and validate verification challenge
            const verificationChallenge = await VerificationChallenge.findById(verificationChallengeId).session(session);
    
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
    
            // validated
            const sessionId = await createSession(deviceId, userAgent, verificationChallenge.user);
            token = await createAuthToken(sessionId, verificationChallenge.user.toString());
        })    
    } finally {
        await session.endSession();
    }

    if(!token) {
        throw new AppError(500, ERROR_RESPONSE_CODE.internalServerError, "Something went wrong")
    }

    return token;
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