export const AUTH_TOKEN = {
    ACCESS : "access_token" as const, 
    REFRESH : "refresh_token" as const,
};

export type AuthToken = typeof AUTH_TOKEN[keyof typeof AUTH_TOKEN];