import type { ReportStatus } from "@odiano/shared";

const mainKey = "report"

export const reportKeys = {
    list : (status : ReportStatus) : string[] => [mainKey, "list", status],
    pagination : (status : ReportStatus) : string[] => [mainKey, "pagination", status],
};