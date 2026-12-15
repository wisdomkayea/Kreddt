type AuthAction =
  | "sign-in"
  | "sign-up"
  | "password-reset"
  | "update-password";

type AuthErrorLike = {
  message?: string;
  code?: string;
};

const ACTION_FALLBACKS: Record<AuthAction, string> = {
  "sign-in": "Could not sign you in. Please try again.",
  "sign-up": "Could not create your account. Please try again.",
  "password-reset": "Could not send password reset instructions. Please try again.",
  "update-password": "Could not update your password. Please try again.",
};

export function getAuthErrorMessage(
  error: AuthErrorLike,
  action: AuthAction,
) {
  const message = `${error.code ?? ""} ${error.message ?? ""}`.toLowerCase();

  if (message.includes("invalid login credentials")) {
    return "The email or password is incorrect.";
  }
  if (message.includes("email not confirmed")) {
    return "Please verify your email address before signing in.";
  }
  if (
    message.includes("user already registered") ||
    message.includes("already been registered")
  ) {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (
    message.includes("password") &&
    (message.includes("weak") || message.includes("at least"))
  ) {
    return "Choose a stronger password with at least 8 characters.";
  }
  if (
    message.includes("rate limit") ||
    message.includes("over_email_send_rate_limit")
  ) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (
    message.includes("network") ||
    message.includes("fetch") ||
    message.includes("timeout")
  ) {
    return "Could not reach the authentication service. Check your connection and try again.";
  }

  return ACTION_FALLBACKS[action];
}
