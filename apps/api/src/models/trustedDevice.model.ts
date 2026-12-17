import { model, Types } from "mongoose"
import { Schema } from "mongoose"
import crypto from "node:crypto"

type TrustedDeviceSchema = {
    userId: Types.ObjectId,
    lastLogin: Date,
    validator: string,
    identifier: string,

    expireAt: Date,
    revokedAt: Date,

    userAgent: string | null | undefined,
}

const trustedDeviceSchema = new Schema<TrustedDeviceSchema>({
    userId: {
        type: Types.ObjectId,
        required: true,
        ref: "User",
    },
    lastLogin: {
        type: Date,
        required: true,
    },
    validator: {
        type: String,
        required: true,
    },
    identifier: {
        type: String,
        required: true,
        index: 1,
    },
    userAgent: {
        type: String,
        required: false,
    },
    expireAt: {
        type: Date,
        required: true,
        index: {
            expireAfterSeconds: 0,
        }
    },
    revokedAt: {
        type: Date,
        required: false,
    }
}, { timestamps: true })

// create userid + identifier index

trustedDeviceSchema.pre("save", async function () {
    if (this.isModified("validator") && this.validator) {
        this.validator = crypto.createHash("sha256").update(this.validator).digest("hex");
    }
})

export const TrustedDevice = model("TrustedDevice", trustedDeviceSchema);