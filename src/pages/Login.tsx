import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/store/AppContext";
import { PageHeader } from "@/components/PageHeader";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import MicrosoftSignInButton from "@/components/MicrosoftSignInButton";
import ThemeToggle from "@/components/ThemeToggle";
import { GOOGLE_CLIENT_ID, MICROSOFT_CLIENT_ID } from "@/config";

export default function Login() {
  const navigate = useNavigate();
  const { user, loginUser } = useApp();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");

  useEffect(() => {
    if (user) {
      navigate("/welcome", { replace: true });
    }
  }, [navigate, user]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    loginUser({ name: name.trim(), email: email.trim() || undefined });
    navigate("/welcome", { replace: true });
  };

  const handleGoogleLogin = (payload: {
    name: string;
    email: string;
    picture?: string;
    googleId: string;
    googleToken: string;
  }) => {
    loginUser({
      name: payload.name,
      email: payload.email,
      picture: payload.picture,
      googleId: payload.googleId,
      googleToken: payload.googleToken,
    });
    navigate("/welcome", { replace: true });
  };

  const handleMicrosoftLogin = (payload: {
    name: string;
    email: string;
    picture?: string;
    microsoftId: string;
    microsoftToken: string;
  }) => {
    loginUser({
      name: payload.name,
      email: payload.email,
      picture: payload.picture,
      microsoftId: payload.microsoftId,
      microsoftToken: payload.microsoftToken,
    });
    navigate("/welcome", { replace: true });
  };

  return (
    <div className="min-h-screen bg-background">
      <PageHeader title="Iniciar sesión" subtitle="Registra tu usuario para guardar cambios" backTo="/" />
      <div className="p-4 max-w-2xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <PageHeader title="Iniciar sesión" subtitle="Registra tu usuario para guardar cambios" backTo="/" />
          <ThemeToggle />
        </div>
        <div className="bg-card border border-border rounded-3xl p-8 shadow-sm">
          <h2 className="text-2xl font-bold text-primary font-mono mb-2">Bienvenido</h2>
          <p className="text-sm text-muted-foreground mb-6">Selecciona el método de acceso que prefieras.</p>

          <div className="space-y-4">
            <div className="rounded-3xl border border-border bg-background p-6">
              <p className="mb-4 text-sm text-muted-foreground">Iniciar sesión con Google</p>
              <GoogleSignInButton onLogin={handleGoogleLogin} />
              {!GOOGLE_CLIENT_ID ? (
                <p className="mt-4 text-sm text-muted-foreground">Configura tu cliente de Google en <span className="font-mono">VITE_GOOGLE_CLIENT_ID</span> para usar este botón.</p>
              ) : null}
            </div>

            <div className="rounded-3xl border border-border bg-background p-6">
              <p className="mb-4 text-sm text-muted-foreground">Iniciar sesión con Microsoft</p>
              <MicrosoftSignInButton onLogin={handleMicrosoftLogin} />
              {!MICROSOFT_CLIENT_ID ? (
                <p className="mt-4 text-sm text-muted-foreground">Configura tu cliente de Microsoft en <span className="font-mono">VITE_MICROSOFT_CLIENT_ID</span> para usar este botón.</p>
              ) : null}
            </div>

            <div className="rounded-3xl border border-border bg-background p-6">
              <p className="mb-4 text-sm text-muted-foreground">O ingresa tus datos manualmente</p>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label className="block text-sm text-muted-foreground">Nombre</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Juan Pérez"
                    className="w-full p-4 bg-input border border-border rounded-xl text-foreground font-mono"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm text-muted-foreground">Email (opcional)</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ejemplo@empresa.com"
                    className="w-full p-4 bg-input border border-border rounded-xl text-foreground font-mono"
                  />
                </div>
                <button type="submit" className="w-full p-4 bg-primary text-primary-foreground rounded-3xl font-bold font-mono text-lg hover:bg-primary/90 transition-colors">
                  INGRESAR
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
