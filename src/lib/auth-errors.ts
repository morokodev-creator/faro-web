/**
 * Translates raw Supabase Auth / network errors into clear, human Spanish messages.
 */
export function getFriendlyAuthError(rawMessage?: string | null): string {
  const msg = (rawMessage || "").toLowerCase();

  if (
    msg.includes("invalid login credentials") ||
    msg.includes("invalid_credentials")
  ) {
    return "Contraseña incorrecta o correo no registrado. Verifica tus datos e intenta nuevamente.";
  }

  if (msg.includes("email not confirmed")) {
    return "Tu correo aún no está confirmado. Revisa tu bandeja de entrada o carpeta de spam.";
  }

  if (
    msg.includes("failed to fetch") ||
    msg.includes("networkerror") ||
    msg.includes("load failed") ||
    msg.includes("fetch failed")
  ) {
    return "No pudimos conectarnos en este momento. Revisa tu conexión a internet e intenta de nuevo.";
  }

  if (
    msg.includes("user already registered") ||
    msg.includes("already been registered") ||
    msg.includes("email_exists")
  ) {
    return "Este correo ya tiene una cuenta en FARO. Inicia sesión o recupera tu contraseña.";
  }

  if (
    msg.includes("password should be at least") ||
    msg.includes("weak_password")
  ) {
    return "Tu contraseña debe tener al menos 6 caracteres.";
  }

  if (
    msg.includes("rate limit") ||
    msg.includes("too many requests") ||
    msg.includes("for security purposes")
  ) {
    return "Hiciste varios intentos seguidos. Espera un minuto y vuelve a intentarlo.";
  }

  if (
    msg.includes("new password should be different") ||
    msg.includes("same_password")
  ) {
    return "La nueva contraseña debe ser diferente a tu contraseña anterior.";
  }

  if (msg.includes("expired") || msg.includes("invalid token") || msg.includes("otp")) {
    return "El enlace de recuperación expiró o ya fue utilizado. Solicita uno nuevo.";
  }

  if (msg.includes("invalid email") || msg.includes("unable to validate email")) {
    return "Ingresa un correo electrónico válido.";
  }

  return "No pudimos completar tu solicitud en este momento. Intenta nuevamente.";
}
