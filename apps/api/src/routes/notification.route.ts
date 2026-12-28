import express from "express"
import { get, getUnreadCount, updateAllReadStatus, updateReadStatus } from "../controllers/notification.controller.js";
import { apiLimiter, consume } from "../libs/limiter/index.js";
import requireValidSession from "../middlewares/requireValidSession.middleware.js";

const router = express.Router();

router.get("/", requireValidSession, consume(apiLimiter), get);
router.get("/unread-count", consume(apiLimiter), getUnreadCount);
router.patch("/update/read-all",  requireValidSession, consume(apiLimiter), updateAllReadStatus);
router.patch("/update/read-status/:notificationId", requireValidSession, consume(apiLimiter), updateReadStatus);

export default router;