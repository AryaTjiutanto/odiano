export const getRevokedSessionCacheName = (sessionId : string) => {
    return `revoked-session-${sessionId}`
}