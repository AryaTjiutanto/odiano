import { AuthCredentials, AuthTokens } from "@odiano/shared"

type RequireVerificationData = {
    requireVerification : true,
    requestVerificationToken : string,
    verificationChallengeId : string,
}

// app to presentation layer
export type AuthResult = AuthCredentials & {
    userCookieId? : string,
    forgetAfter? : number,
}

export type SigninResult = RequireVerificationData | {
    requireVerification : false,
    token : AuthTokens,
}