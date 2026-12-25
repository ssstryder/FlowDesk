import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

/** Picks the first language from the saved choice or the browser, then redirects "/" to it. */
export default createMiddleware(routing);

export const config = { matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"] };
