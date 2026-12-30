import { Route, Routes } from "react-router-dom";
import RequireAuthGuard from "../guard/RequireAuthGuard";
import RequireGuestGuard from "../guard/RequireGuestGuard";
import AuthLayout from "../layouts/AuthLayout";
import Signin from "../pages/Auth/Signin";
import Signup from "../pages/Auth/Signup";
import RequireUnVerify from "../guard/RequireUnVerify";
import RequireUnOnboarded from "../guard/RequireUnOnboarded";
import OnBoarding from "../pages/OnBoarding";
import RequireRoleGuard from "../guard/RequireRoleGuard";
import { ROLES } from "@odiano/shared";
import DashboardLayout from "../layouts/DashboardLayout";
import HomeAdminDashboard from "../pages/admin/Dashboard/Home";
import RequireUnverifiedSession from "../guard/RequireUnverifiedSession";
import OtpVerification from "../pages/Auth/OtpVerification";
import { resendSessionVerification, verifySession } from "../services/session.service";
import { resendEmailVerificationOTP, verifyEmail } from "../services/auth.service";
import SocialContentLayout from "../layouts/SocialContentLayout";
import ExploreLayout from "../layouts/ExploreLayout";
import Explore from "../pages/Social/Explore";
import { Search } from "lucide-react";
import Homepage from "../pages/Social/Home";
import ShowPost from "../pages/Post/ShowPost";
import ProfileWrapper from "../layouts/ProfileWrapper";
import Profile from "../pages/Social/Profile";
import NotificationModalWrapper from "../layouts/NotificationModalWrapper";
import Notification from "../pages/Social/Notification";
import EditProfile from "../pages/Social/EditProfile";
import SettingsIndex from "../pages/Settings/Index";
import SettingLayout from "../layouts/SettingLayout";
import DeviceAndSessions from "../pages/Settings/DeviceAndSession";
import SecurityVerification from "../pages/Settings/SecurityVerification";
import NotFoundPage from "../pages/error/NotFoundPage";
import SocialWrapper from "../layouts/SocialWrapper";

const AppRoutes = () => {
    return (
        <>
            <Routes>
                {/* auth process */}
                <Route element={<RequireGuestGuard />}>
                    <Route element={<AuthLayout />}>
                        <Route path='/signin' element={<Signin />} />
                        <Route path='/signup' element={<Signup />} />
                    </Route>
                </Route>

                {/* email verification */}
                <Route element={<RequireUnVerify />}>
                    <Route path='/email/verify' element={<OtpVerification resendService={resendEmailVerificationOTP} verificationService={verifyEmail} navigateTo="/onboarding" />} />
                </Route>

                {/* session verification */}
                <Route element={<RequireUnverifiedSession />}>
                    <Route path='/verify' element={<OtpVerification resendService={resendSessionVerification} verificationService={verifySession} shortDescription="We have sent an OTP to your email" />} />
                </Route>

                {/* onboarding */}
                <Route element={<RequireUnOnboarded />}>
                    <Route path='/onboarding' element={<OnBoarding />} />
                </Route>

                {/* admin dashboard */}
                <Route element={<RequireAuthGuard />}>
                    <Route element={<RequireRoleGuard role={ROLES.ADMIN} />}>
                        <Route element={<DashboardLayout />}>
                            <Route path='/admin/dashboard' element={<HomeAdminDashboard />} />
                        </Route>
                    </Route>
                </Route>

                {/* social */}
                <Route element={<SocialWrapper />}>

                    <Route element={<SocialContentLayout />}>
                        <Route element={<ExploreLayout />}>
                            <Route path='/explore' element={<Explore />} />
                            <Route path='/search' element={<Search />} />
                        </Route>

                        <Route path='/' element={<Homepage />} />

                        {/* post */}
                        <Route path='/:username/post/:postPublicId' element={<ShowPost />} />

                        {/* profile */}
                        <Route element={<ProfileWrapper />}>
                            <Route path='/profile/:username' element={<Profile />} />
                        </Route>

                        {/* require auth */}
                        <Route element={<RequireAuthGuard />}>
                            <Route element={<NotificationModalWrapper />}>
                                <Route path='/notification' element={<Notification />} />
                            </Route>

                            <Route path='/profile/edit' element={<EditProfile />} />
                        </Route>
                    </Route>

                    {/* <Route path="/settings" element={<SettingsIndex />} /> */}

                    <Route element={<SettingLayout />} path="/settings">
                        <Route element={<RequireAuthGuard />}>
                            <Route path="devices-and-sessions" element={<DeviceAndSessions />} />
                            <Route path="security-verification" element={<SecurityVerification />} />
                        </Route>
                    </Route>
                </Route>

                <Route path='*' element={<NotFoundPage />} />

                {/* stack routes */}
                {/* <Route element={<SocialWrapper />}>
                    <Route path="*" element={<StackRoutes />} />
                </Route> */}

                {/* not fond */}
                {/* <Route path='*' element={<NotFoundPage />} /> */}
            </Routes>

            {/* stack */}
            {/* <ReportFormProvider>
                <PostFormProvider>
                    <StackViewport />
                </PostFormProvider>
            </ReportFormProvider> */}
        </>
    )
}

export default AppRoutes;