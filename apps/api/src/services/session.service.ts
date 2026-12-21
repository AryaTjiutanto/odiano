import { AUTH_TOKEN, AuthTokens, ERROR_RESPONSE_CODE, SessionDTO, SessionsDTO } from "@odiano/shared";
import { Session } from "../models/session.model.js";
import mongoose, { ClientSession, Types } from "mongoose";
import { AppError } from "../errors/appError.error.js";
import { Response } from "express";
import addTimeToCurrentDate from "../utils/addTimeToCurrentDate.js";
import { createAuthToken } from "./auth.service.js";
import { TrustedDevice } from "../models/trustedDevice.model.js";
import { ONE_DAY_MS } from "../consts/time.const.js";
import { isCacheExist, setCache } from "@odiano/redis";
import { getRevokedSessionCacheName } from "../helpers/session.helper.js";
import { authCookieOptions } from "../libs/auth/auth.cookie.js";
import { getTrustedDeviceCookieName } from "../helpers/auth/trustedDevice.helper.js";
import { User } from "../models/user.model.js";
import { generateCookieOptions } from "../utils/cookieOptions.js";

export const updateSessionRefreshToken = async (sessionId: string, refreshToken: string, setting: { updateLastLogin: boolean, updateExpireAt: boolean }) => {
     const session = await Session.findById(sessionId);

    if (!session) {
        throw new Error("Session not found");
    }

    session.refreshToken = refreshToken;

    if (setting.updateLastLogin) {
        session.lastLogin = new Date();
    }

    if (setting.updateExpireAt) {
        session.expireAt = addTimeToCurrentDate(30 * 24 * 60 * 60 * 1000);
    }

    await session.save();
}

export const createSession = async ({ userId, trustedDeviceId, dbSession, userAgent, forgetAfter }: {
    userId: Types.ObjectId | string,
    userAgent?: string | null,
    trustedDeviceId?: string,
    dbSession?: ClientSession
    forgetAfter? : number
}): Promise<string> => {
    const [session] = await Session.create([{
        userId,
        userAgent,
        ...(trustedDeviceId ? { trustedDevice: trustedDeviceId } : {}),
        expireAt: addTimeToCurrentDate(ONE_DAY_MS * (forgetAfter ?? 30)),
        lastLogin: new Date(),
    }], {
        session: dbSession
    });

    return session._id.toString();
}

export const createAuthSession = async ({ userId, trustedDeviceId, userAgent, forgetAfter }: {
    userId: string,
    userAgent?: string | null,
    trustedDeviceId?: string,
    forgetAfter? : number,
}): Promise<AuthTokens> => {
    const sessionId = await createSession({
        userId,
        userAgent,
        forgetAfter : (forgetAfter ?? 30),
        ...(trustedDeviceId ? { trustedDeviceId } : {})
    });

    const token = await createAuthToken(sessionId, userId);

    await updateSessionRefreshToken(sessionId, token[AUTH_TOKEN.REFRESH], {
        updateExpireAt: false,
        updateLastLogin: false
    });

    return token;
}

export const getActiveSession = async (userId: string, sessionId: string): Promise<SessionsDTO> => {
    const sessions = await Session.find({ userId, revokedAt: null }).select("_id lastLogin userAgent").sort({lastLogin : -1});

    const formattedSessions = sessions.map(session => ({
        id: session._id.toString(),
        lastLogin: session.lastLogin,
        userAgent: session.userAgent,
    } satisfies SessionDTO));

    return {
        currentSession: formattedSessions.find(session => session.id == sessionId),
        otherSessions: formattedSessions.filter(session => session.id !== sessionId),
    }
}

export const revokeSession = async (sessionId: string | null | undefined) => {
    if (!sessionId) {
        throw new AppError(400, ERROR_RESPONSE_CODE.badRequest, "bad request");
    }

    const session = await mongoose.startSession();

    try {
        await session.withTransaction(async () => {
            // revoke session
            const sessionData = await Session.findOneAndUpdate({
                _id: sessionId,
            }, {
                $set: {
                    revokedAt: new Date(),
                    expireAt: addTimeToCurrentDate(ONE_DAY_MS * 7)
                }
            }).select("trustedDevice");

            if (!sessionData) {
                throw new AppError(404, ERROR_RESPONSE_CODE.notFound, "Session Not found");
            }

            // revoke trusted device
            if (sessionData.trustedDevice) {
                await TrustedDevice.updateOne({
                    _id: sessionData.trustedDevice
                }, {
                    $set: {
                        revokedAt: new Date(),
                        expireAt: addTimeToCurrentDate(ONE_DAY_MS * 7)
                    }
                })
            }

            await setRevokedSessionCache(sessionId);
        })
    } finally {
        await session.endSession();
    }
}

export const checkIsSessionRevoked = async (sessionId: string): Promise<Boolean> => {
    const isRevoked = await isCacheExist(getRevokedSessionCacheName(sessionId));

    return !!isRevoked;
}

export const validateRequestSession = async (res: Response, userId : string, sessionId: string) => {
    const isRevoked = await checkIsSessionRevoked(sessionId);

    if (!isRevoked) return;

    // delete cookies
    const user = await User.findById(userId).select("cookieId settings.security.forgetAfter").lean();

    res.clearCookie(AUTH_TOKEN.REFRESH, authCookieOptions());
    if(user?.cookieId) {
        res.clearCookie(getTrustedDeviceCookieName(user.cookieId), generateCookieOptions(ONE_DAY_MS * user.settings.security.forgetAfter, true));
    }
    
    throw new AppError(401, ERROR_RESPONSE_CODE.revokedSession, "revoked session");
}

export const setRevokedSessionCache = async (sessionId: string) => {
    await setCache(getRevokedSessionCacheName(sessionId), "1", {
        PX: ONE_DAY_MS * 1
    });
}