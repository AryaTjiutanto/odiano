import { TRUSTED_DEVICE_TOKEN } from "../trustedDevice/trustedDevice.const.js"
import { AUTH_TOKEN } from "./auth.const.js"

export type AuthTokens = {
    [AUTH_TOKEN.ACCESS] : string,
    [AUTH_TOKEN.REFRESH] : string,
}

export type AuthCredentials = AuthTokens & {
    [TRUSTED_DEVICE_TOKEN]? : string,
}