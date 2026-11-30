import { createSlice, type PayloadAction } from "@reduxjs/toolkit"
import { initializeAuth, logout, refreshAccessToken } from "./auth.thunk";
import type { CurrentUserDTO } from "@odiano/shared";
import type { UploadedFileData } from "../../types/file.type";
import { setRequireVerification } from "../../helpers/verificationChallenge.helper";

type AuthState = {
    isAuthLoading: boolean,
    isAuthenticated: boolean,
    isInitialized: boolean,
    accessToken: string | null,
    user: CurrentUserDTO | null,
    isRequireVerification: boolean,
    requestVerificationToken: string | null,
}

const initialState: AuthState = {
    isAuthLoading: true,
    accessToken: null,
    isAuthenticated: false,
    isInitialized: false,
    user: null,

    isRequireVerification: false,
    requestVerificationToken: null,
}

const authSlice = createSlice({
    name: "auth",
    initialState,
    reducers: {
        setCredentials(state, action: PayloadAction<string>) {
            state.accessToken = action.payload;
            state.isAuthLoading = false;
            state.isAuthenticated = true;
            state.isRequireVerification = false;
            state.requestVerificationToken = null;
        },
        deleteCredentials(state) {
            state.accessToken = null;
            state.isAuthenticated = false;
            state.user = null;
            state.isAuthLoading = false;
            state.isInitialized = true;
        },
        setCurrentUserProfile(state, action: PayloadAction<UploadedFileData>) {
            if (!state.user) return;

            state.user.profileImage = {
                publicId: action.payload.publicId,
                url: action.payload.url,
            };
        },
        setEmailVerified(state, action: PayloadAction<boolean>) {
            if (!state.user) return;

            state.user.isEmailVerified = action.payload;
        },
        requireSessionVerification(state, action: PayloadAction<string>) {
            setRequireVerification();

            state.isRequireVerification = true;
            state.requestVerificationToken = action.payload;

            state.isInitialized = true;
            state.accessToken = null;
            state.isAuthLoading = false;
            state.isAuthenticated = false;
            state.user = null;

        }
    },
    extraReducers: (builder) => {
        builder
            // Refresh access token
            .addCase(refreshAccessToken.pending, (state) => {
                state.isAuthLoading = true;
            })
            .addCase(refreshAccessToken.fulfilled, (state, action: PayloadAction<string>) => {
                state.accessToken = action.payload;
                state.isAuthLoading = false;
            })
            .addCase(refreshAccessToken.rejected, (state) => {
                state.accessToken = null;
                state.isAuthenticated = false;
                state.isAuthLoading = false;
            })

            // initialize auth
            .addCase(initializeAuth.pending, (state) => {
                state.isAuthLoading = true;
            })
            .addCase(initializeAuth.fulfilled, (state, action: PayloadAction<CurrentUserDTO | null>) => {
                state.user = action.payload;
                state.isAuthLoading = false;
                state.isAuthenticated = !!action.payload;
                state.isInitialized = true;
            })
            .addCase(initializeAuth.rejected, (state) => {
                state.isAuthLoading = false;
                state.isInitialized = true;
                state.isAuthenticated = false;
            })

            // logout
            .addCase(logout.pending, (state) => {
                state.isAuthLoading = true;
            })
            .addCase(logout.fulfilled, (state) => {
                state.isAuthLoading = false;
                state.accessToken = null;
                state.isAuthenticated = false;
                state.user = null;
            })
    }
})

export const { deleteCredentials, setCredentials, setCurrentUserProfile, setEmailVerified, requireSessionVerification } = authSlice.actions;
export default authSlice.reducer; 