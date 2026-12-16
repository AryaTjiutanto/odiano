import { AUTH_TOKEN, AuthTokens, ERROR_RESPONSE_CODE, SessionsDTO } from "@odiano/shared";
import { Session } from "../models/session.model.js";
import { ClientSession, Types } from "mongoose";
import { AppError } from "../errors/appError.error.js";
import { Response } from "express";
import addTimeToCurrentDate from "../utils/addTimeToCurrentDate.js";
import { createAuthToken } from "./auth.service.js";

export const updateExistsSession = async (deviceId: string, userAgent: string | null, userId: Types.ObjectId): Promise<Types.ObjectId | null> => {
    const session = await Session.findOneAndUpdate({
        userId: new Types.ObjectId(userId),
        "device.deviceId": deviceId
    }, {
        $set: {
            device: {
                userAgent: userAgent,
                deviceId: deviceId,
            },
            lastLogin: new Date(),
            expire_at: null
        }
    })

    if (!session) {
        return null;
    }

    return session._id;
};

export const updateOrCreateSession = async (deviceId: string, userAgent: string | null, userId: Types.ObjectId): Promise<Types.ObjectId> => {
    // update - change function name to createSession
    const session = await Session.findOneAndUpdate({
        userId: new Types.ObjectId(userId),
        "device.deviceId": deviceId
    }, {
        $set: {
            lastLogin: new Date(),
            expire_at: addTimeToCurrentDate(30 * 24 * 60 * 60 * 1000),
        }
    }, {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true
    })

    return session._id;
};

export const updateSessionRefreshToken = async (sessionId: string, refreshToken: string, setting: { updateLastLogin: boolean, updateExpireAt: boolean }) => {
    await Session.updateOne({ _id: sessionId }, {
        $set: {
            refreshToken,
            ...(setting.updateLastLogin ? { lastLogin: new Date() } : {}),
            ...(setting.updateExpireAt ? { expireAt: addTimeToCurrentDate(30 * 24 * 60 * 60 * 1000) } : {})
        }
    })
}

export const createSession = async ({userId, trustedDeviceId, dbSession, userAgent} : {
    userId: Types.ObjectId | string, 
    userAgent? : string | null,
    trustedDeviceId?: string, 
    dbSession?: ClientSession
}): Promise<string> => {
    const [session] = await Session.create([{
        userId,
        userAgent,
        ...(trustedDeviceId ? {trustedDevice: trustedDeviceId} : {}),
        expireAt: addTimeToCurrentDate(30 * 24 * 60 * 60 * 1000),
        lastLogin: new Date(),
    }], {
        session: dbSession
    });

    return session._id.toString();
}

export const createAuthSession = async ({userId, trustedDeviceId, userAgent}: {
    userId: string,
    userAgent? : string | null,
    trustedDeviceId? : string,
}) : Promise<AuthTokens> => {
    const sessionId = await createSession({
        userId,
        userAgent,
        ...(trustedDeviceId ? {trustedDeviceId} : {})
    });

    const token = await createAuthToken(sessionId, userId);

    await updateSessionRefreshToken(sessionId, token[AUTH_TOKEN.REFRESH], {
        updateExpireAt: false,
        updateLastLogin: false
    });

    return token;
}

export const getActiveSession = async (userId: string, sessionId: string): Promise<SessionsDTO> => {
    const sessions = await Session.find({ userId, revokedAt: null }).select("_id device lastLogin trustedDevice").populate<{ device: { _id: string, userAgent: string } }>("trustedDevice", "_id userAgent");

    const formattedSessions = sessions.map(session => ({
        id: session._id.toString(),
        lastLogin: session.lastLogin,
        device: {
            deviceId: session.device._id,
            userAgent: session.device.userAgent,
        }
    }));

    return {
        currentSession: formattedSessions.find(session => session.id == sessionId),
        otherSessions: formattedSessions.filter(session => session.id !== sessionId),
    }
}

export const revokeSession = async (userId: string, sessionId: string | null | undefined) => {
    if (!sessionId) {
        throw new AppError(400, ERROR_RESPONSE_CODE.badRequest, "bad request");
    }

    // update session status
    const document = await Session.findOneAndUpdate({
        _id: sessionId,
    }, {
        $set: {
            revokedAt: new Date(),
            expireAt: addTimeToCurrentDate(7 * 24 * 60 * 60 * 1000)
        }
    });

    if (!document) {
        throw new AppError(404, ERROR_RESPONSE_CODE.notFound, "Session Not found");
    }

    // update cache
    // update - update cache structure
    // await setSessionCache(sessionId, userId, SESSION_STATUS.REVOKED);
}

// update - update check session status algorithm
// export const checkSessionStatus = async (userId: string, sessionId: string): Promise<SessionStatus | null> => {
//     // get cache
//     const cache = await getCache<SessionCache>(AUTH_CACHE_KEYS.SESSION(sessionId));

//     if (cache) {
//         return cache.status;
//     }

//     // get session
//     const session = await Session.findOne({ _id: sessionId }).select("status userId");

//     if (!session) {
//         return null;
//     }

//     // set cache
//     await setSessionCache(sessionId, userId);

//     return session.status;
// }

export const validateRequestSession = async (res: Response, userId: string, sessionId: string) => {
    // update - update request session validation;

    // const sessionStatus = await checkSessionStatus(userId, sessionId);

    // if (!sessionStatus) {
    //     throw new AppError(401, ERROR_RESPONSE_CODE.noSession, "no session");
    // }

    // if (sessionStatus == SESSION_STATUS.REVOKED) {
    //     res.clearCookie(AUTH_TOKEN.REFRESH, authCookieOptions());
    //     throw new AppError(401, ERROR_RESPONSE_CODE.revokedSession, "revoked session");
    // }
}

// export const setSessionCache = async (sessionId: string, userId: string, status: SessionStatus = SESSION_STATUS.ACTIVE) => {
//     await setCache(AUTH_CACHE_KEYS.SESSION(sessionId), {
//         status,
//         userId
//     } satisfies SessionCache, {
//         PX: 5 * 24 * 60 * 60 * 10000,
//     });
// }