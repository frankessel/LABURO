import { useState } from "react";
import { useParams } from "react-router-dom";
import { useApp } from "@/store/AppContext";
import { PageHeader } from "@/components/PageHeader";
import { ExportDialog } from "@/components/ExportDialog";
import { Save, Download, Eye, RotateCcw, History } from "lucide-react";
import { toast } from "sonner";
import type { PreventiveRecord } from "@/store/useAppStore";
import { buildPreventiveHistoryEntry } from "@/utils/organizationAnalytics";

function dateStamp() {
  return new Date().toISOString().slice(0, 10);
}

export default function PreventiveForm() {
  const { id } = useParams();
  const { templates, addPreventiveRecord, preventiveRecords, updatePreventiveRecord, currentOrganizationId, user } = useApp();
  const template = templates.find((t) => t.id === id);
  const [values, setValues] = useState<Record<string, any>>({});
  const [showExport, setShowExport] = useState(false);
  const [savedRecord, setSavedRecord] = useState<PreventiveRecord | null>(null);

  if (!template) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground font-mono">Preventivo no encontrado</p>
      </div>
    );
  }

  const setValue = (blockId: string, value: any) => {
    setValues((prev) => ({ ...prev, [blockId]: value }));
  };

  const handleSave = () => {
    const record: PreventiveRecord = {
      id: crypto.randomUUID(),
      templateId: template.id,
      templateName: template.name,
      values,
      createdAt: new Date().toISOString(),
      organizationId: currentOrganizationId ?? template.organizationId ?? undefined,
      ownerId: user?.name,
      history: [buildPreventiveHistoryEntry(values, undefined, user?.name || "Usuario", user?.email)],
    };
    addPreventiveRecord(record);
    setSavedRecord(record);
    toast.success("✓ Preventivo guardado");
  };

  const handleNewRecord = () => {
    setValues({});
    setSavedRecord(null);
  };

  const records = preventiveRecords.filter((r) => {
    const matchesTemplate = r.templateId === template.id;
    const matchesOrganization = !currentOrganizationId || r.organizationId === currentOrganizationId || (!r.organizationId && !currentOrganizationId);
    return matchesTemplate && matchesOrganization;
  });
  const exportData = records.map((r) => {
    const row: Record<string, any> = {
      Preventivo: r.templateName,
      Organización: currentOrganizationId ?? "Sin organización",
      Fecha: new Date(r.createdAt).toLocaleString(),
      Responsable: user?.name ?? "Usuario",
    };
    template.blocks.forEach((b) => {
      if (b.type !== "separator") row[b.name] = r.values[b.id] ?? "";
    });
    return row;
  });

  // Saved review mode
  if (savedRecord) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <PageHeader title={template.name} subtitle="Resultado" />
        <div className="p-4 space-y-4">
          <div className="bg-accent/10 border-2 border-accent/30 rounded-lg p-4 text-center">
            <p className="text-accent font-mono font-bold text-lg">✓ GUARDADO</p>
            <p className="text-xs text-muted-foreground mt-1">Revisá los datos a continuación.</p>
          </div>

          <div className="bg-card border border-border rounded-lg p-3 space-y-2">
            {template.blocks.map((block) => {
              if (block.type === "separator") {
                return (
                  <div key={block.id} className="border-t border-primary/30 pt-2 mt-2">
                    {block.name && block.name !== "───" && (
                      <h4 className="text-xs font-mono font-bold text-primary uppercase">{block.name}</h4>
                    )}
                  </div>
                );
              }
              return (
                <div key={block.id} className="flex justify-between text-sm font-mono">
                  <span className="text-muted-foreground">{block.name}:</span>
                  <span className="text-foreground">{savedRecord.values[block.id] ?? "—"}</span>
                </div>
              );
            })}
          </div>

          {savedRecord.history && savedRecord.history.length > 0 && (
            <div className="bg-card border border-border rounded-lg p-3 space-y-2">
              <div className="flex items-center gap-2 text-sm font-mono text-muted-foreground uppercase">
                <History className="w-4 h-4" />
                Historial
              </div>
              {savedRecord.history.slice(-3).reverse().map((entry) => (
                <div key={entry.id} className="rounded-lg border border-border/60 bg-background p-2 text-sm">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{entry.performedBy}</span>
                    <span>{new Date(entry.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="mt-1 text-foreground">Cambios: {entry.changedFields.length > 0 ? entry.changedFields.join(", ") : "sin cambios"}</p>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-3">
            <button onClick={handleNewRecord} className="flex-1 flex items-center justify-center gap-2 p-4 bg-primary text-primary-foreground rounded-lg font-bold text-lg active:scale-95 transition-transform">
              <RotateCcw className="w-5 h-5" />
              NUEVO REGISTRO
            </button>
            <button onClick={() => setShowExport(true)} className="p-4 bg-info text-info-foreground rounded-lg font-bold active:scale-95 transition-transform">
              <Download className="w-6 h-6" />
            </button>
          </div>
        </div>
        <ExportDialog open={showExport} onClose={() => setShowExport(false)} data={exportData} defaultFileName={`preventivo_${template.name}_${dateStamp()}`} cellMap={template.xlsCellMap} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <PageHeader title={template.name} subtitle="Carga de datos" />

      <div className="p-4">
        <div className="flex flex-wrap gap-3">
          {template.blocks.map((block) => {
            if (block.type === "separator") {
              return (
                <div key={block.id} className="w-full border-t-2 border-primary/30 pt-3 mt-1">
                  {block.name && block.name !== "───" && (
                    <h3 className="text-sm font-mono font-bold text-primary uppercase tracking-wider">{block.name}</h3>
                  )}
                </div>
              );
            }

            const widthClass = block.width === "half" ? "w-[calc(50%-6px)]" : "w-full";

            return (
              <div key={block.id} className={widthClass}>
                <label className="block text-sm text-muted-foreground mb-1 font-mono">
                  {block.name} {block.required && <span className="text-destructive">*</span>}
                </label>

                {block.type === "number" && (
                  <input type="number" step="0.01" value={values[block.id] ?? ""} onChange={(e) => setValue(block.id, e.target.value)} className="w-full p-4 bg-input border-2 border-border rounded-lg text-foreground text-lg font-mono focus:border-primary outline-none" inputMode="decimal" placeholder={block.placeholder || ""} />
                )}
                {block.type === "text" && (
                  <input type="text" value={values[block.id] ?? ""} onChange={(e) => setValue(block.id, e.target.value)} className="w-full p-4 bg-input border-2 border-border rounded-lg text-foreground font-mono focus:border-primary outline-none" placeholder={block.placeholder || ""} />
                )}
                {block.type === "checklist" && (
                  <div className="flex gap-2">
                    {["OK", "NOK", "N/A"].map((opt) => (
                      <button key={opt} onClick={() => setValue(block.id, opt)} className={`flex-1 p-4 rounded-lg font-bold font-mono text-lg border-2 transition-colors active:scale-95 ${values[block.id] === opt ? opt === "OK" ? "bg-accent text-accent-foreground border-accent" : opt === "NOK" ? "bg-destructive text-destructive-foreground border-destructive" : "bg-secondary text-secondary-foreground border-secondary" : "bg-input border-border text-muted-foreground"}`}>
                        {opt}
                      </button>
                    ))}
                  </div>
                )}
                {block.type === "select" && (
                  <select value={values[block.id] ?? ""} onChange={(e) => setValue(block.id, e.target.value)} className="w-full p-4 bg-input border-2 border-border rounded-lg text-foreground font-mono">
                    <option value="">{block.placeholder || "-- Seleccionar --"}</option>
                    {block.options?.map((opt) => (<option key={opt} value={opt}>{opt}</option>))}
                  </select>
                )}
                {block.type === "observations" && (
                  <textarea value={values[block.id] ?? ""} onChange={(e) => setValue(block.id, e.target.value)} className="w-full p-4 bg-input border-2 border-border rounded-lg text-foreground font-mono resize-none" rows={4} placeholder={block.placeholder || ""} />
                )}
              </div>
            );
          })}
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={handleSave} className="flex-1 flex items-center justify-center gap-2 p-4 bg-accent text-accent-foreground rounded-lg font-bold text-lg active:scale-95 transition-transform">
            <Save className="w-6 h-6" />
            GUARDAR
          </button>
          <button onClick={() => setShowExport(true)} className="p-4 bg-primary text-primary-foreground rounded-lg font-bold active:scale-95 transition-transform">
            <Download className="w-6 h-6" />
          </button>
        </div>

        {/* Recent records */}
        {records.length > 0 && (
          <div className="space-y-2 mt-6">
            <h3 className="text-sm font-mono text-muted-foreground uppercase">Registros ({records.length})</h3>
            {records.slice(-5).reverse().map((r) => (
              <div key={r.id} className="p-3 bg-card border border-border rounded-lg flex items-center justify-between cursor-pointer hover:border-primary/50" onClick={() => setSavedRecord(r)}>
                <span className="text-xs text-muted-foreground font-mono">{new Date(r.createdAt).toLocaleString()}</span>
                <Eye className="w-4 h-4 text-muted-foreground" />
              </div>
            ))}
          </div>
        )}
      </div>

      <ExportDialog open={showExport} onClose={() => setShowExport(false)} data={exportData} defaultFileName={`preventivo_${template.name}_${dateStamp()}`} cellMap={template.xlsCellMap} />
    </div>
  );
}
