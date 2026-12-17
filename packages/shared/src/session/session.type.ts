export type SessionDTO = {
    id: string,
    userAgent: string | null,
    lastLogin: Date | null,
}

export type SessionsDTO = {
    currentSession : SessionDTO | undefined | null,
    otherSessions : SessionDTO[],
}

export type SessionCache = {
    userId : string,
}