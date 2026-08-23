import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/store/AppContext";
import ThemeToggle from "@/components/ThemeToggle";
import { Battery, Clock, Cog, Settings, Zap, Plus, X, FileText } from "lucide-react";

const fixedModules = [
  { id: "batteries", name: "Baterías", icon: Battery, path: "/batteries", color: "from-primary/20 to-primary/5" },
  { id: "autonomy", name: "Ensayo de Autonomía", icon: Clock, path: "/autonomy", color: "from-info/20 to-info/5" },
  { id: "motors", name: "Motores", icon: Zap, path: "/motors", color: "from-accent/20 to-accent/5" },
  { id: "existing-preventive", name: "Editar preventivo existente", icon: FileText, path: "/preventives", color: "from-emerald/20 to-emerald/5" },
];

export default function Home() {
  const navigate = useNavigate();
  const { templates, user, currentOrganizationId, organizations } = useApp();
  const [showHint, setShowHint] = useState(true);
  const currentOrgName = organizations.find((org) => org.id === currentOrganizationId)?.name;
  const visibleTemplates = templates.filter((template) => {
    const matchesOrganization = !currentOrganizationId || template.organizationId === currentOrganizationId || (!template.organizationId && !currentOrganizationId);
    return !template.isHidden && matchesOrganization;
  });

  useEffect(() => {
    if (!user) {
      navigate("/login", { replace: true });
    }
  }, [navigate, user]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="p-4 border-b border-border bg-card">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-primary retro-title tracking-widest">
              ⚡ PREVENTIVOS
            </h1>
            <p className="text-sm text-muted-foreground">
              Hola, {user?.name ?? "Usuario"}. {currentOrgName ? `Trabajando en ${currentOrgName}.` : "Selecciona un módulo o un preventivo guardado."}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <button
              onClick={() => navigate("/admin")}
              className="p-4 rounded-lg bg-secondary hover:bg-secondary/80 transition-colors industrial-border"
            >
              <Settings className="w-7 h-7 text-primary" />
            </button>
          </div>
        </div>
      </div>

      <div className="p-4 pb-28">
        <div className="rounded-3xl border border-secondary/20 bg-secondary/10 p-4 text-sm text-muted-foreground">
          Si no está el preventivo que buscas, toca el botón <strong>Crear preventivo</strong> y genera uno nuevo.
        </div>
      </div>
      <div className="p-4 pb-28">
        {showHint && (
          <div className="relative rounded-[2rem] border border-primary/30 bg-primary/10 p-6 text-sm text-primary shadow-lg">
            <div className="flex items-start gap-4">
              <div className="rounded-full bg-primary/20 p-3 text-primary">
                <Zap className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-lg">¿No encuentras el preventivo?</p>
                <p className="mt-2 text-sm text-primary/90">
                  Toca <strong>Crear preventivo</strong> para generar uno nuevo y guardarlo en tu tablero.
                </p>
              </div>
              <button
                onClick={() => setShowHint(false)}
                className="rounded-full p-2 text-primary hover:bg-primary/20"
                aria-label="Cerrar aviso"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Module Grid */}
      <div className="p-4 pb-28 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fixedModules.map((mod) => (
          <button
            key={mod.id}
            onClick={() => navigate(mod.path)}
            className={`flex flex-col items-center justify-center gap-3 p-8 rounded-lg bg-gradient-to-br ${mod.color} border-2 border-border hover:border-primary/50 transition-all industrial-glow active:scale-95`}
          >
            <mod.icon className="w-12 h-12 text-primary" />
            <span className="text-lg font-bold text-foreground font-mono text-center uppercase tracking-wide">
              {mod.name}
            </span>
          </button>
        ))}

        <button
          onClick={() => navigate("/admin/new-preventive")}
          className="flex flex-col items-center justify-center gap-3 p-8 rounded-lg bg-gradient-to-br from-warning/20 to-warning/5 border-2 border-border hover:border-warning/50 transition-all industrial-glow active:scale-95"
        >
          <Plus className="w-12 h-12 text-warning" />
          <span className="text-lg font-bold text-foreground font-mono text-center uppercase tracking-wide">
            Crear preventivo
          </span>
        </button>

        {/* Dynamic preventive modules */}
        {visibleTemplates.map((t) => (
          <button
            key={t.id}
            onClick={() => navigate(`/preventive/${t.id}`)}
            className="flex flex-col items-center justify-center gap-3 p-8 rounded-lg bg-gradient-to-br from-warning/20 to-warning/5 border-2 border-border hover:border-warning/50 transition-all industrial-glow active:scale-95"
          >
            <Cog className="w-12 h-12 text-warning" />
            <span className="text-lg font-bold text-foreground font-mono text-center uppercase tracking-wide">
              {t.name}
            </span>
          </button>
        ))}
      </div>

      {/* Status bar */}
      <div className="fixed bottom-0 left-0 right-0 p-3 bg-card border-t border-border flex items-center justify-between text-xs text-muted-foreground font-mono">
        <span>USUARIO: {user?.name ?? "Anónimo"}</span>
        <button className="px-3 py-2 bg-secondary rounded text-foreground hover:bg-secondary/80">
          SYNC ↑
        </button>
      </div>
    </div>
  );
}
