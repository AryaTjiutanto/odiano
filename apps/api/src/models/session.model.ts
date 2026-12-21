import { model, Schema, Types } from "mongoose";
import bcrypt from "bcrypt";

type SessionSchema = {
    userId: Types.ObjectId,
    refreshToken? : string,
    trustedDevice? : Types.ObjectId,
    lastLogin : Date,
    revokedAt? : Date | null,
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
        required : false,
    },
    trustedDevice : {
        type : Types.ObjectId,
        required : false,
        ref : "TrustedDevice"
    },
    lastLogin : {
        type : Date,
        required : true,
    },
    expireAt : {
        type : Date,
        required : true,
        index: {
            expireAfterSeconds : 0,
        }
    },
    revokedAt : {
        type : Date,
        required : false,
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
    revokedAt : 1,
})

sessionSchema.pre("save", async function() {
    if (this.isModified("refreshToken") && this.refreshToken) {
        this.refreshToken = await bcrypt.hash(this.refreshToken, 12);
    }
});

export const Session = model("Session", sessionSchema);