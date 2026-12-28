import express from "express";
import { getRequestVerificationToken, googleAuth, logout, me, refresh, resendEmailVerification, resendSessionVerification, signin, signup, verifyEmail, verifySession } from "../controllers/auth.controller.js";
import { requireGuest } from "../middlewares/requireGuest.middleware.js";
import requireAccessToken from "../middlewares/requireAccessToken.middleware.js";
import { requireRefreshToken } from "../middlewares/requireRefreshToken.middleware.js";
import { validateData } from "../middlewares/validateData.middleware.js";
import { authenticateUserSchema, createUserSchema } from "@odiano/shared";
import { apiLimiter, consume, otpLimiter, refreshLimiter, signinLimiter, signupLimiter, verifyLimiter } from "../libs/limiter/index.js";
import requireRequestVerificationToken from "../middlewares/requireRequestVerificationToken.middleware.js";
import requireValidSession from "../middlewares/requireValidSession.middleware.js";

const router = express.Router();

router.post("/signin", consume(signinLimiter), requireGuest, validateData(authenticateUserSchema), signin);
router.post("/signup", consume(signupLimiter), requireGuest, validateData(createUserSchema), signup);
router.get("/me", consume(apiLimiter), requireAccessToken, requireValidSession, me);
router.post("/refresh", consume(refreshLimiter), requireRefreshToken, requireValidSession, refresh);
router.post("/logout", logout);


router.post("/email-verification/resend", consume(otpLimiter), requireAccessToken, resendEmailVerification);
router.post("/email-verification/verify", consume(verifyLimiter), requireAccessToken, verifyEmail);

router.get("/verification-challenge/token", consume(verifyLimiter), getRequestVerificationToken);

router.post("/session-verification/verify", consume(apiLimiter), requireRequestVerificationToken, verifySession);
router.post("/session-verification/resend", consume(otpLimiter), requireRequestVerificationToken, resendSessionVerification);

router.post("/google", consume(signinLimiter), requireGuest, googleAuth);

export default router;