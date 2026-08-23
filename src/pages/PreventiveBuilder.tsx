import { useState } from "react";
import * as XLSX from "xlsx";
import { useNavigate, useParams } from "react-router-dom";
import { useApp } from "@/store/AppContext";
import { PageHeader } from "@/components/PageHeader";
import type { PreventiveBlock } from "@/store/useAppStore";
import { analyzePreventiveTemplate, mapAIFieldsToBlocks } from "@/api/remoteAI";
import { parseExcelTemplateFields } from "@/utils/excelTemplateParser";
import { Plus, Trash2, Save, LayoutGrid, Rows3, Copy } from "lucide-react";

const blockTypes = [
  { value: "number", label: "Numérico" },
  { value: "text", label: "Texto" },
  { value: "checklist", label: "Checklist (OK/NOK/N/A)" },
  { value: "select", label: "Selector" },
  { value: "observations", label: "Observaciones" },
  { value: "separator", label: "— Separador —" },
] as const;

export default function PreventiveBuilder() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { templates, addTemplate, updateTemplate, currentOrganizationId, user } = useApp();

  const existing = id ? templates.find((t) => t.id === id) : null;

  const [name, setName] = useState(existing?.name || "");
  const [blocks, setBlocks] = useState<PreventiveBlock[]>(existing?.blocks || []);
  const [newBlockName, setNewBlockName] = useState("");
  const [newBlockType, setNewBlockType] = useState<PreventiveBlock["type"]>("number");
  const [newBlockRequired, setNewBlockRequired] = useState(false);
  const [newBlockOptions, setNewBlockOptions] = useState("");
  const [newBlockPlaceholder, setNewBlockPlaceholder] = useState("");
  const [newBlockWidth, setNewBlockWidth] = useState<"full" | "half" | "third">("full");
  const [newBlockLine, setNewBlockLine] = useState(1);
  const [fieldLayoutMode, setFieldLayoutMode] = useState<"stack" | "grid">("stack");
  const [analysisDescription, setAnalysisDescription] = useState("");
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [analysisFile, setAnalysisFile] = useState<File | null>(null);
  const [analysisError, setAnalysisError] = useState("");
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisMessage, setAnalysisMessage] = useState("");

  const readFileAsBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result.split(",")[1] || "");
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleExcelImport = async () => {
    const file = excelFile ?? analysisFile;
    if (!file) {
      setAnalysisError("Selecciona un archivo Excel para generar la estructura del preventivo.");
      return;
    }

    try {
      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: "array" });
      const firstSheetName = workbook.SheetNames[0];
      const firstSheet = workbook.Sheets[firstSheetName];
      const parsedFields = parseExcelTemplateFields(firstSheet);

      if (!parsedFields.length) {
        setAnalysisError("No se pudieron detectar columnas válidas en el archivo Excel.");
        return;
      }

      const excelBlocks: PreventiveBlock[] = parsedFields.map((field, index) => ({
        id: crypto.randomUUID(),
        name: field.name,
        type: field.type,
        required: index === 0 ? false : false,
        width: "full",
        layoutLine: 1,
        ...(field.type === "select" ? { options: [] } : {}),
      }));

      setName(file.name.replace(/\.[^/.]+$/, "") || "Preventivo importado");
      setBlocks(excelBlocks);
      setAnalysisMessage(`Se importaron ${excelBlocks.length} campos desde Excel.`);
      setAnalysisError("");
    } catch (error: any) {
      setAnalysisError(error?.message || "No se pudo leer el archivo Excel.");
      console.error(error);
    }
  };

  const handleAnalyze = async () => {
    setAnalysisError("");
    setAnalysisMessage("");

    if (!analysisDescription.trim() && !analysisFile) {
      setAnalysisError("Ingresa texto o selecciona una imagen/PDF para generar el preventivo.");
      return;
    }

    setAnalysisLoading(true);
    try {
      const payload: {
        textoDescripcion?: string;
        imageData?: string;
        mimeType?: string;
      } = {};

      if (analysisDescription.trim()) {
        payload.textoDescripcion = analysisDescription.trim();
      }

      if (analysisFile) {
        payload.imageData = await readFileAsBase64(analysisFile);
        payload.mimeType = analysisFile.type || "image/jpeg";
      }

      const result = await analyzePreventiveTemplate(payload);
      const mappedBlocks = mapAIFieldsToBlocks(result.campos || []);

      if (result.nombre) {
        setName(result.nombre);
      }
      setBlocks(mappedBlocks);
      setAnalysisMessage(`Se generaron ${mappedBlocks.length} campos con IA.`);
      setAnalysisError("");
    } catch (error: any) {
      setAnalysisError(error?.message || "Error al analizar el formulario.");
      console.error(error);
    } finally {
      setAnalysisLoading(false);
    }
  };

  const addBlock = () => {
    if (newBlockType === "separator") {
      const block: PreventiveBlock = {
        id: crypto.randomUUID(),
        name: newBlockName || "───",
        type: "separator",
        required: false,
        width: "full",
      };
      setBlocks([...blocks, block]);
      setNewBlockName("");
      return;
    }
    if (!newBlockName.trim()) return;
    const block: PreventiveBlock = {
      id: crypto.randomUUID(),
      name: newBlockName,
      type: newBlockType,
      required: newBlockRequired,
      options: newBlockType === "select" ? newBlockOptions.split(",").map((s) => s.trim()).filter(Boolean) : undefined,
      placeholder: newBlockPlaceholder || undefined,
      width: newBlockWidth,
      layoutLine: newBlockLine,
    };
    setBlocks([...blocks, block]);
    setNewBlockName("");
    setNewBlockOptions("");
    setNewBlockPlaceholder("");
    setNewBlockRequired(false);
    setNewBlockLine(1);
  };

  const removeBlock = (blockId: string) => {
    setBlocks(blocks.filter((b) => b.id !== blockId));
  };

  const duplicateBlock = (block: PreventiveBlock) => {
    const duplicate: PreventiveBlock = {
      ...block,
      id: crypto.randomUUID(),
      name: `${block.name} (copia)`,
    };
    setBlocks([...blocks, duplicate]);
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= blocks.length) return;
    const newBlocks = [...blocks];
    [newBlocks[index], newBlocks[newIndex]] = [newBlocks[newIndex], newBlocks[index]];
    setBlocks(newBlocks);
  };

  const handleSave = () => {
    if (!name.trim() || blocks.length === 0) return;
    const template = {
      id: existing?.id || crypto.randomUUID(),
      name,
      blocks,
      createdAt: existing?.createdAt || new Date().toISOString(),
      organizationId: existing?.organizationId ?? currentOrganizationId ?? undefined,
      ownerId: existing?.ownerId ?? user?.name,
    };
    if (existing) {
      updateTemplate(template);
    } else {
      addTemplate(template);
    }
    navigate("/admin");
  };

  const layoutBlocks = [...blocks].sort((a, b) => (a.layoutLine ?? 1) - (b.layoutLine ?? 1));
  const getBlockWidthClass = (width?: "full" | "half" | "third") => {
    switch (width) {
      case "half":
        return "w-full sm:w-[calc(50%-4px)]";
      case "third":
        return "w-full md:w-[calc(33.333%-6px)]";
      default:
        return "w-full";
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <PageHeader
        title={existing ? "Editar Preventivo" : "Nuevo Preventivo"}
        backTo="/admin"
      />

      <div className="p-4 space-y-4">
        {/* Name */}
        <div>
          <label className="block text-sm text-muted-foreground mb-1">Nombre del preventivo *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full p-4 bg-input border-2 border-border rounded-lg text-foreground text-lg font-mono"
            placeholder="Ej: Tablero eléctrico"
          />
        </div>

        <div className="bg-card border-2 border-dashed border-border rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-mono text-primary uppercase">Generar preventivo desde Excel</h4>
              <p className="text-sm text-muted-foreground">La base del generador es un archivo Excel con cabeceras de columnas. Así se crean los campos automáticamente.</p>
            </div>
          </div>

          <label className="block text-sm text-muted-foreground">Archivo Excel (.xlsx, .xls, .csv)</label>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => setExcelFile(e.target.files?.[0] || null)}
            className="w-full text-sm text-foreground"
          />

          <button
            onClick={handleExcelImport}
            className="w-full p-4 bg-info text-info-foreground rounded-lg font-bold font-mono active:scale-95 transition-transform"
          >
            Importar desde Excel
          </button>

          <div className="border-t border-border pt-3">
            <p className="text-sm text-muted-foreground mb-2">Opcional: si querés complementar la estructura, podés usar IA con descripción o imagen.</p>
            <label className="block text-sm text-muted-foreground">Descripción libre</label>
            <textarea
              value={analysisDescription}
              onChange={(e) => setAnalysisDescription(e.target.value)}
              className="w-full min-h-[120px] p-3 bg-input border border-border rounded-lg text-foreground font-mono"
              placeholder="Describe el formulario, los campos y los valores que contiene..."
            />

            <label className="block text-sm text-muted-foreground mt-3">Imagen o PDF</label>
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => setAnalysisFile(e.target.files?.[0] || null)}
              className="w-full text-sm text-foreground"
            />

            {analysisMessage && (
              <div className="mt-3 text-sm text-foreground bg-emerald/10 border border-emerald/20 rounded-lg p-3">{analysisMessage}</div>
            )}
            {analysisError && (
              <div className="mt-3 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg p-3">{analysisError}</div>
            )}

            <button
              onClick={handleAnalyze}
              disabled={analysisLoading}
              className="mt-3 w-full p-4 bg-secondary text-secondary-foreground rounded-lg font-bold font-mono active:scale-95 transition-transform disabled:opacity-50"
            >
              {analysisLoading ? "Analizando con IA..." : "Analizar con IA"}
            </button>
          </div>
        </div>

        {/* Preview */}
        {blocks.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-mono text-muted-foreground uppercase">
              Vista previa ({blocks.length} campos)
            </h3>
            <div className={fieldLayoutMode === "grid" ? "grid gap-2 md:grid-cols-2 xl:grid-cols-3" : "flex flex-wrap gap-2"}>
              {blocks.map((block, i) => (
                <div
                  key={block.id}
                  className={`${
                    block.type === "separator"
                      ? "w-full border-t-2 border-primary/30 pt-2 flex items-center gap-2"
                      : getBlockWidthClass(block.width)
                  } flex items-center gap-2 p-3 bg-card border border-border rounded-lg`}
                >
                  <div className="flex flex-col gap-0.5 shrink-0">
                    <button
                      onClick={() => moveBlock(i, -1)}
                      disabled={i === 0}
                      className="p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30 text-xs"
                    >▲</button>
                    <button
                      onClick={() => moveBlock(i, 1)}
                      disabled={i === blocks.length - 1}
                      className="p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30 text-xs"
                    >▼</button>
                  </div>
                  <div className="flex-1 min-w-0">
                    {block.type === "separator" ? (
                      <span className="text-xs font-mono text-primary uppercase">{block.name}</span>
                    ) : (
                      <>
                        <span className="font-mono font-bold text-foreground text-sm truncate block">{block.name}</span>
                        <div className="flex gap-1 mt-1 flex-wrap">
                          <span className="text-[10px] px-1.5 py-0.5 bg-secondary rounded text-muted-foreground font-mono uppercase">
                            {blockTypes.find((t) => t.value === block.type)?.label}
                          </span>
                          {block.width === "half" && (
                            <span className="text-[10px] px-1.5 py-0.5 bg-info/20 text-info rounded font-mono">½</span>
                          )}
                          {block.width === "third" && (
                            <span className="text-[10px] px-1.5 py-0.5 bg-info/20 text-info rounded font-mono">⅓</span>
                          )}
                          {(block.layoutLine ?? 1) > 1 && (
                            <span className="text-[10px] px-1.5 py-0.5 bg-secondary/70 text-muted-foreground rounded font-mono">L{block.layoutLine}</span>
                          )}
                          {block.required && (
                            <span className="text-[10px] px-1.5 py-0.5 bg-destructive/20 text-destructive rounded font-mono">REQ</span>
                          )}
                          {block.placeholder && (
                            <span className="text-[10px] px-1.5 py-0.5 bg-muted text-muted-foreground rounded font-mono truncate max-w-[100px]">
                              "{block.placeholder}"
                            </span>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => duplicateBlock(block)}
                      className="p-2 text-primary hover:bg-primary/10 rounded-lg"
                      title="Duplicar"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => removeBlock(block.id)}
                      className="p-2 text-destructive hover:bg-destructive/10 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Add block */}
        <div className="bg-card border-2 border-dashed border-border rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-sm font-mono text-primary uppercase">+ Agregar campo</h4>
            <div className="flex gap-2">
              <button
                onClick={() => setFieldLayoutMode("stack")}
                className={`rounded-full px-3 py-1 text-xs font-mono ${fieldLayoutMode === "stack" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}
              >
                <Rows3 className="w-3 h-3 inline mr-1" /> Apilado
              </button>
              <button
                onClick={() => setFieldLayoutMode("grid")}
                className={`rounded-full px-3 py-1 text-xs font-mono ${fieldLayoutMode === "grid" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}
              >
                <LayoutGrid className="w-3 h-3 inline mr-1" /> Cuadrícula
              </button>
            </div>
          </div>

          <select
            value={newBlockType}
            onChange={(e) => setNewBlockType(e.target.value as PreventiveBlock["type"])}
            className="w-full p-3 bg-input border border-border rounded-lg text-foreground font-mono"
          >
            {blockTypes.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>

          {newBlockType !== "separator" ? (
            <>
              <input
                type="text"
                value={newBlockName}
                onChange={(e) => setNewBlockName(e.target.value)}
                placeholder="Nombre del campo"
                className="w-full p-3 bg-input border border-border rounded-lg text-foreground font-mono"
              />
              <input
                type="text"
                value={newBlockPlaceholder}
                onChange={(e) => setNewBlockPlaceholder(e.target.value)}
                placeholder="Texto sugerido (placeholder)"
                className="w-full p-3 bg-input border border-border rounded-lg text-foreground font-mono text-sm"
              />
              {newBlockType === "select" && (
                <input
                  type="text"
                  value={newBlockOptions}
                  onChange={(e) => setNewBlockOptions(e.target.value)}
                  placeholder="Opciones separadas por coma"
                  className="w-full p-3 bg-input border border-border rounded-lg text-foreground font-mono"
                />
              )}
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newBlockRequired}
                    onChange={(e) => setNewBlockRequired(e.target.checked)}
                    className="w-5 h-5 rounded bg-input border-border"
                  />
                  Obligatorio
                </label>
                <div className="flex items-center gap-2 text-sm text-foreground">
                  <span className="text-muted-foreground">Línea:</span>
                  <input
                    type="number"
                    min="1"
                    value={newBlockLine}
                    onChange={(e) => setNewBlockLine(Number(e.target.value) || 1)}
                    className="w-16 p-2 bg-input border border-border rounded-lg text-foreground font-mono text-sm"
                  />
                </div>
                <div className="flex items-center gap-2 text-sm text-foreground">
                  <span className="text-muted-foreground">Ancho:</span>
                  <button
                    onClick={() => setNewBlockWidth("full")}
                    className={`px-3 py-1 rounded font-mono text-xs ${newBlockWidth === "full" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}
                  >
                    FULL
                  </button>
                  <button
                    onClick={() => setNewBlockWidth("half")}
                    className={`px-3 py-1 rounded font-mono text-xs ${newBlockWidth === "half" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}
                  >
                    ½
                  </button>
                  <button
                    onClick={() => setNewBlockWidth("third")}
                    className={`px-3 py-1 rounded font-mono text-xs ${newBlockWidth === "third" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}
                  >
                    ⅓
                  </button>
                </div>
              </div>
            </>
          ) : (
            <input
              type="text"
              value={newBlockName}
              onChange={(e) => setNewBlockName(e.target.value)}
              placeholder="Texto del separador (opcional)"
              className="w-full p-3 bg-input border border-border rounded-lg text-foreground font-mono"
            />
          )}

          <button
            onClick={addBlock}
            disabled={newBlockType !== "separator" && !newBlockName.trim()}
            className="w-full p-4 bg-info text-info-foreground rounded-lg font-bold font-mono active:scale-95 transition-transform disabled:opacity-50"
          >
            <Plus className="w-5 h-5 inline mr-2" />
            {newBlockType === "separator" ? "AGREGAR SEPARADOR" : "AGREGAR CAMPO"}
          </button>
        </div>

        <div className="bg-card border-2 border-dashed border-border rounded-lg p-4 space-y-3">
          <h4 className="text-sm font-mono text-primary uppercase">Diseño de campos</h4>
          <p className="text-sm text-muted-foreground">Puedes mover los campos visualmente en el orden deseado y asignarles una línea para controlar la distribución.</p>
          <div className="flex flex-wrap gap-2">
            {layoutBlocks.map((block, i) => (
              <div key={block.id} className={`rounded-full border border-border px-3 py-2 text-xs font-mono ${block.width === "half" ? "bg-accent/10 text-accent" : "bg-primary/10 text-primary"}`}>
                {block.name} · L{block.layoutLine ?? 1}
              </div>
            ))}
          </div>
        </div>

        {/* Save */}
        <button
          onClick={handleSave}
          disabled={!name.trim() || blocks.length === 0}
          className="w-full flex items-center justify-center gap-2 p-4 bg-accent text-accent-foreground rounded-lg font-bold text-lg active:scale-95 transition-transform disabled:opacity-50"
        >
          <Save className="w-6 h-6" />
          GUARDAR PREVENTIVO
        </button>
      </div>
    </div>
  );
}
