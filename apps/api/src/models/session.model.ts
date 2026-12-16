import { model, Schema, Types } from "mongoose";

type SessionSchema = {
    userId: Types.ObjectId,
    refreshToken : string,
    trustedDevice : Types.ObjectId,
    lastLogin : Date,
    revokedAt : Date | null,
    expireAt : Date,
    userAgent : string | null,
}

const sessionSchema = new Schema<SessionSchema>({
    userId : {
        type : Types.ObjectId,
        ref : "User",
        required : true,
    },
    refreshToken : {
        type : String,
        required : true,
    },
    trustedDevice : {
        type : Types.ObjectId,
        required : true,
        ref : "TrustedDevice"
    },
    lastLogin : {
        type : Date,
        required : true,
    },
    expireAt : {
        type : Date,
        required : true,
    },
    revokedAt : {
        type : Date,
        required : true,
        default : null,
    },
    userAgent : {
        type : String, 
        required : true,
        default : null,
    }
}, {timestamps : true});


sessionSchema.index({
    userId : 1,
    "device.deviceId" : 1,
})

sessionSchema.index({
    userId : 1,
    status : 1,
})


export const Session = model("Session", sessionSchema);