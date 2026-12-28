import express from "express";
import { checkFollowing, create, deleteFollowing } from "../controllers/following.controller.js";
import { apiLimiter, consume, followingLimiter } from "../libs/limiter/index.js";
import requireAccessToken from "../middlewares/requireAccessToken.middleware.js";
import requireValidSession from "../middlewares/requireValidSession.middleware.js";

const router = express.Router();

router.post('/create', consume(followingLimiter), requireAccessToken, requireValidSession, create);
router.delete('/delete', consume(followingLimiter), requireAccessToken, requireValidSession, deleteFollowing);
router.get('/check/:userId', consume(apiLimiter), checkFollowing);

export default router;