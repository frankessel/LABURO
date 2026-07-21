import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/store/AppContext";
import { PageHeader } from "@/components/PageHeader";
import { AlertCircle } from "lucide-react";

export default function CreateOrganization() {
  const navigate = useNavigate();
  const { createOrganization } = useApp();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("El nombre de la organización es requerido.");
      return;
    }

    if (name.trim().length < 3) {
      setError("El nombre debe tener al menos 3 caracteres.");
      return;
    }

    setLoading(true);
    try {
      const newOrg = createOrganization({
        name: name.trim(),
        description: description.trim() || undefined,
        isPublic,
      });
      
      setName("");
      setDescription("");
      navigate("/organizations/list", { replace: true });
    } catch (err) {
      setError("No se pudo crear la organización. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <PageHeader title="Crear Organización" subtitle="Establece una nueva organización colaborativa" backTo="/welcome" />
      
      <div className="p-4 max-w-2xl mx-auto space-y-6">
        <div className="bg-card border border-border rounded-3xl p-8 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
                <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-sm font-medium text-muted-foreground">
                Nombre de la organización *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Equipo de Mantenimiento"
                className="w-full p-4 bg-input border border-border rounded-xl text-foreground font-mono text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
              <p className="text-xs text-muted-foreground">Mínimo 3 caracteres</p>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-muted-foreground">
                Descripción (opcional)
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe el propósito de esta organización..."
                className="w-full p-4 bg-input border border-border rounded-xl text-foreground font-mono text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent min-h-24 resize-none"
              />
            </div>

            <div className="flex items-center gap-3 p-4 rounded-2xl border border-border/50 bg-background">
              <input
                type="checkbox"
                id="isPublic"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="w-5 h-5 rounded border-border"
              />
              <label htmlFor="isPublic" className="flex-1 cursor-pointer">
                <p className="text-sm font-medium text-foreground">Organización pública</p>
                <p className="text-xs text-muted-foreground">Las personas pueden encontrarla por nombre</p>
              </label>
            </div>

            <div className="space-y-3">
              <button
                type="submit"
                disabled={loading}
                className="w-full p-4 bg-primary text-primary-foreground rounded-3xl font-bold font-mono text-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Creando..." : "Crear organización"}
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

        <div className="bg-background border border-border/50 rounded-3xl p-6 space-y-3">
          <h3 className="font-bold text-sm text-foreground">Tips:</h3>
          <ul className="text-xs text-muted-foreground space-y-2 list-disc list-inside">
            <li>Como creador, serás automáticamente administrador</li>
            <li>Puedes invitar miembros por código o enlace después</li>
            <li>Los administradores aprueban solicitudes de ingreso</li>
            <li>Los preventivos se guardan a nivel de organización</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
