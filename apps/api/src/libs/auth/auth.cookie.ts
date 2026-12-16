import { CookieOptions } from "express";
import { generateCookieOptions } from "../../utils/cookieOptions.js";
import { ONE_DAY_MS } from "../../consts/time.const.js";

export const authCookieOptions = () : CookieOptions => generateCookieOptions(ONE_DAY_MS * 30, true);