import { UpdateUserSecuritySettings } from "@odiano/shared";
import { z } from "zod"

export const setSecuritySchema = z.object({
    rememberMe: z.boolean().optional(),
    forgetAfter: z.number().min(1).optional(),
    criticalSettingVerification: z.boolean().optional(),
}).refine((data) => {
    return (
        data.rememberMe !== undefined && data.rememberMe !== null ||
        data.forgetAfter !== undefined && data.forgetAfter !== null ||
        data.criticalSettingVerification !== undefined &&
        data.criticalSettingVerification !== null
    )
}, {
    message: "At least one settings method is filled."
}) satisfies z.ZodType<UpdateUserSecuritySettings>;

export type SetSecuritySchema = z.infer<typeof setSecuritySchema>;