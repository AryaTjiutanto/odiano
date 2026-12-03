import { UnauthorizedError } from "../errors/unauthorized.error.js";
import * as settingServices from "../services/setting.service.js"
import { Request, Response, NextFunction } from "express"
import { successResponseData } from "../utils/response.util.js";
import { SUCCESS_RESPONSE_CODE, UserSecuritySettings } from "@odiano/shared";
import { ReqBody } from "../types/request.type.js";
import { SetSecuritySchema } from "../validations/settings/security.validation.js";
import logger from "../libs/log/logger.js";

export const getSecuritySettings = async (req : Request, res : Response, next : NextFunction) => {
    const userId = req.userId;

    try {
        if(!userId) {
            throw new UnauthorizedError();
        }

        const settings = await settingServices.getSecuritySettings(userId);

        res.status(200).json(successResponseData<UserSecuritySettings>(SUCCESS_RESPONSE_CODE.success, "success", settings));
    } catch (err) {
        next(err);
    }
}

export const updateSecuritySetting = async (req : ReqBody<SetSecuritySchema>, res : Response, next : NextFunction) => {
    const userId = req.userId;

    try { 
        if(!userId) {
            throw new UnauthorizedError();
        }

        await settingServices.updateSecuritySetting(userId, req.body);

        res.status(200).json(successResponseData(SUCCESS_RESPONSE_CODE.success, "success"));
    } catch (err) {
        next(err);
    }
}