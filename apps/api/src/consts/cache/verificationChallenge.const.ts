export const VERIFICATION_CACHE_KEY = {
    VERIFICATION_ATTEMPT : (challengeId : string) => `verification:challenge:${challengeId}:`
} as const;