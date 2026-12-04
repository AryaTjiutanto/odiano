import type { ERROR_RESPONSE_CODE, ErrorResponseCode } from "@odiano/shared";

type TooManyRequestErrorData = {
    code: typeof ERROR_RESPONSE_CODE.tooManyRequests;
    timeLeftMs?: number;
};

export type ErrorData = {
    message: string;
} & (
        TooManyRequestErrorData | {
            code?: Exclude<
                ErrorResponseCode,
                typeof ERROR_RESPONSE_CODE.tooManyRequests
            >;
        }
    );