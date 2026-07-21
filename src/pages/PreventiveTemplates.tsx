import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/store/AppContext";
import { PageHeader } from "@/components/PageHeader";
import { Plus, Trash2, Edit3, Eye, EyeOff, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { DEFAULT_TEMPLATE_IDS, matchesTemplateOrganization } from "@/utils/templateFilters";

export default function PreventiveTemplates() {
  const navigate = useNavigate();
  const { templates, deleteTemplate, hideTemplate, showTemplate, currentOrganizationId, organizations } = useApp();

  const currentOrgName = organizations.find((org) => org.id === currentOrganizationId)?.name;
  const filteredTemplates = useMemo(
    () =>
      templates.filter((template) => matchesTemplateOrganization(template, currentOrganizationId)),
    [templates, currentOrganizationId]
  );

  const sortedTemplates = useMemo(
    () => [...filteredTemplates].sort((a, b) => a.name.localeCompare(b.name)),
    [filteredTemplates]
  );

  const handleDelete = (id: string) => {
    if (!window.confirm("¿Eliminar este preventivo? Esta acción no se puede deshacer.")) return;
    deleteTemplate(id);
    toast.success("Preventivo eliminado");
  };

  const defaultTemplates = sortedTemplates.filter((template) => DEFAULT_TEMPLATE_IDS.includes(template.id));
  const hasDefaultTemplates = defaultTemplates.length > 0;

  const handleToggleVisibility = (id: string, isHidden?: boolean) => {
    if (isHidden) {
      showTemplate(id);
      toast.success("Preventivo visible");
    } else {
      hideTemplate(id);
      toast.success("Preventivo oculto");
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <PageHeader title="Editar preventivo existente" backTo="/dashboard" />
      <div className="p-4 max-w-5xl mx-auto space-y-6">
        <div className="rounded-[2rem] border border-primary/20 bg-primary/10 p-6">
          <h2 className="text-2xl font-bold text-foreground font-mono">Preventivos disponibles</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Aquí puedes editar preventivos, ocultarlos o eliminar los que ya no necesites. {currentOrgName ? `Mostrando ${currentOrgName}.` : ""}
          </p>
          <button
            onClick={() => navigate("/admin/new-preventive")}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Crear nuevo preventivo
          </button>
        </div>

        {hasDefaultTemplates && (
          <div className="rounded-[1.5rem] border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-700 dark:text-amber-300">
            <div className="flex items-center gap-2 font-semibold">
              <Sparkles className="w-4 h-4" />
              Estos preventivos base están disponibles para tu organización. Puedes ocultarlos o eliminarlos si no los necesitas.
            </div>
          </div>
        )}

        {sortedTemplates.length === 0 ? (
          <div className="rounded-[2rem] border border-border bg-card p-8 text-center text-muted-foreground">
            No hay preventivos disponibles. Crea el primero desde el botón de arriba.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {sortedTemplates.map((template) => (
              <div key={template.id} className={`rounded-[1.5rem] border border-border bg-card p-5 ${template.isHidden ? "opacity-60" : ""}`}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm text-muted-foreground uppercase tracking-[0.2em]">Preventivo</p>
                      {template.isHidden && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-bold bg-muted text-muted-foreground">
                          Oculto
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-xl font-bold text-foreground font-mono">{template.name}</h3>
                    <p className="mt-2 text-sm text-muted-foreground">{template.blocks.length} campos</p>
                    {template.xlsCell && (
                      <p className="mt-1 text-xs text-primary">Celda XLS: {template.xlsCell}</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => navigate(`/admin/edit-preventive/${template.id}`)}
                      className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-4 py-3 text-sm font-bold text-primary hover:bg-primary/10 transition-colors"
                      title="Editar"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleToggleVisibility(template.id, template.isHidden)}
                      className={`inline-flex items-center gap-2 rounded-full px-4 py-3 text-sm font-bold transition-colors ${
                        template.isHidden
                          ? "border border-blue-500/30 bg-blue-500/5 text-blue-600 hover:bg-blue-500/10"
                          : "border border-yellow-500/30 bg-yellow-500/5 text-yellow-600 hover:bg-yellow-500/10"
                      }`}
                      title={template.isHidden ? "Mostrar" : "Ocultar"}
                    >
                      {template.isHidden ? (
                        <Eye className="w-4 h-4" />
                      ) : (
                        <EyeOff className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => handleDelete(template.id)}
                      className="inline-flex items-center gap-2 rounded-full border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-bold text-destructive hover:bg-destructive/10 transition-colors"
                      title="Eliminar"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        onClick={() => navigate("/admin/new-preventive")}
        className="fixed bottom-4 right-4 z-20 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-bold text-accent-foreground shadow-lg"
      >
        <Plus className="w-4 h-4" />
        Crear preventivo
      </button>
    </div>
  );
}
