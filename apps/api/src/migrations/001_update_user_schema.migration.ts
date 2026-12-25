import mongoose from "mongoose";
import { User } from "../models/user.model.js"
import crypto from "node:crypto"
import logger from "../libs/log/logger.js";

const userSchemaMigration = async () => {
    try {
        const BATCH = 50;

        while (true) {
            const users = await User.find({
                schemaVersion: mongoose.trusted({ $ne: 2 })
            }).select("_id settings schemaVersion").limit(BATCH).lean();

            if (users.length === 0) break;

            users.map(async user => {
                await User.updateOne({
                    _id: user._id
                }, {
                    $set: {
                        cookieId: crypto.randomBytes(16).toString("hex"),
                        schemaVersion: 2,

                        ...(user.settings ? {
                            security: {
                                forgetAfter: 30,
                                rememberMe: true,
                                criticalSettingVerification: true,
                            }
                        } : {})
                    }
                })
            });
        }
    } catch (err) {
        logger.error(err, "Update user schema migration failed");
    }

    logger.info("user schema migrate successfully");
}

export default userSchemaMigration