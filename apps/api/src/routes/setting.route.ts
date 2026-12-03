import express from "express"
import { getSecuritySettings, updateSecuritySetting } from "../controllers/setting.controller.js";
import { validateData } from "../middlewares/validateData.middleware.js";
import { setSecuritySchema } from "../validations/settings/security.validation.js";
import { apiLimiter, consume } from "../libs/limiter/index.js";
import { updateSettingLimiter } from "../libs/limiter/limiters/setting.limiter.js";

const router = express.Router();

router.get("/security", consume(apiLimiter), getSecuritySettings);
router.patch("/security", consume(updateSettingLimiter), validateData(setSecuritySchema), updateSecuritySetting);

export default router;