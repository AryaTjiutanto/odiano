
import { useState } from "react";
import connectLogo from "../../assets/img/logo/odiano.svg";
import CustomOTPInput from "../../components/input/CustomOTPInput";
import { useAppSelector } from "../../hooks/useRedux";
import { getApiError } from "../../helpers/errors/apiError.helper";
import DotsLoader from "../../components/loader/DotsLoader";
import { notify } from "../../helpers/notification/notify.helper";
import SEO from "../../components/seo/SEO";
import type { ErrorData } from "../../types/error.type";
import ErrorAlert from "../../components/error/ErrorAlert";
import { useNavigate } from "react-router-dom";

type Props = {
    shortDescription?: string,
    verificationService: (value: string) => Promise<void>,
    resendService: () => Promise<void>,
    navigateTo? : string,
}

const OtpVerification = ({ shortDescription, verificationService, resendService, navigateTo }: Props) => {
    const userData = useAppSelector((state) => state.auth.user);
    const [isResending, setIsResending] = useState<boolean>(false);
    const [errorData, setErrorData] = useState<ErrorData | null>(null);
    const navigate = useNavigate();

    const handleResendOTP = async () => {
        if (isResending) return;

        try {
            setIsResending(true);

            await resendService();

            setErrorData(null);
            notify.info({ title: "OTP sent", description: "Please check your email for the OTP." });
        } catch (err: unknown) {
            setErrorData(getApiError(err));
        } finally {
            setIsResending(false);
        }
    }

    // verify otp
    const [isLoading, setIsloading] = useState<boolean>(false);

    const handleVerifyOTP = async (value: string) => {
        if (value.length < 6 || isLoading) return;

        setIsloading(true);

        try {
            setErrorData(null);
            await verificationService(value);

            if(navigateTo) {
                return navigate("/onboarding");
            }
        } catch (err: unknown) {
            setErrorData(getApiError(err));
        } finally {
            setIsloading(false);
        }
    }

    // handle otp input
    const [otp, setOTP] = useState<string>("");

    const handleOTPChange = (value: string) => {
        if (value.length <= 6) {
            setOTP(value);
        }

        if (value.length === 6) {
            handleVerifyOTP(value);
        }
    }

    return (
        <>
            <SEO title="Verify" />

            <div className="w-screen h-screen grid place-content-center p-7 sm:p-0">
                <div className="flex flex-col items-center justify-center text-center">
                    <img src={connectLogo} />
                    <h1 className="mt-7 text-3xl font-bold">Please Check your email</h1>

                    <p className="text-base mt-3 text-neutral-400">
                        {
                            shortDescription ?
                                shortDescription :
                                <>
                                    We have sent an OTP to <b className="text-neutral-200">{userData?.email}</b>
                                </>
                        }
                    </p>

                    {
                        errorData &&
                        <ErrorAlert error={errorData} />
                    }

                    <div className="mt-4">
                        <CustomOTPInput isLoading={(isLoading || isResending)} setValue={handleOTPChange} value={otp} />
                    </div>

                    <button className={`w-full h-11 duration-200 rounded mt-6 border ${(otp.length < 6 && !isLoading) ? "text-neutral-400 cursor-not-allowed bg-neutral-700 border-neutral-700" : "bg-sky-500 text-neutral-50 border-sky-500 hover:bg-transparent cursor-pointer"} ${(isLoading || isResending) && "pointer-events-none"} grid place-content-center`} disabled={isLoading} onClick={() => handleVerifyOTP(otp)}>
                        {
                            (isLoading || isResending) ?
                                <DotsLoader />
                                :
                                "Verify"
                        }
                    </button>

                    <div className="mt-3">
                        Didn't receive an email ? <button className="font-semibold underline hover:text-sky-500 duration-100 cursor-pointer" onClick={() => handleResendOTP()}>Resend</button>
                    </div>
                </div>
            </div>
        </>
    )
}

export default OtpVerification;