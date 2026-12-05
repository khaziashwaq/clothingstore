import { auth } from "@/lib/auth/server";

const handlers = auth.handler();

/**
 * Sign-in is Google only. The pages no longer offer email and password, and these
 * endpoints are closed too, so nobody can sign up or sign in with a password by
 * calling the API directly. Sessions, sign-out and the Google flow pass through.
 * (Turning off Email in the Neon Auth console closes it at the source as well.)
 */
const EMAIL_AND_PASSWORD = /^\/api\/auth\/(sign-in\/email|sign-up\/email|sign-in\/email-otp|email-otp\/|forget-password|request-password-reset|reset-password|change-password|change-email|send-verification-email|verify-email)/;

export async function POST(...args: Parameters<typeof handlers.POST>) {
  if (EMAIL_AND_PASSWORD.test(new URL(args[0].url).pathname)) {
    return Response.json({ code: "EMAIL_SIGN_IN_DISABLED", message: "Sign in with Google." }, { status: 404 });
  }
  return handlers.POST(...args);
}

export const { GET, PUT, DELETE, PATCH } = handlers;
