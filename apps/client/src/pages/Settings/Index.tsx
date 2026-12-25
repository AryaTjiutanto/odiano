import { Link, useLocation, useNavigate } from "react-router-dom";
import GoBackIconButton from "../../components/common/GoBackIconButton";
import { Lock, Smartphone } from "lucide-react";
import { useLogout } from "../../hooks/useLogout";
import { useEffect } from "react";

const SettingsIndex = () => {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const { logoutHandler } = useLogout();

    useEffect(() => {
        if (window.innerWidth > 640 && pathname == "/settings") {
            navigate("/settings/devices-and-sessions", {
                replace: true,
            });
        }
    }, [navigate, pathname]);

    return (
        <div className="w-full h-screen bg-black sm:hidden">
            <div className="sm:hidden sticky top-0 left-0 h-16 bg-black flex items-center space-x-3">
                <div className="sm:hidden">
                    <GoBackIconButton />
                </div>
                <h1 className="font-semibold text-xl">
                    Settings
                </h1>
            </div>

            {/* security and login */}
            <div className="w-full px-2 sm:px-0">
                <span className="text-lg text-neutral-400 font-semibold">
                    Security and Login
                </span>
                <div className="w-full mt-3 space-y-1">
                    <Link to={"/settings/devices-and-sessions"} className={`w-full sm:px-3 rounded-lg h-12 flex items-center space-x-4 cursor-pointer duration-100 ${pathname == "/settings/devices-and-sessions" ? "bg-neutral-800" : "bg-transparent  hover:bg-neutral-800"}`}>
                        <Smartphone className="size-7"/>
                        <span className="text-lg">
                            Devices and Sessions
                        </span>
                    </Link>
                    <Link to={"/settings/security-verification"} className={`w-full sm:px-3 rounded-lg h-12 flex items-center space-x-4 cursor-pointer duration-100 ${pathname == "/settings/security-verification" ? "bg-neutral-800" : "bg-transparent  hover:bg-neutral-800"}`}>
                        <Lock className="size-7"/>
                        <span className="text-lg">
                            Security Verification
                        </span>
                    </Link>
                    {/* <Link to={"/settings/security-verification"} className={`w-full px-3 rounded-lg h-12 flex items-center space-x-3 cursor-pointer duration-100 ${pathname == "/settings/reset-password" ? "bg-neutral-800" : "bg-transparent  hover:bg-neutral-800"}`}>
                        <KeyRound />
                        <span className="text-sm">
                            Reset Password
                        </span>
                    </Link> */}
                </div>
            </div>

            <div className="w-full px-2 mt-8 sm:px-0 sm:hidden">
                <h2 className="text-neutral-400 font-semibold text-lg">
                    Logout
                </h2>
                <p className="mt-2 text-neutral-200 text-lg">
                    Signed out from your account. Click below to end your current session safely.
                </p>
                <button className="w-full h-11 mt-5 bg-neutral-950 border-[0.5px] border-neutral-700 rounded-lg text-neutral-300 text-xs hover:bg-transparent cursor-pointer duration-100" onClick={logoutHandler}>
                    Logout
                </button>
            </div>
        </div>
    )
}

export default SettingsIndex;