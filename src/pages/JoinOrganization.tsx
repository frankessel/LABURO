import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/store/AppContext";
import { PageHeader } from "@/components/PageHeader";
import { parseInviteInput } from "@/utils/inviteUtils";
import { AlertCircle, CheckCircle } from "lucide-react";

export default function JoinOrganization() {
  const navigate = useNavigate();
  const { joinOrganization } = useApp();
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!input.trim()) {
      setError("Ingresa un código, nombre o enlace de invitación.");
      return;
    }

    setLoading(true);
    try {
      const normalizedInput = parseInviteInput(input);
      const joined = joinOrganization(normalizedInput);
      
      if (joined) {
        setSuccess(true);
        setInput("");
        setTimeout(() => {
          navigate("/organizations/list", { replace: true });
        }, 2000);
      } else {
        setError("No se encontró la organización o ya eres miembro. Verifica el código o nombre.");
      }
    } catch (err) {
      setError("Error al intentar unirse. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <PageHeader 
        title="Unirse a Organización" 
        subtitle="Ingresa el código, nombre o usa el enlace de invitación" 
        backTo="/welcome" 
      />
      
      <div className="p-4 max-w-2xl mx-auto space-y-6">
        <div className="bg-card border border-border rounded-3xl p-8 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
                <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            {success && (
              <div className="flex items-start gap-3 rounded-2xl border border-green-500/30 bg-green-500/5 p-4">
                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-green-600">¡Solicitud enviada! El administrador la revisará pronto.</p>
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-sm font-medium text-muted-foreground">
                Código, nombre o URL de invitación *
              </label>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ej. ABC12345, Mi Equipo o https://.../join?code=ABC12345"
                className="w-full p-4 bg-input border border-border rounded-xl text-foreground font-mono text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                disabled={success}
              />
              <p className="text-xs text-muted-foreground">
                El administrador te proporcionará el código, el nombre o un enlace de invitación válido
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="submit"
                disabled={loading || success}
                className="w-full p-4 bg-primary text-primary-foreground rounded-3xl font-bold font-mono text-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Procesando..." : success ? "Solicitud enviada" : "Enviar solicitud"}
              </button>
              <button
                type="button"
                onClick={() => navigate("/welcome")}
                className="w-full p-4 bg-secondary/20 text-foreground rounded-3xl font-bold font-mono text-lg hover:bg-secondary/30 transition-colors"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>

        <div className="space-y-4">
          <div className="bg-background border border-border/50 rounded-3xl p-6 space-y-3">
            <h3 className="font-bold text-sm text-foreground">¿Cómo obtener el código?</h3>
            <p className="text-xs text-muted-foreground">
              Pide al administrador la URL, el código de invitación o el nombre exacto de la organización.
            </p>
          </div>

          <div className="bg-background border border-border/50 rounded-3xl p-6 space-y-3">
            <h3 className="font-bold text-sm text-foreground">¿Qué pasa después?</h3>
            <ul className="text-xs text-muted-foreground space-y-2 list-disc list-inside">
              <li>Tu solicitud se envía al administrador</li>
              <li>El administrador debe aprobarla</li>
              <li>Una vez aprobado, verás todos los preventivos de la org</li>
              <li>Podrás realizar y visualizar registros</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
