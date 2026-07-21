import { useState } from "react";
import { useApp } from "@/store/AppContext";
import { buildXlsBase64, exportToXls } from "@/utils/exportXls";
import { sendEmailAttachment } from "@/api/remoteEmail";
import { Download, Mail, X, Table2 } from "lucide-react";

interface ExportDialogProps {
  open: boolean;
  onClose: () => void;
  data: Record<string, any>[];
  defaultFileName: string;
  cellMap?: Record<string, string>;
}

export function ExportDialog({ open, onClose, data, defaultFileName, cellMap }: ExportDialogProps) {
  const { contacts } = useApp();
  const [fileName, setFileName] = useState(defaultFileName);
  const [selectedEmail, setSelectedEmail] = useState("");
  const [sheetName, setSheetName] = useState("Datos");
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState<string | null>(null);

  if (!open) return null;

  const availableColumns = Array.from(new Set(data.flatMap((row) => Object.keys(row))));
  const effectiveColumns = selectedColumns.length > 0 ? selectedColumns : availableColumns;
  const exportRows = data.map((row) => Object.fromEntries(effectiveColumns.map((column) => [column, row[column] ?? ""])));

  const handleDownload = () => {
    if (!fileName.trim()) return;
    exportToXls(exportRows, fileName, sheetName, cellMap);
  };

  const handleSendMail = async () => {
    if (!selectedEmail || !fileName.trim()) return;
    setSendingEmail(true);
    setEmailFeedback(null);

    const attachmentBase64 = buildXlsBase64(exportRows, sheetName);
    try {
      if (!attachmentBase64) {
        throw new Error("No hay datos para exportar.");
      }
      await sendEmailAttachment({
        to: selectedEmail,
        subject: `Ensayo: ${fileName}`,
        text: `Adjunto el archivo del ensayo: ${fileName}.xlsx`,
        fileName,
        attachmentBase64,
      });
      setEmailFeedback("Correo enviado correctamente.");
    } catch (error) {
      setEmailFeedback("No se pudo enviar el correo automáticamente. Se abrirá el cliente de correo.");
      const mailto = `mailto:${selectedEmail}?subject=${encodeURIComponent(`Ensayo: ${fileName}`)}&body=${encodeURIComponent(`Adjunto el archivo del ensayo: ${fileName}.xlsx`)}`;
      window.open(mailto, "_blank");
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
      <div className="bg-card border-2 border-border rounded-lg w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-primary font-mono">EXPORTAR</h2>
          <button onClick={onClose} className="p-2 hover:bg-secondary rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <label className="block text-sm text-muted-foreground mb-1">Nombre del archivo *</label>
          <input
            type="text"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            className="w-full p-3 bg-input border border-border rounded-lg text-foreground font-mono"
            placeholder="nombre_archivo"
          />
        </div>

        <div>
          <label className="block text-sm text-muted-foreground mb-1">Nombre de la hoja</label>
          <input
            type="text"
            value={sheetName}
            onChange={(e) => setSheetName(e.target.value)}
            className="w-full p-3 bg-input border border-border rounded-lg text-foreground font-mono"
            placeholder="Datos"
          />
        </div>

        <div>
          <label className="block text-sm text-muted-foreground mb-1">Columnas a exportar</label>
          <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-background p-3">
            {availableColumns.map((column) => {
              const checked = effectiveColumns.includes(column);
              return (
                <label key={column} className="flex items-center gap-2 text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      setSelectedColumns((prev) =>
                        prev.includes(column) ? prev.filter((item) => item !== column) : [...prev, column]
                      );
                    }}
                    className="h-4 w-4 rounded border-border"
                  />
                  {column}
                </label>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-sm text-muted-foreground mb-1">Enviar a email</label>
          <select
            value={selectedEmail}
            onChange={(e) => setSelectedEmail(e.target.value)}
            className="w-full p-3 bg-input border border-border rounded-lg text-foreground"
          >
            <option value="">-- Seleccionar --</option>
            {contacts.map((c) => (
              <option key={c.id} value={c.email}>
                {c.name} ({c.email})
              </option>
            ))}
          </select>
          {emailFeedback ? (
            <p className="mt-2 text-sm text-muted-foreground">{emailFeedback}</p>
          ) : null}
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleDownload}
            disabled={!fileName.trim()}
            className="flex-1 flex items-center justify-center gap-2 p-4 bg-primary text-primary-foreground rounded-lg font-bold disabled:opacity-50 hover:opacity-90 transition-opacity"
          >
            <Download className="w-5 h-5" />
            Descargar
          </button>
          <button
            onClick={handleSendMail}
            disabled={!selectedEmail || !fileName.trim() || sendingEmail}
            className="flex-1 flex items-center justify-center gap-2 p-4 bg-info text-info-foreground rounded-lg font-bold disabled:opacity-50 hover:opacity-90 transition-opacity"
          >
            <Mail className="w-5 h-5" />
            {sendingEmail ? "Enviando..." : "Enviar"}
          </button>
        </div>
      </div>
    </div>
  );
}
