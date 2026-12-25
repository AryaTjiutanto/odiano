import { useEffect, useState } from "react";
import PillSwitch from "../../components/input/PillSwitch";
import SEO from "../../components/seo/SEO";
import { Check, ChevronDown } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { userKeys } from "../../queries/userKeys";
import { getSecuritySettings, updateSecuritySettings } from "../../services/setting.service";
import { DEFAULT_GC_TIME } from "../../consts/queryTime.const";
import useDebounceCallback from "../../hooks/useDebounceCallback";
import type { UpdateUserSecuritySettings, UserSecuritySettings } from "@odiano/shared";
import { notify } from "../../helpers/notification/notify.helper";
import useSetQueryDataHandler from "../../hooks/useSetQueryDataHandler";

const durations = [
    { label: "1 day", value: 1 },
    { label: "7 days", value: 7 },
    { label: "14 days", value: 14 },
    { label: "30 days", value: 30 },
    { label: "90 days", value: 90 },
    { label: "365 days", value: 365 },
];

const SecurityVerification = () => {
    const [isInitialize, setIsInitialize] = useState<boolean>(false);
    const [rememberMe, setRememberMe] = useState<boolean | null>(null);
    const [forgetAfter, setForgetAfter] = useState<number | null>(null);
    // const [criticalSettingVerification, setCriticalSettingVerification] = useState<boolean>(false);
    const [isOpen, setIsOpen] = useState(false);
    const setQueryDataHandler = useSetQueryDataHandler();

    const selected = durations.find(item => item.value === forgetAfter)!;

    // query
    const { data, isPending } = useQuery({
        queryKey: userKeys.securitySettings,
        queryFn: getSecuritySettings,
        gcTime: DEFAULT_GC_TIME,
        staleTime: 30 * 1000,
    });

    useEffect(() => {
        function updateSettingsState() {
            if (!data || isInitialize) return;

            setRememberMe(data.rememberMe ?? null);
            setForgetAfter(data.forgetAfter ?? null);
            // setCriticalSettingVerification(data.criticalSettingVerification || false);

            setIsInitialize(true);
        }

        updateSettingsState();
    }, [data, isInitialize]);

    // handler
    function handleRememberMeToggle() {
        setRememberMe(!rememberMe)
    }

    // function handleCriticalSettingVerificationToggle() {
    //     setCriticalSettingVerification(!criticalSettingVerification);
    // }

    async function updateSettingHandler(data: UpdateUserSecuritySettings) {
        try {
            await updateSecuritySettings(data);

            setQueryDataHandler<UserSecuritySettings>(userKeys.securitySettings, (oldData) => {
                return ({
                    ...oldData,
                    ...data
                })
            })
        } catch {
            return notify.error({
                title: "Update Failed",
                description: "We couldn't save your security settings. Please try again."
            });
        }
    }

    // debounced callback
    useDebounceCallback(rememberMe, async (value) => {
        if (rememberMe == data?.rememberMe || value === null) return;

        await updateSettingHandler({
            rememberMe: value
        });
    }, 1000);

    useDebounceCallback(forgetAfter, async (value) => {
        if (forgetAfter == data?.forgetAfter || value === null) return;

        await updateSettingHandler({
            forgetAfter: value
        });
    }, 1000);

    // useDebounceCallback(criticalSettingVerification, async (value) => {
    //     if(criticalSettingVerification == data?.criticalSettingVerification) return;

    //     await updateSettingHandler({
    //         criticalSettingVerification: value
    //     });
    // }, 1000);

    return (
        <>
            <SEO title="Security Verification" />
            <div>
                <div>
                    <h1 className="font-semibold text-xl">
                        Security Verification
                    </h1>
                    <div className="mt-3">
                        <p className="text-sm text-neutral-400">
                            Manage how Odiano protects your account and verifies your identity to help keep your account secure.
                        </p>
                    </div>
                </div>
                {
                    isPending ?
                        <SettingsSkelatonLoading />
                        :
                        <div className="mt-5 sm:max-w-[90%] lg:max-w-[80%]">
                            <div className="space-y-3">
                                {/* remember this device */}
                                <div className="">
                                    <div>
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-lg sm:text-base">
                                                Remember this devices
                                            </h3>
                                            <PillSwitch checked={rememberMe ?? true} onToggle={handleRememberMeToggle} />
                                        </div>
                                        <p className="max-w-[70%] text-sm text-neutral-400">
                                            Skip additional identity verification on this device when signing in again.
                                        </p>
                                    </div>
                                </div>
                                {/* forget after */}
                                <div className={rememberMe ? "" : "cursor-not-allowed"}>
                                    <div className="flex items-center justify-between">
                                        <div className="">
                                            <h3 className={`text-base ${rememberMe ? "" : "text-neutral-500"}`}>
                                                Forget after
                                            </h3>
                                            <p className={`max-w-[90%] text-sm ${rememberMe ? "text-neutral-400" : "text-neutral-500"}`}>
                                                How long this device remains trusted after logout or session ends
                                            </p>
                                        </div>
                                        <div className={`relative w-32 md:w-40 lg:w-28 ${!rememberMe && "pointer-events-none"}`}>
                                            <button
                                                type="button"
                                                onClick={() => setIsOpen(prev => !prev)}
                                                className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-sm cursor-pointer transition ${rememberMe ? "border-neutral-700 bg-neutral-900 text-white hover:bg-neutral-800" : "border-neutral-800 bg-neutral-950 text-neutral-400 hover:bg-neutral-800"}`}
                                            >
                                                {selected?.label}
                                                <ChevronDown
                                                    size={16}
                                                    className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
                                                />
                                            </button>

                                            {isOpen && (
                                                <div className="absolute right-0 z-50 mt-2 w-full overflow-hidden rounded-lg border border-neutral-700 bg-neutral-900 p-1 shadow-lg">
                                                    {durations.map(item => (
                                                        <button
                                                            key={item.value}
                                                            type="button"
                                                            onClick={() => {
                                                                setForgetAfter(item.value);
                                                                setIsOpen(false);
                                                            }}
                                                            className="flex w-full items-center justify-between rounded-md px-3 py-2 text-sm text-neutral-300 hover:bg-neutral-800 hover:text-white transition cursor-pointer"
                                                        >
                                                            {item.label}
                                                            {forgetAfter === item.value && (
                                                                <Check size={14} className="text-white" />
                                                            )}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                </div>
                            </div>

                            <div className="space-y-3 mt-8">
                                {/* verify for critical settings */}
                                {/* <div className="">
                                    <div>
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-base">
                                                Verify before changing critical settings
                                            </h3>
                                            <PillSwitch checked={criticalSettingVerification} onToggle={handleCriticalSettingVerificationToggle} />
                                        </div>
                                        <p className="max-w-[70%] text-sm text-neutral-400">
                                            Require identity verification before modifying sensitive account settings.
                                        </p>
                                    </div>
                                </div> */}
                            </div>
                        </div>
                }
            </div>
        </>
    )
}

function SettingsSkelatonLoading() {
    return (
        <div className="mt-5 max-w-[80%] ">
            <div className="space-y-3">
                {/* remember this device */}
                <div className="">
                    <div>
                        <div className="flex items-center justify-between">
                            <div className="w-20 h-4 bg-neutral-800 rounded animate-pulse"></div>
                            <div className="w-9 h-4.5 rounded-full bg-neutral-800 animate-pulse"></div>
                        </div>
                        <div className="w-[70%] h-3 mt-1 bg-neutral-800 rounded animate-pulse"></div>
                    </div>
                </div>
                {/* forget after */}
                <div className="">
                    <div className="flex items-center justify-between">
                        <div className="">
                            <div className="w-12 h-4 bg-neutral-800 rounded animate-pulse"></div>
                            <div className="w-32 h-3 bg-neutral-800 rounded animate-pulse mt-1"></div>
                        </div>
                        <div className="w-28 h-8 bg-neutral-800 rounded animate-pulse"></div>
                    </div>
                </div>
            </div>

            <div className="space-y-3 mt-8">
                {/* verify for critical settings */}
                <div className="">
                    <div>
                        <div className="flex items-center justify-between">
                            <div className="w-20 h-4 bg-neutral-800 rounded animate-pulse"></div>
                            <div className="w-9 h-4.5 rounded-full bg-neutral-800 animate-pulse"></div>
                        </div>
                        <div className="w-[70%] h-3 mt-1 bg-neutral-800 rounded animate-pulse"></div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default SecurityVerification;