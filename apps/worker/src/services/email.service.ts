import { SendOTPData } from "@odiano/queue";
import resend from "../lib/resend/resend.js";
import logger from "../lib/log/logger.js";

export const sendEmail = async (data : SendOTPData) => {
    const response = await resend.emails.send({
        from : "Support <support@aryatjiutanto.my.id>",
        to : data.email,
        subject : "Your OTP Code",
        html : data.content,
    });

    return response;
}