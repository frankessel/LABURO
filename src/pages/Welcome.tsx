import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/store/AppContext";
import { PageHeader } from "@/components/PageHeader";
import ThemeToggle from "@/components/ThemeToggle";
import { Building2, UserPlus, Folders } from "lucide-react";

export default function Welcome() {
  const navigate = useNavigate();
  const { user, logoutUser } = useApp();

  useEffect(() => {
    if (!user) {
      navigate("/login", { replace: true });
    }
  }, [navigate, user]);

  return (
    <div className="min-h-screen bg-background">
      <div className="p-4 max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <PageHeader title="Bienvenido" subtitle={user ? `Hola, ${user.name}` : undefined} backTo="/login" />
          <ThemeToggle />
        </div>
        <div className="bg-gradient-to-br from-primary/10 to-secondary/10 border border-border rounded-[2rem] p-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-muted-foreground">Sistema de organizaciones</p>
              <h2 className="text-3xl font-bold text-foreground font-mono mt-3">Gestiona tus equipos</h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground max-w-2xl">Crea organizaciones, invita miembros y realiza preventivos colaborativos. Los administradores aprueban solicitudes y controlan permisos.</p>
              <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
                {user?.googleToken || user?.microsoftToken
                  ? "Sincronización remota activa: tus datos se comparten entre dispositivos." 
                  : "Inicia sesión con Google o Microsoft para sincronizar preventivos entre dispositivos."}
              </p>
            </div>
            <button
              onClick={logoutUser}
              className="self-start rounded-3xl border border-border px-4 py-3 text-sm font-bold uppercase tracking-[0.2em] text-destructive hover:bg-destructive/10 transition-colors"
            >
              Cerrar sesión
            </button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <button
            onClick={() => navigate("/organizations/create")}
            className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-8 text-left hover:border-primary/60 transition-all hover:bg-card/80"
          >
            <span className="inline-flex items-center justify-center rounded-2xl bg-primary/10 w-12 h-12 text-primary">
              <Building2 className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-xl font-bold text-foreground font-mono">Crear organización</h3>
              <p className="mt-2 text-sm text-muted-foreground">Crea una nueva organización y sé el administrador.</p>
            </div>
          </button>

          <button
            onClick={() => navigate("/organizations/join")}
            className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-8 text-left hover:border-primary/60 transition-all hover:bg-card/80"
          >
            <span className="inline-flex items-center justify-center rounded-2xl bg-secondary/10 w-12 h-12 text-secondary">
              <UserPlus className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-xl font-bold text-foreground font-mono">Unirse a organización</h3>
              <p className="mt-2 text-sm text-muted-foreground">Únete a una organización existente por código o nombre.</p>
            </div>
          </button>

          <button
            onClick={() => navigate("/organizations/list")}
            className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-8 text-left hover:border-primary/60 transition-all hover:bg-card/80"
          >
            <span className="inline-flex items-center justify-center rounded-2xl bg-accent/10 w-12 h-12 text-accent">
              <Folders className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-xl font-bold text-foreground font-mono">Mis organizaciones</h3>
              <p className="mt-2 text-sm text-muted-foreground">Ver y administrar tus organizaciones.</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
