import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, LockKeyhole, Mail, UserRound } from "lucide-react";
import { API_BASE_URL } from "@/config";
import { useApp } from "@/store/AppContext";
import { PageHeader } from "@/components/PageHeader";
import ThemeToggle from "@/components/ThemeToggle";

export default function Login() {
  const navigate = useNavigate();
  const { user, registerUser, loginWithCredentials, getPendingVerificationCode, confirmUserRegistration } = useApp();
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [isVerificationMode, setIsVerificationMode] = useState(false);
  const [firstName, setFirstName] = useState(user?.firstName ?? "");
  const [lastName, setLastName] = useState(user?.lastName ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [verificationHint, setVerificationHint] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      navigate("/welcome", { replace: true });
    }
  }, [navigate, user]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const trimmedFirstName = firstName.trim();
    const trimmedLastName = lastName.trim();
    const trimmedEmail = email.trim();

    if (isVerificationMode) {
      if (!trimmedEmail) {
        setFormError("Ingresa tu correo electrónico.");
        return;
      }

      if (!verificationCode.trim()) {
        setFormError("Ingresa el código de verificación enviado a tu correo.");
        return;
      }

      const confirmed = confirmUserRegistration(trimmedEmail, verificationCode);
      if (!confirmed) {
        setFormError("El código de verificación es incorrecto o ya expiró.");
        return;
      }

      setIsVerificationMode(false);
      setIsRegisterMode(false);
      setPassword("");
      setConfirmPassword("");
      setVerificationCode("");
      setVerificationHint(null);
      setFormError("Cuenta verificada correctamente. Ahora puedes iniciar sesión.");
      return;
    }

    if (isRegisterMode) {
      if (!trimmedFirstName || !trimmedLastName) {
        setFormError("Ingresa tu nombre y apellido completos.");
        return;
      }

      if (!trimmedEmail) {
        setFormError("Ingresa un correo electrónico válido para registrarte.");
        return;
      }

      if (!password || password.length < 6) {
        setFormError("La contraseña debe tener al menos 6 caracteres.");
        return;
      }

      if (password !== confirmPassword) {
        setFormError("Las contraseñas no coinciden.");
        return;
      }

      const result = registerUser({
        firstName: trimmedFirstName,
        lastName: trimmedLastName,
        email: trimmedEmail,
        password,
      });

      if (!result.ok) {
        setFormError(result.error ?? "No se pudo crear la cuenta.");
        return;
      }

      const verificationCodeForEmail = getPendingVerificationCode(trimmedEmail);
      const code = verificationCodeForEmail ?? "";

      try {
        const response = await fetch(`${API_BASE_URL}/api/email/send`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: trimmedEmail,
            subject: "Confirma tu cuenta en Field Ease Forms",
            text: `Gracias por registrarte. Tu código de verificación es: ${code || "error"}.\n\nIngresalo en la app para activar tu cuenta.`,
          }),
        });

        if (!response.ok) {
          const payload = await response.json().catch(() => ({}));
          const fallbackMessage = code ? `No se pudo enviar el correo automáticamente. Tu código de verificación es ${code}.` : "No se pudo enviar el correo automáticamente. Revisa la configuración SMTP.";
          setVerificationHint(fallbackMessage);
          setFormError(fallbackMessage);
        } else {
          setVerificationHint(`Te enviamos un correo de confirmación a ${trimmedEmail}.`);
          setFormError("Te enviamos un código de verificación. Ingresalo para activar tu cuenta.");
        }
      } catch {
        const fallbackMessage = code ? `No se pudo enviar el correo automáticamente. Tu código de verificación es ${code}.` : "No se pudo enviar el correo automáticamente. Revisa la configuración SMTP.";
        setVerificationHint(fallbackMessage);
        setFormError(fallbackMessage);
      }

      setIsVerificationMode(true);
      return;
    }

    if (!trimmedEmail) {
      setFormError("Ingresa tu correo electrónico.");
      return;
    }

    if (!password) {
      setFormError("Ingresa tu contraseña.");
      return;
    }

    const isAuthenticated = loginWithCredentials(trimmedEmail, password);
    if (!isAuthenticated) {
      setFormError("Correo o contraseña incorrectos, o tu cuenta aún no fue verificada.");
      return;
    }

    navigate("/welcome", { replace: true });
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.16),transparent_35%),linear-gradient(135deg,rgba(15,23,42,0.96),rgba(15,23,42,0.86))] text-foreground">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="overflow-hidden rounded-[2rem] border border-border/80 bg-card/80 shadow-[0_30px_80px_rgba(15,23,42,0.28)] backdrop-blur-sm">
          <div className="grid lg:grid-cols-[1.1fr_0.9fr]">
            <div className="relative overflow-hidden bg-gradient-to-br from-primary/20 via-primary/10 to-transparent p-6 sm:p-8 lg:p-10">
              <div className="absolute -right-16 -top-12 h-40 w-40 rounded-full bg-primary/20 blur-3xl" />
              <div className="absolute -bottom-12 left-8 h-32 w-32 rounded-full bg-secondary/20 blur-3xl" />

              <div className="relative z-10 flex h-full flex-col justify-between gap-8">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.32em] text-primary/80">Field Ease</p>
                    <h1 className="mt-3 text-3xl font-black tracking-tight text-foreground font-mono">Forms</h1>
                  </div>
                  <ThemeToggle />
                </div>

                <div className="space-y-5">
                  <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Acá gestionás todo
                  </div>

                  <div>
                    <h2 className="text-3xl font-black leading-tight text-foreground font-mono sm:text-4xl">
                      {isRegisterMode ? "Creá tu cuenta" : "Bienvenido de nuevo"}
                    </h2>
                    <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
                      {isRegisterMode
                        ? "Completá tus datos y empezá a administrar preventivos, equipos y organizaciones desde un solo lugar."
                        : "Ingresá con tu correo y contraseña para continuar donde dejaste tu trabajo."}
                    </p>
                  </div>
                </div>

                <div className="grid gap-3">
                  {[
                    "Organizaciones y equipos",
                    "Preventivos y registros",
                    "Acceso seguro con tu cuenta",
                  ].map((item) => (
                    <div key={item} className="flex items-center gap-3 rounded-2xl border border-border/60 bg-background/40 p-3 backdrop-blur-sm">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <CheckCircle2 className="h-4 w-4" />
                      </span>
                      <span className="text-sm text-foreground/90">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8 lg:p-10">
              <div className="mb-6 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.32em] text-muted-foreground">{isRegisterMode ? "Registro" : "Acceso"}</p>
                  <PageHeader title={isRegisterMode ? "Crear cuenta" : "Iniciar sesión"} subtitle={isRegisterMode ? "Registra tus datos para acceder" : "Accede con tu email y contraseña"} backTo="/" />
                </div>
              </div>

              <div className="rounded-[1.75rem] border border-border bg-background/70 p-5 shadow-inner shadow-black/5 sm:p-6">
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {isVerificationMode
                        ? "Verifica tu cuenta"
                        : isRegisterMode
                          ? "Completa tus datos"
                          : "Ingresa tus credenciales"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegisterMode((current) => !current);
                      setIsVerificationMode(false);
                      setFormError(null);
                      setPassword("");
                      setConfirmPassword("");
                      setVerificationCode("");
                    }}
                    className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/5"
                  >
                    {isVerificationMode ? "Volver" : isRegisterMode ? "Ya tengo cuenta" : "Crear cuenta"}
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="grid gap-4">
                  {isVerificationMode ? (
                    <div className="space-y-2">
                      <label className="block text-sm text-muted-foreground">Código de verificación</label>
                      <div className="flex items-center gap-3 rounded-2xl border border-border bg-input px-3 py-3 focus-within:border-primary/70 focus-within:ring-2 focus-within:ring-primary/15">
                        <LockKeyhole className="h-4 w-4 text-muted-foreground" />
                        <input
                          value={verificationCode}
                          onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                          placeholder="123456"
                          inputMode="numeric"
                          className="w-full border-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/80"
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {verificationHint ?? `Código enviado a ${email || "tu correo"}.`}
                      </p>
                    </div>
                  ) : null}

                  {!isVerificationMode && isRegisterMode ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <label className="block text-sm text-muted-foreground">Nombre</label>
                        <div className="flex items-center gap-3 rounded-2xl border border-border bg-input px-3 py-3 focus-within:border-primary/70 focus-within:ring-2 focus-within:ring-primary/15">
                          <UserRound className="h-4 w-4 text-muted-foreground" />
                          <input
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            placeholder="Ej. Juan"
                            className="w-full border-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/80"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-sm text-muted-foreground">Apellido</label>
                        <div className="flex items-center gap-3 rounded-2xl border border-border bg-input px-3 py-3 focus-within:border-primary/70 focus-within:ring-2 focus-within:ring-primary/15">
                          <UserRound className="h-4 w-4 text-muted-foreground" />
                          <input
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            placeholder="Ej. Pérez"
                            className="w-full border-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/80"
                          />
                        </div>
                      </div>
                    </div>
                  ) : null}

                  <div className="space-y-2">
                    <label className="block text-sm text-muted-foreground">Correo electrónico</label>
                    <div className="flex items-center gap-3 rounded-2xl border border-border bg-input px-3 py-3 focus-within:border-primary/70 focus-within:ring-2 focus-within:ring-primary/15">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="ejemplo@empresa.com"
                        className="w-full border-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/80"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm text-muted-foreground">Contraseña</label>
                    <div className="flex items-center gap-3 rounded-2xl border border-border bg-input px-3 py-3 focus-within:border-primary/70 focus-within:ring-2 focus-within:ring-primary/15">
                      <LockKeyhole className="h-4 w-4 text-muted-foreground" />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={isRegisterMode ? "Mínimo 6 caracteres" : "Tu contraseña"}
                        className="w-full border-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/80"
                      />
                    </div>
                  </div>

                  {isRegisterMode && !isVerificationMode ? (
                    <div className="space-y-2">
                      <label className="block text-sm text-muted-foreground">Confirmar contraseña</label>
                      <div className="flex items-center gap-3 rounded-2xl border border-border bg-input px-3 py-3 focus-within:border-primary/70 focus-within:ring-2 focus-within:ring-primary/15">
                        <LockKeyhole className="h-4 w-4 text-muted-foreground" />
                        <input
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Repite la contraseña"
                          className="w-full border-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/80"
                        />
                      </div>
                    </div>
                  ) : null}

                  {formError ? (
                    <div className={`rounded-2xl border px-3 py-2 text-sm ${formError.includes("correctamente") ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600" : "border-destructive/30 bg-destructive/5 text-destructive"}`}>
                      {formError}
                    </div>
                  ) : null}

                  <button
                    type="submit"
                    className="mt-2 inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-base font-bold text-primary-foreground transition-all hover:-translate-y-0.5 hover:bg-primary/90"
                  >
                    {isVerificationMode ? "Confirmar código" : isRegisterMode ? "Crear cuenta" : "Ingresar"}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
