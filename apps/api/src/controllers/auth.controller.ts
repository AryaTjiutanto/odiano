import "../bootstraps/env.bootstrap.js";
import { Request, Response, NextFunction } from "express";
import * as authServices from "../services/auth.service.js";
import { AppError } from "../errors/appError.error.js";
import { successResponseData } from "../utils/response.util.js";
import { AUTH_TOKEN, CreateUserSchema, ERROR_RESPONSE_CODE, AuthenticationResponse, SUCCESS_RESPONSE_CODE, type CurrentUserDTO, VerificationResponse, COOKIE_VALUES, TRUSTED_DEVICE_TOKEN } from "@odiano/shared";
import { authCookieOptions } from "../libs/auth/auth.cookie.js";
import { ReqBody } from "../types/request.type.js";
import { type AuthenticateUserSchema } from "@odiano/shared";
import { UnauthorizedError } from "../errors/unauthorized.error.js";
import * as googleService from "../services/google.service.js";
import { generateCookieOptions } from "../utils/cookieOptions.js";
import { getTrustedDeviceCookieName } from "../helpers/auth/trustedDevice.helper.js";
import { ONE_DAY_MS } from "../consts/time.const.js";
import logger from "../libs/log/logger.js";

export const signin = async (req: ReqBody<AuthenticateUserSchema>, res: Response, next: NextFunction) => {
    try {
        const { email, password } = req.body;

        if (!email || !password ) {
            throw new AppError(400, ERROR_RESPONSE_CODE.badRequest, "Something is missing");
        }

        const userAgent = req.headers["user-agent"] || null;
        const ip = req?.ip || "anonymous";
        const cookies = req.cookies;

        const authData = await authServices.signIn({ email, password, ip, userAgent, cookies});

        // require verification
        if (authData.requireVerification) {
            res.cookie(COOKIE_VALUES.VERIFICATION_CHALLENGE, authData.verificationChallengeId, generateCookieOptions(10 * 60 * 1000, true));

            res.status(200).json(successResponseData<VerificationResponse<AuthenticationResponse>>(SUCCESS_RESPONSE_CODE.ok, "Ok", authData));

            return;
        }

        // verified
        res.cookie(COOKIE_VALUES.REFRESH_TOKEN, authData.token.refresh_token, authCookieOptions());

        res.status(200).json(successResponseData<VerificationResponse<AuthenticationResponse>>(SUCCESS_RESPONSE_CODE.success, "Login successfully", {
            requireVerification: false,
            [AUTH_TOKEN.ACCESS]: authData.token[AUTH_TOKEN.ACCESS],
        }))
    } catch (err) {
        next(err);
    }
}

export const signup = async (req: ReqBody<CreateUserSchema>, res: Response, next: NextFunction) => {
    try {
        // get and check the data
        const { dateOfBirth, email, password } = req.body;

        if (!dateOfBirth || !email || !password) {
            throw new AppError(400, ERROR_RESPONSE_CODE.badRequest, "Something is missing");
        }

        // signup process
        const userAgent = req.headers["user-agent"] || null;
        const ip = req?.ip || "anonymous";
        const authData = await authServices.signUp({ dateOfBirth, email, password, ip, userAgent });

        // set cookie
        res.cookie(COOKIE_VALUES.REFRESH_TOKEN, authData.refresh_token, authCookieOptions());

        if(authData.userCookieId) {
            res.cookie(getTrustedDeviceCookieName(authData.userCookieId), authData.trusted_device_token, generateCookieOptions(ONE_DAY_MS * 30, true));
        }

        // response
        res.status(201).json(successResponseData<AuthenticationResponse>(SUCCESS_RESPONSE_CODE.created, "Register successfully", {
            [AUTH_TOKEN.ACCESS]: authData.access_token,
        }))
    } catch (err) {
        next(err);
    }
}

export const me = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.userId;

        if (!userId) {
            throw new UnauthorizedError();
        }

        const data = await authServices.me(userId);

        res.status(200).json(successResponseData<CurrentUserDTO>(SUCCESS_RESPONSE_CODE.success, "Success", data));
    } catch (err) {
        next(err);
    }
}

export const refresh = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { userId, sessionId } = req;
        const refreshToken = req.cookies?.["refresh_token"];

        if (!userId || !refreshToken || !sessionId) {
            throw new UnauthorizedError();
        }

        const authData = await authServices.refresh({
            userId,
            token : refreshToken, 
            sessionId,
            cookies : req.cookies
        });

        // set cookie
        res.cookie(COOKIE_VALUES.REFRESH_TOKEN, authData.refresh_token, authCookieOptions());
        
        if(authData[TRUSTED_DEVICE_TOKEN] && authData.userCookieId) {
            res.cookie(getTrustedDeviceCookieName(authData.userCookieId), authData[TRUSTED_DEVICE_TOKEN], generateCookieOptions(ONE_DAY_MS * (authData.forgetAfter ?? 30), true));
        }

        // response
        res.status(200).json(successResponseData<AuthenticationResponse>(SUCCESS_RESPONSE_CODE.success, "Successfully refresh the session", {
            access_token: authData.access_token
        }))
    } catch (err) {
        next(err);
    }
}

