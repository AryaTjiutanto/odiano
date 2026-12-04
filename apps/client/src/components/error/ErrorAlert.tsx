import { Info } from "lucide-react"
import type { ErrorData } from "../../types/error.type"
import { ERROR_RESPONSE_CODE } from "@odiano/shared";
import TooManyRequestCountDown from "../counter/TooManyRequestCountDown";

type Props = {
    error: ErrorData
}

const ErrorAlert = ({ error }: Props) => {
    return (
        <div className="text-red-500 bg-red-500/30 selection:bg-white/80 w-full py-3 rounded-lg px-4 flex items-center mt-3 text-[13px] space-x-2">
            <Info className="w-4" />
            <p className="flex-1">
                {error.message}
                {(error.code == ERROR_RESPONSE_CODE.tooManyRequests && error.timeLeftMs) &&
                    <>
                        <span>
                            . {" "}
                        </span>
                        <TooManyRequestCountDown timeLeftMs={error.timeLeftMs} />
                    </>
                }
            </p>
        </div>
    )
}

export default ErrorAlert;