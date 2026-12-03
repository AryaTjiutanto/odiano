import { type SuccessResponseData, type UpdateUserSecuritySettings, type UserSecuritySettings } from "@odiano/shared";
import { api } from "../libs/api";

export const getSecuritySettings = async (): Promise<UserSecuritySettings> => {
    const response = await api.get<SuccessResponseData<UserSecuritySettings>>("/setting/security");

    if (!response.data.data) {
        throw new Error("Data is empty");
    }

    return response.data.data;
}

export const updateSecuritySettings = async (data: UpdateUserSecuritySettings) => {
    await api.patch<SuccessResponseData>('/setting/security', data);
}