export const logout = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const refreshToken = req.cookies?.[AUTH_TOKEN.REFRESH];

        if (!refreshToken) {
            return res.status(200).json(successResponseData(SUCCESS_RESPONSE_CODE.ok, "Logged out successfully"));
        }

        const result = await authServices.logout(refreshToken, req.cookies);

        // clear cookie
        if(result?.trustedDeviceRemoved && result.cookieName && result.forgetAfter) {
            res.clearCookie(result.cookieName, generateCookieOptions(ONE_DAY_MS * result.forgetAfter, true))
        }

        res.clearCookie(AUTH_TOKEN.REFRESH, authCookieOptions());

        // response
        res.status(200).json(successResponseData(SUCCESS_RESPONSE_CODE.ok, "Logged out successfully"));
    } catch (err) {
        next(err);
    }
}

export const googleAuth = async (req: Request, res: Response, next: NextFunction) => {
    const { credential } = req.body

    try {
        if (!credential) {
            throw new AppError(400, ERROR_RESPONSE_CODE.badRequest, "Something is missing");
        }

        const userAgent = req.headers["user-agent"] || null;
        const result = await googleService.authentication(credential, userAgent);

        res.cookie(COOKIE_VALUES.REFRESH_TOKEN, result.refresh_token, authCookieOptions());
        res.status(200).json(successResponseData<AuthenticationResponse>(SUCCESS_RESPONSE_CODE.ok, "ok", { access_token: result.access_token }))
    } catch (err) {
        next(err);
    }
}

export const resendEmailVerification = async (req: Request, res: Response, next: NextFunction) => {
    const currentUserId = req.userId;
    const ip = req?.ip || "anonymous"

    try {
        if (!currentUserId) {
            throw new UnauthorizedError();
        }

        await authServices.sendEmailVerification(currentUserId, ip);

        res.status(200).json(successResponseData(SUCCESS_RESPONSE_CODE.success, "success"));
    } catch (err) {
        next(err);
    }
};

export const verifyEmail = async (req: Request, res: Response, next: NextFunction) => {
    const currentUserId = req.userId;
    const { code } = req.body;

    try {
        if (!currentUserId) {
            throw new UnauthorizedError();
        }

        await authServices.verifyEmail(currentUserId, code);

        res.status(200).json(successResponseData(SUCCESS_RESPONSE_CODE.success, "success"));
    } catch (err) {
        next(err);
    }
}

export const resendSessionVerification = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userAgent = req.headers["user-agent"] || null;
        const verificationChallengeId = req.verificationChallengeId;
        const ip = req?.ip || "anonymous"

        if (!verificationChallengeId) {
            throw new AppError(403, ERROR_RESPONSE_CODE.noRequestVerificationToken, "forbidden");
        }

        await authServices.resendSessionVerification(verificationChallengeId, userAgent, ip);

        res.status(201).json(successResponseData(SUCCESS_RESPONSE_CODE.created, "Success"));
    } catch (err) {
        next(err);
    }
}

export const verifySession = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const verificationChallengeId = req.verificationChallengeId;
        const { code } = req.body;
        const userAgent = req.headers["user-agent"] || null;
        const ip = req?.ip || "anonymous"

        if (!verificationChallengeId) {
            throw new AppError(403, ERROR_RESPONSE_CODE.noRequestVerificationToken, "Something is missing");
        }

        const data = await authServices.verifySession(verificationChallengeId, code, ip, userAgent);

        // set cookie
        res.cookie(COOKIE_VALUES.REFRESH_TOKEN, data.refresh_token, authCookieOptions());
        if(data.userCookieId) {
            res.cookie(getTrustedDeviceCookieName(data.userCookieId), data.trusted_device_token, generateCookieOptions(ONE_DAY_MS * (data.forgetAfter ?? 30 ), true));
        }

        // destroy verification cookie
        res.clearCookie(COOKIE_VALUES.VERIFICATION_CHALLENGE);

        // response
        res.status(200).json(successResponseData<VerificationResponse<AuthenticationResponse>>(SUCCESS_RESPONSE_CODE.success, "Login successfully", {
            requireVerification: false,
            [AUTH_TOKEN.ACCESS]: data[AUTH_TOKEN.ACCESS],
        }))
    } catch (err) {
        next(err)
    }
}

export const getRequestVerificationToken = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const challengeId = req.cookies?.[COOKIE_VALUES.VERIFICATION_CHALLENGE];

        const token = await authServices.getRequestVerificationToken(challengeId);

        if (!token) {
            res.status(200).json(successResponseData<VerificationResponse>(SUCCESS_RESPONSE_CODE.ok, "ok", {
                requireVerification: false,
            }));
            
            return;
        }

        res.status(200).json(successResponseData<VerificationResponse>(SUCCESS_RESPONSE_CODE.success, "success", {
            requireVerification: true,
            requestVerificationToken: token,
        }));
    } catch (err) {
        next(err);
    }
}