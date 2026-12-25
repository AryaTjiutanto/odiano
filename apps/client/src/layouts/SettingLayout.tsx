import { Outlet } from "react-router-dom";
import SEO from "../components/seo/SEO";
import Sidebar from "../components/setting/Sidebar";
import GoBackIconButton from "../components/common/GoBackIconButton";

const SettingLayout = () => {
    return (
        <>
            <SEO title="Settings" />
            <div className="w-full sm:grid sm:grid-cols-15 gap-10 relative">
                {/* sidebar */}
                <Sidebar />

                {/* top bar */}
                <div className="sm:hidden sticky top-0 left-0 h-16 bg-black flex items-center space-x-3">
                    <div className="sm:hidden">
                        <GoBackIconButton />
                    </div>
                    <h1 className="font-semibold text-xl">
                        Settings
                    </h1>
                </div>

                {/* content */}
                <div className="sm:col-span-10 pt-4 sm:pt-6 lg:pt-5 xl:pt-9 md:pr-4 lg:pr-7 xl:pr-0">
                    <Outlet />
                </div>
            </div>
        </>
    )
}

export default SettingLayout;