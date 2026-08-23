import { useState, useRef, useCallback } from "react";
import { useApp } from "@/store/AppContext";
import { PageHeader } from "@/components/PageHeader";
import { ExportDialog } from "@/components/ExportDialog";
import { Save, Download, Plus, ArrowRight, Eye, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import type { AutonomyRecord } from "@/store/useAppStore";

function parseVoltageInput(raw: string, trend: string | null): { value: number; newTrend: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { value: 0, newTrend: trend || "" };
  if (trimmed.includes(".")) {
    const val = parseFloat(trimmed);
    const formatted = val.toFixed(3);
    return { value: val, newTrend: formatted.substring(0, 3) };
  }
  if (trimmed.length <= 2 && trend) {
    const combined = trend + trimmed.padStart(2, "0");
    return { value: parseFloat(combined), newTrend: trend };
  }
  const val = parseInt(trimmed, 10) / 1000;
  const formatted = val.toFixed(3);
  return { value: val, newTrend: formatted.substring(0, 3) };
}

function parseDensityInput(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  if (trimmed.includes(".")) return parseFloat(trimmed);
  return parseInt(trimmed, 10) / 1000;
}

function dateStamp() {
  return new Date().toISOString().slice(0, 10);
}

type Phase = "hourly" | "initial_density" | "final_density" | "summary" | "saved";

export default function Autonomy() {
  const { banks, autonomyRecords, addAutonomyRecord, updateAutonomyRecord, addBank } = useApp();
  const [selectedBank, setSelectedBank] = useState("");
  const [phase, setPhase] = useState<Phase>("hourly");
  const [showBankHint, setShowBankHint] = useState(true);
  const [showCreateBank, setShowCreateBank] = useState(false);
  const [newBankName, setNewBankName] = useState("");
  const [newBankCells, setNewBankCells] = useState("");
  const [newBankVoltage, setNewBankVoltage] = useState("");

  const [initialDensityRaws, setInitialDensityRaws] = useState<string[]>([]);
  const [finalDensityRaws, setFinalDensityRaws] = useState<string[]>([]);

  const [hourlyReadings, setHourlyReadings] = useState<{
    hour: number;
    cellRaws: string[];
    cellVoltages: number[];
    totalVoltage: string;
    totalCurrent: string;
  }[]>([]);
  const [currentHour, setCurrentHour] = useState(0);
  const [trend, setTrend] = useState<string | null>(null);

  const [observations, setObservations] = useState("");
  const [showExport, setShowExport] = useState(false);
  const [savedRecord, setSavedRecord] = useState<AutonomyRecord | null>(null);

  const cellRefs = useRef<(HTMLInputElement | null)[]>([]);
  const densityRefs = useRef<(HTMLInputElement | null)[]>([]);

  const bank = banks.find((b) => b.id === selectedBank);

  const handleAddBank = () => {
    if (!newBankName.trim() || !newBankCells) return;
    const bankValue = {
      id: crypto.randomUUID(),
      name: newBankName.trim(),
      cellCount: parseInt(newBankCells, 10),
      nominalVoltage: parseFloat(newBankVoltage) || 0,
    };
    addBank(bankValue);
    setSelectedBank(bankValue.id);
    setNewBankName("");
    setNewBankCells("");
    setNewBankVoltage("");
    setShowCreateBank(false);
    setInitialDensityRaws(new Array(bankValue.cellCount).fill(""));
    setFinalDensityRaws(new Array(bankValue.cellCount).fill(""));
    setHourlyReadings([]);
    setCurrentHour(0);
    setTrend(null);
    setPhase("hourly");
    setSavedRecord(null);
    setTimeout(() => {
      startNewHourForBank(bankValue.cellCount, 0);
    }, 50);
  };

  const handleSelectBank = (bankId: string) => {
    setSelectedBank(bankId);
    const b = banks.find((x) => x.id === bankId);
    if (b) {
      setInitialDensityRaws(new Array(b.cellCount).fill(""));
      setFinalDensityRaws(new Array(b.cellCount).fill(""));
      setHourlyReadings([]);
      setCurrentHour(0);
      setTrend(null);
      setPhase("hourly");
      setSavedRecord(null);
      // Auto-start first hour
      setTimeout(() => {
        startNewHourForBank(b.cellCount, 0);
      }, 50);
    }
  };

  const startNewHourForBank = (cellCount: number, hour: number) => {
    const newReading = {
      hour,
      cellRaws: new Array(cellCount).fill(""),
      cellVoltages: new Array(cellCount).fill(0),
      totalVoltage: "",
      totalCurrent: "",
    };
    setHourlyReadings((prev) => [...prev, newReading]);
    setTrend(null);
    setTimeout(() => cellRefs.current[0]?.focus(), 100);
  };

  const startNewHour = useCallback(() => {
    if (!bank) return;
    startNewHourForBank(bank.cellCount, currentHour);
  }, [bank, currentHour]);

  const handleCellKeyDown = (readingIdx: number, cellIdx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const reading = hourlyReadings[readingIdx];
      const raw = reading.cellRaws[cellIdx];
      const { value, newTrend } = parseVoltageInput(raw, trend);
      setTrend(newTrend);

      setHourlyReadings((prev) => {
        const updated = [...prev];
        const r = { ...updated[readingIdx] };
        const newVoltages = [...r.cellVoltages];
        newVoltages[cellIdx] = value;
        const newRaws = [...r.cellRaws];
        newRaws[cellIdx] = value > 0 ? value.toFixed(3) : "";
        r.cellVoltages = newVoltages;
        r.cellRaws = newRaws;
        updated[readingIdx] = r;
        return updated;
      });

      if (cellIdx < (bank?.cellCount || 0) - 1) {
        cellRefs.current[cellIdx + 1]?.focus();
      } else {
        toast.success(`✓ Celdas Hora ${hourlyReadings[readingIdx]?.hour ?? ""} completas`);
      }
    }
  };

  const handleDensityKeyDown = (
    raws: string[],
    setRaws: React.Dispatch<React.SetStateAction<string[]>>,
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
    onComplete: () => void
  ) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const parsed = parseDensityInput(raws[index]);
      if (parsed > 0) {
        const newRaws = [...raws];
        newRaws[index] = parsed.toFixed(3);
        setRaws(newRaws);
      }
      if (index < raws.length - 1) {
        densityRefs.current[index + 1]?.focus();
      } else {
        onComplete();
      }
    }
  };

  const finalizeHour = () => {
    setCurrentHour((h) => h + 1);
  };

  const handleSave = () => {
    if (!bank) return;
    const record: AutonomyRecord = {
      id: crypto.randomUUID(),
      bankId: bank.id,
      bankName: bank.name,
      date: new Date().toISOString(),
      hourlyReadings: hourlyReadings.map((r) => ({
        hour: r.hour,
        cellVoltages: r.cellVoltages,
        totalVoltage: parseFloat(r.totalVoltage) || 0,
        totalCurrent: parseFloat(r.totalCurrent) || 0,
      })),
      initialDensities: initialDensityRaws.map((raw, i) => ({ cellIndex: i, value: parseDensityInput(raw) })),
      finalDensities: finalDensityRaws.map((raw, i) => ({ cellIndex: i, value: parseDensityInput(raw) })),
      observations: observations || undefined,
    };
    addAutonomyRecord(record);
    setSavedRecord(record);
    setPhase("saved");
    toast.success("✓ Ensayo de autonomía guardado");
  };

  const handleNewTest = () => {
    if (!bank) return;
    setInitialDensityRaws(new Array(bank.cellCount).fill(""));
    setFinalDensityRaws(new Array(bank.cellCount).fill(""));
    setHourlyReadings([]);
    setCurrentHour(0);
    setTrend(null);
    setPhase("hourly");
    setObservations("");
    setSavedRecord(null);
    setTimeout(() => startNewHourForBank(bank.cellCount, 0), 50);
  };

  // Export ALL data
  const exportData: Record<string, any>[] = [];
  autonomyRecords.forEach((r) => {
    // One row per hour with all cell voltages
    r.hourlyReadings.forEach((h) => {
      const row: Record<string, any> = {
        Banco: r.bankName,
        Fecha: new Date(r.date).toLocaleString(),
        Hora: h.hour,
      };
      h.cellVoltages.forEach((v, i) => { row[`Tensión C${i + 1}`] = v.toFixed(3); });
      row["Tensión Total"] = h.totalVoltage;
      row["Corriente"] = h.totalCurrent;
      exportData.push(row);
    });
    // Density rows
    const densInitRow: Record<string, any> = { Banco: r.bankName, Fecha: new Date(r.date).toLocaleString(), Hora: "Densidad Inicial" };
    (r.initialDensities || []).forEach((d) => { densInitRow[`Densidad C${d.cellIndex + 1}`] = d.value.toFixed(3); });
    exportData.push(densInitRow);
    const densFinalRow: Record<string, any> = { Banco: r.bankName, Fecha: new Date(r.date).toLocaleString(), Hora: "Densidad Final" };
    (r.finalDensities || []).forEach((d) => { densFinalRow[`Densidad C${d.cellIndex + 1}`] = d.value.toFixed(3); });
    densFinalRow["Observaciones"] = r.observations ?? "";
    exportData.push(densFinalRow);
  });

  const activeReading = phase === "hourly" && hourlyReadings.length > 0 ? hourlyReadings[hourlyReadings.length - 1] : null;

  return (
    <div className="min-h-screen bg-background pb-20">
      <PageHeader title="Ensayo de Autonomía" subtitle="Medición por horas" />

      <div className="p-4">
        {(showBankHint && (!selectedBank || banks.length === 0)) && (
          <div className="relative rounded-[2rem] border border-secondary/30 bg-secondary/10 p-6 text-sm text-secondary shadow-lg">
            <div className="flex items-start gap-4">
              <div className="rounded-full bg-secondary/20 p-3 text-secondary">
                <span className="text-xl font-bold">!</span>
              </div>
              <div className="flex-1">
                <p className="font-bold text-lg text-foreground">No hay banco seleccionado</p>
                <p className="mt-2 text-muted-foreground">Crea uno nuevo aquí mismo para arrancar el ensayo de autonomía.</p>
              </div>
              <button
                onClick={() => setShowBankHint(false)}
                className="rounded-full p-2 text-secondary hover:bg-secondary/20"
                aria-label="Cerrar aviso"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
        <div className="rounded-3xl border border-info/20 bg-info/10 p-4 text-sm text-muted-foreground">
          Si no aparece el banco deseado, créalo desde esta pantalla y continúa con la prueba.
        </div>
      </div>

      <div className="p-4 space-y-4">
        <div>
          <label className="block text-sm text-muted-foreground mb-1">Banco</label>
          <select
            value={selectedBank}
            onChange={(e) => handleSelectBank(e.target.value)}
            className="w-full p-4 bg-input border-2 border-border rounded-lg text-foreground text-lg font-mono"
          >
            <option value="">-- Seleccionar banco --</option>
            {banks.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.cellCount} celdas)
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-foreground">Crear nuevo banco</p>
              <p className="text-xs text-muted-foreground">Registra el banco antes de comenzar la prueba.</p>
            </div>
            <button
              onClick={() => setShowCreateBank((prev) => !prev)}
              className="rounded-full bg-primary px-3 py-2 text-xs font-bold text-primary-foreground"
            >
              {showCreateBank ? "Cerrar" : "Crear banco"}
            </button>
          </div>

          {showCreateBank && (
            <div className="mt-4 space-y-3">
              <input
                type="text"
                value={newBankName}
                onChange={(e) => setNewBankName(e.target.value)}
                placeholder="Nombre del banco"
                className="w-full p-3 bg-input border border-border rounded-lg text-foreground"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  value={newBankCells}
                  onChange={(e) => setNewBankCells(e.target.value)}
                  placeholder="N° celdas"
                  className="p-3 bg-input border border-border rounded-lg text-foreground"
                />
                <input
                  type="number"
                  value={newBankVoltage}
                  onChange={(e) => setNewBankVoltage(e.target.value)}
                  placeholder="V nominal"
                  className="p-3 bg-input border border-border rounded-lg text-foreground"
                />
              </div>
              <button
                onClick={handleAddBank}
                className="w-full rounded-lg bg-accent px-4 py-3 text-sm font-bold text-accent-foreground"
              >
                Guardar banco
              </button>
            </div>
          )}
        </div>

        {/* ===== PHASE: HOURLY VOLTAGES ===== */}
        {bank && phase === "hourly" && (
          <>
            <div className="flex items-center gap-2 text-sm font-mono flex-wrap">
              <span className="px-3 py-1 bg-primary text-primary-foreground rounded font-bold">
                1. MEDICIONES {activeReading ? `— HORA ${activeReading.hour}` : ""}
              </span>
              <ArrowRight className="w-4 h-4 text-muted-foreground" />
              <span className="text-muted-foreground">2. Dens. Inicial</span>
              <ArrowRight className="w-4 h-4 text-muted-foreground" />
              <span className="text-muted-foreground">3. Dens. Final</span>
            </div>

            {trend && (
              <div className="text-xs font-mono text-info bg-info/10 px-3 py-2 rounded-lg">
                Tendencia: {trend}__ — Escribí 2 dígitos para completar
              </div>
            )}

            {activeReading && (
              <>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                  {activeReading.cellRaws.map((raw, i) => (
                    <div key={i} className="relative">
                      <label className="absolute top-1 left-2 text-[10px] text-muted-foreground font-mono">C{i + 1}</label>
                      <input
                        ref={(el) => { cellRefs.current[i] = el; }}
                        type="text"
                        value={raw}
                        onChange={(e) => {
                          setHourlyReadings((prev) => {
                            const updated = [...prev];
                            const r = { ...updated[updated.length - 1] };
                            const newRaws = [...r.cellRaws];
                            newRaws[i] = e.target.value;
                            r.cellRaws = newRaws;
                            updated[updated.length - 1] = r;
                            return updated;
                          });
                        }}
                        onKeyDown={(e) => handleCellKeyDown(hourlyReadings.length - 1, i, e)}
                        className="w-full pt-5 pb-2 px-2 bg-input border border-border rounded-lg text-foreground text-center text-lg font-mono focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                        inputMode="decimal"
                        placeholder={trend ? `${trend}__` : "X.XXX"}
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-muted-foreground font-mono mb-1">Tensión Total</label>
                    <input
                      type="text"
                      value={activeReading.totalVoltage}
                      onChange={(e) => {
                        setHourlyReadings((prev) => {
                          const updated = [...prev];
                          updated[updated.length - 1] = { ...updated[updated.length - 1], totalVoltage: e.target.value };
                          return updated;
                        });
                      }}
                      className="w-full p-4 bg-input border-2 border-border rounded-lg text-foreground text-lg font-mono text-center focus:border-primary outline-none"
                      inputMode="decimal"
                      placeholder="V"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-muted-foreground font-mono mb-1">Corriente</label>
                    <input
                      type="text"
                      value={activeReading.totalCurrent}
                      onChange={(e) => {
                        setHourlyReadings((prev) => {
                          const updated = [...prev];
                          updated[updated.length - 1] = { ...updated[updated.length - 1], totalCurrent: e.target.value };
                          return updated;
                        });
                      }}
                      className="w-full p-4 bg-input border-2 border-border rounded-lg text-foreground text-lg font-mono text-center focus:border-primary outline-none"
                      inputMode="decimal"
                      placeholder="A"
                    />
                  </div>
                </div>

                <p className="text-xs text-muted-foreground font-mono text-center">
                  ENTER avanza celda · Completá tensión total y corriente antes de cerrar la hora
                </p>
              </>
            )}

            {/* Previous hours summary */}
            {hourlyReadings.length > 1 && (
              <div className="space-y-1">
                <h4 className="text-xs font-mono text-muted-foreground uppercase">Horas anteriores</h4>
                {hourlyReadings.slice(0, -1).map((r, i) => (
                  <div key={i} className="p-2 bg-card border border-border rounded text-xs font-mono flex justify-between">
                    <span>H{r.hour}</span>
                    <span>V: {r.totalVoltage || "—"} | A: {r.totalCurrent || "—"}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => { finalizeHour(); startNewHour(); }}
                className="flex-1 p-4 bg-info/20 text-info border-2 border-info/30 rounded-lg font-bold font-mono active:scale-95 transition-transform"
              >
                <Plus className="w-5 h-5 inline mr-2" />
                NUEVA HORA
              </button>
              <button
                onClick={() => {
                  finalizeHour();
                  toast.success("✓ Mediciones completas — Pasando a densidad inicial");
                  setPhase("initial_density");
                  setTimeout(() => densityRefs.current[0]?.focus(), 100);
                }}
                className="flex-1 p-4 bg-warning/20 text-warning border-2 border-warning/30 rounded-lg font-bold font-mono active:scale-95 transition-transform"
              >
                FINALIZAR MEDICIONES →
              </button>
            </div>
          </>
        )}

        {/* ===== PHASE: INITIAL DENSITY ===== */}
        {bank && phase === "initial_density" && (
          <>
            <div className="flex items-center gap-2 text-sm font-mono flex-wrap">
              <span className="text-accent">✓ {hourlyReadings.length} horas</span>
              <ArrowRight className="w-4 h-4 text-muted-foreground" />
              <span className="px-3 py-1 bg-primary text-primary-foreground rounded font-bold">2. DENSIDAD INICIAL</span>
              <ArrowRight className="w-4 h-4 text-muted-foreground" />
              <span className="text-muted-foreground">3. Dens. Final</span>
            </div>

            <div className="text-xs font-mono text-info bg-info/10 px-3 py-2 rounded-lg">
              Cargá la densidad inicial de todas las celdas — 4 dígitos (ej: 1220 → 1.220)
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {initialDensityRaws.map((raw, i) => (
                <div key={i} className="relative">
                  <label className="absolute top-1 left-2 text-[10px] text-muted-foreground font-mono">C{i + 1}</label>
                  <input
                    ref={(el) => { densityRefs.current[i] = el; }}
                    type="text"
                    value={raw}
                    onChange={(e) => {
                      const newRaws = [...initialDensityRaws];
                      newRaws[i] = e.target.value;
                      setInitialDensityRaws(newRaws);
                    }}
                    onKeyDown={(e) =>
                      handleDensityKeyDown(initialDensityRaws, setInitialDensityRaws, i, e, () => {
                        toast.success("✓ Densidad inicial completa — Pasando a densidad final");
                        setPhase("final_density");
                        setTimeout(() => densityRefs.current[0]?.focus(), 100);
                      })
                    }
                    onBlur={() => {
                      const parsed = parseDensityInput(raw);
                      if (parsed > 0) {
                        const newRaws = [...initialDensityRaws];
                        newRaws[i] = parsed.toFixed(3);
                        setInitialDensityRaws(newRaws);
                      }
                    }}
                    className="w-full pt-5 pb-2 px-2 bg-input border border-border rounded-lg text-foreground text-center text-lg font-mono focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                    inputMode="numeric"
                    placeholder="1XXX"
                  />
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground font-mono text-center">
              ENTER avanza · Al completar todas pasa automáticamente a densidad final
            </p>
          </>
        )}

        {/* ===== PHASE: FINAL DENSITY ===== */}
        {bank && phase === "final_density" && (
          <>
            <div className="flex items-center gap-2 text-sm font-mono flex-wrap">
              <span className="text-accent">✓ {hourlyReadings.length} horas</span>
              <ArrowRight className="w-4 h-4 text-muted-foreground" />
              <span className="text-accent">✓ Dens. Inicial</span>
              <ArrowRight className="w-4 h-4 text-muted-foreground" />
              <span className="px-3 py-1 bg-primary text-primary-foreground rounded font-bold">3. DENSIDAD FINAL</span>
            </div>

            <div className="text-xs font-mono text-info bg-info/10 px-3 py-2 rounded-lg">
              Cargá la densidad final de todas las celdas
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {finalDensityRaws.map((raw, i) => (
                <div key={i} className="relative">
                  <label className="absolute top-1 left-2 text-[10px] text-muted-foreground font-mono">C{i + 1}</label>
                  <input
                    ref={(el) => { densityRefs.current[i] = el; }}
                    type="text"
                    value={raw}
                    onChange={(e) => {
                      const newRaws = [...finalDensityRaws];
                      newRaws[i] = e.target.value;
                      setFinalDensityRaws(newRaws);
                    }}
                    onKeyDown={(e) =>
                      handleDensityKeyDown(finalDensityRaws, setFinalDensityRaws, i, e, () => {
                        toast.success("✓ Densidad final completa — Listo para guardar");
                        setPhase("summary");
                      })
                    }
                    onBlur={() => {
                      const parsed = parseDensityInput(raw);
                      if (parsed > 0) {
                        const newRaws = [...finalDensityRaws];
                        newRaws[i] = parsed.toFixed(3);
                        setFinalDensityRaws(newRaws);
                      }
                    }}
                    className="w-full pt-5 pb-2 px-2 bg-input border border-border rounded-lg text-foreground text-center text-lg font-mono focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                    inputMode="numeric"
                    placeholder="1XXX"
                  />
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground font-mono text-center">
              ENTER avanza · Al completar todas pasa a guardar
            </p>
          </>
        )}

        {/* ===== PHASE: SUMMARY ===== */}
        {bank && phase === "summary" && (
          <>
            <div className="flex items-center gap-2 text-sm font-mono flex-wrap">
              <span className="text-accent">✓ Mediciones</span>
              <ArrowRight className="w-4 h-4 text-muted-foreground" />
              <span className="text-accent">✓ Densidades</span>
              <ArrowRight className="w-4 h-4 text-muted-foreground" />
              <span className="px-3 py-1 bg-accent text-accent-foreground rounded font-bold">GUARDAR</span>
            </div>

            <div>
              <label className="block text-sm text-muted-foreground mb-1">Observaciones</label>
              <textarea
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                className="w-full p-4 bg-input border-2 border-border rounded-lg text-foreground font-mono resize-none"
                rows={3}
              />
            </div>

            <div className="flex gap-3">
              <button onClick={handleSave} className="flex-1 flex items-center justify-center gap-2 p-4 bg-accent text-accent-foreground rounded-lg font-bold text-lg active:scale-95 transition-transform">
                <Save className="w-6 h-6" />
                GUARDAR
              </button>
              <button onClick={() => setShowExport(true)} className="p-4 bg-primary text-primary-foreground rounded-lg font-bold active:scale-95 transition-transform">
                <Download className="w-6 h-6" />
              </button>
            </div>
          </>
        )}

        {/* ===== PHASE: SAVED (Review) ===== */}
        {bank && phase === "saved" && savedRecord && (
          <>
            <div className="bg-accent/10 border-2 border-accent/30 rounded-lg p-4 text-center">
              <p className="text-accent font-mono font-bold text-lg">✓ ENSAYO GUARDADO</p>
              <p className="text-xs text-muted-foreground mt-1">Revisá los datos a continuación.</p>
            </div>

            {/* Hourly readings summary */}
            {savedRecord.hourlyReadings.map((h, hi) => (
              <div key={hi} className="bg-card border border-border rounded-lg p-3">
                <h4 className="text-xs font-mono text-muted-foreground uppercase mb-2">Hora {h.hour} — V: {h.totalVoltage} | A: {h.totalCurrent}</h4>
                <div className="grid grid-cols-6 sm:grid-cols-8 gap-1 text-xs font-mono text-center">
                  {h.cellVoltages.map((v, i) => (
                    <div key={i}>
                      <span className="text-[9px] text-muted-foreground">C{i + 1}</span>
                      <p className="text-foreground">{v.toFixed(3)}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {/* Densities */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-card border border-border rounded-lg p-3">
                <h4 className="text-xs font-mono text-muted-foreground uppercase mb-2">Densidad Inicial</h4>
                <div className="grid grid-cols-3 gap-1 text-xs font-mono text-center">
                  {(savedRecord.initialDensities || []).map((d, i) => (
                    <div key={i}><span className="text-[9px] text-muted-foreground">C{d.cellIndex + 1}</span><p>{d.value.toFixed(3)}</p></div>
                  ))}
                </div>
              </div>
              <div className="bg-card border border-border rounded-lg p-3">
                <h4 className="text-xs font-mono text-muted-foreground uppercase mb-2">Densidad Final</h4>
                <div className="grid grid-cols-3 gap-1 text-xs font-mono text-center">
                  {(savedRecord.finalDensities || []).map((d, i) => (
                    <div key={i}><span className="text-[9px] text-muted-foreground">C{d.cellIndex + 1}</span><p>{d.value.toFixed(3)}</p></div>
                  ))}
                </div>
              </div>
            </div>

            {savedRecord.observations && (
              <div className="bg-card border border-border rounded-lg p-3">
                <p className="text-xs text-muted-foreground font-mono">{savedRecord.observations}</p>
              </div>
            )}

            <div className="flex gap-3">
              <button onClick={handleNewTest} className="flex-1 flex items-center justify-center gap-2 p-4 bg-primary text-primary-foreground rounded-lg font-bold text-lg active:scale-95 transition-transform">
                <RotateCcw className="w-5 h-5" />
                NUEVO ENSAYO
              </button>
              <button onClick={() => setShowExport(true)} className="p-4 bg-info text-info-foreground rounded-lg font-bold active:scale-95 transition-transform">
                <Download className="w-6 h-6" />
              </button>
            </div>
          </>
        )}

        {/* Recent records */}
        {autonomyRecords.length > 0 && phase !== "saved" && (
          <div className="space-y-2">
            <h3 className="text-sm font-mono text-muted-foreground uppercase">Registros recientes</h3>
            {autonomyRecords.slice(-5).reverse().map((r) => (
              <div key={r.id} className="p-3 bg-card border border-border rounded-lg flex items-center justify-between cursor-pointer hover:border-primary/50" onClick={() => { setSavedRecord(r); setPhase("saved"); }}>
                <div>
                  <span className="font-mono text-sm text-foreground">{r.bankName}</span>
                  <span className="text-xs text-muted-foreground ml-2">{new Date(r.date).toLocaleString()}</span>
                </div>
                <Eye className="w-4 h-4 text-muted-foreground" />
              </div>
            ))}
          </div>
        )}
      </div>

      <ExportDialog
        open={showExport}
        onClose={() => setShowExport(false)}
        data={exportData}
        defaultFileName={`autonomia_${bank?.name || "export"}_${dateStamp()}`}
      />
    </div>
  );
}
