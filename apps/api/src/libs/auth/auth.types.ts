import { JwtPayload } from "jsonwebtoken"

export type RefreshTokenPayload = {
    userId : string,
    sessionId : string,
}

export type AccessTokenPayload = {
    sessionId : string,
    userId : string
}

export type TokenPayload<T> = JwtPayload & T