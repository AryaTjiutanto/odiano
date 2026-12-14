import { model, Types } from "mongoose"
import { Schema } from "mongoose"

type TrustedDeviceSchema = {
    userId : Types.ObjectId,
    lastLogin : Date,
    validator : string,
    identifier : string,

    expireAt? : Date,

    userAgent : string,
}

const trustedDeviceSchema = new Schema<TrustedDeviceSchema>({
    userId : {
        type : Types.ObjectId,
        required : true,
        ref : "User",
    },
    lastLogin : {
        type : Date,
        required : true,
    },
    validator : {
        type : String,
        required : true,
    },
    identifier : {
        type : String,
        required : true,
    },
    userAgent : {
        type : String,
        required : true,
    }
}, {timestamps : true})

export const TrustedDevice = model("TrustedDevice", trustedDeviceSchema);