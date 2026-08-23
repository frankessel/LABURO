import { useState, useRef, useCallback, useMemo } from "react";
import { useApp } from "@/store/AppContext";
import { PageHeader } from "@/components/PageHeader";
import { ExportDialog } from "@/components/ExportDialog";
import { Save, Download, ArrowRight, Eye, Pencil, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import type { BatteryRecord } from "@/store/useAppStore";

type Phase = "voltages" | "densities" | "totals" | "saved";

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

export default function Batteries() {
  const { banks, batteryRecords, addBatteryRecord, updateBatteryRecord, addBank } = useApp();
  const [selectedBank, setSelectedBank] = useState("");
  const [cellVoltages, setCellVoltages] = useState<number[]>([]);
  const [showBankHint, setShowBankHint] = useState(true);
  const [showCreateBank, setShowCreateBank] = useState(false);
  const [newBankName, setNewBankName] = useState("");
  const [newBankCells, setNewBankCells] = useState("");
  const [newBankVoltage, setNewBankVoltage] = useState("");
  const [rawInputs, setRawInputs] = useState<string[]>([]);
  const [trend, setTrend] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("voltages");

  const [densityCells, setDensityCells] = useState<number[]>([]);
  const [densityValues, setDensityValues] = useState<string[]>([]);

  const [totalVCA, setTotalVCA] = useState("");
  const [totalVDC, setTotalVDC] = useState("");
  const [currentACA, setCurrentACA] = useState("");
  const [currentADC, setCurrentADC] = useState("");
  const [ambientTemperature, setAmbientTemperature] = useState("");
  const [electrolyteTemperature, setElectrolyteTemperature] = useState("");
  const [observations, setObservations] = useState("");
  const [showExport, setShowExport] = useState(false);

  // Review/edit after save
  const [savedRecord, setSavedRecord] = useState<BatteryRecord | null>(null);
  const [editingField, setEditingField] = useState<string | null>(null);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const densityRefs = useRef<(HTMLInputElement | null)[]>([]);
  const totalsRefs = useRef<(HTMLInputElement | null)[]>([]);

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
    setCellVoltages(new Array(bankValue.cellCount).fill(0));
    setRawInputs(new Array(bankValue.cellCount).fill(""));
    setTrend(null);
    setPhase("voltages");
    setDensityCells([]);
    setDensityValues([]);
    setSavedRecord(null);
    setTimeout(() => inputRefs.current[0]?.focus(), 100);
  };

  const handleSelectBank = (bankId: string) => {
    setSelectedBank(bankId);
    const b = banks.find((x) => x.id === bankId);
    if (b) {
      setCellVoltages(new Array(b.cellCount).fill(0));
      setRawInputs(new Array(b.cellCount).fill(""));
      setTrend(null);
      setPhase("voltages");
      setDensityCells([]);
      setDensityValues([]);
      setSavedRecord(null);
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    }
  };

  const handleVoltageKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const raw = rawInputs[index];
      const { value, newTrend } = parseVoltageInput(raw, trend);
      const newVoltages = [...cellVoltages];
      newVoltages[index] = value;
      setCellVoltages(newVoltages);
      setTrend(newTrend);

      const newRaws = [...rawInputs];
      newRaws[index] = value > 0 ? value.toFixed(3) : "";
      setRawInputs(newRaws);

      if (index < cellVoltages.length - 1) {
        inputRefs.current[index + 1]?.focus();
      } else {
        toast.success("✓ Tensiones completas — Pasando a densidades");
        generateDensitySample();
      }
    }
  };

  const generateDensitySample = useCallback(() => {
    if (!bank) return;
    const count = Math.min(10, bank.cellCount);
    const indices: number[] = [];
    const available = Array.from({ length: bank.cellCount }, (_, i) => i);
    for (let i = 0; i < count; i++) {
      const pick = Math.floor(Math.random() * available.length);
      indices.push(available.splice(pick, 1)[0]);
    }
    indices.sort((a, b) => a - b);
    setDensityCells(indices);
    setDensityValues(new Array(count).fill(""));
    setPhase("densities");
    setTimeout(() => densityRefs.current[0]?.focus(), 100);
  }, [bank]);

  const handleDensityKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      // Auto-format on enter
      const parsed = parseDensityInput(densityValues[index]);
      if (parsed > 0) {
        const newVals = [...densityValues];
        newVals[index] = parsed.toFixed(3);
        setDensityValues(newVals);
      }
      if (index < densityCells.length - 1) {
        densityRefs.current[index + 1]?.focus();
      } else {
        toast.success("✓ Densidades completas — Pasando a totales");
        setPhase("totals");
        setTimeout(() => totalsRefs.current[0]?.focus(), 100);
      }
    }
  };

  const handleTotalsKeyDown = (nextIndex: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (nextIndex < 5) {
        totalsRefs.current[nextIndex]?.focus();
      }
    }
  };

  const handleSave = () => {
    if (!bank) return;
    const densities = densityCells.map((cellIdx, i) => ({
      cellIndex: cellIdx,
      value: parseDensityInput(densityValues[i]),
    }));
    const record: BatteryRecord = {
      id: crypto.randomUUID(),
      bankId: bank.id,
      bankName: bank.name,
      date: new Date().toISOString(),
      cellVoltages,
      densities,
      totalVCA: parseFloat(totalVCA) || 0,
      totalVDC: parseFloat(totalVDC) || 0,
      currentACA: parseFloat(currentACA) || 0,
      currentADC: parseFloat(currentADC) || 0,
      ambientTemperature: ambientTemperature ? parseFloat(ambientTemperature) : undefined,
      electrolyteTemperature: electrolyteTemperature ? parseFloat(electrolyteTemperature) : undefined,
      observations: observations || undefined,
    };
    addBatteryRecord(record);
    setSavedRecord(record);
    setPhase("saved");
    toast.success("✓ Ensayo guardado correctamente");
  };

  const handleNewTest = () => {
    if (!bank) return;
    setCellVoltages(new Array(bank.cellCount).fill(0));
    setRawInputs(new Array(bank.cellCount).fill(""));
    setTrend(null);
    setPhase("voltages");
    setDensityCells([]);
    setDensityValues([]);
    setTotalVCA("");
    setTotalVDC("");
    setCurrentACA("");
    setCurrentADC("");
    setAmbientTemperature("");
    setElectrolyteTemperature("");
    setObservations("");
    setSavedRecord(null);
    setTimeout(() => inputRefs.current[0]?.focus(), 100);
  };

  const updateSavedVoltage = (index: number, rawValue: string) => {
    if (!savedRecord) return;
    const val = parseFloat(rawValue) || 0;
    const newVoltages = [...savedRecord.cellVoltages];
    newVoltages[index] = val;
    const updated = { ...savedRecord, cellVoltages: newVoltages };
    setSavedRecord(updated);
    updateBatteryRecord(updated);
  };

  const updateSavedDensity = (index: number, rawValue: string) => {
    if (!savedRecord) return;
    const val = parseFloat(rawValue) || 0;
    const newDensities = savedRecord.densities.map((d, i) => i === index ? { ...d, value: val } : d);
    const updated = { ...savedRecord, densities: newDensities };
    setSavedRecord(updated);
    updateBatteryRecord(updated);
  };

  const updateSavedField = (field: string, value: string) => {
    if (!savedRecord) return;
    let updatedValue: any = value;
    if (["totalVCA", "totalVDC", "currentACA", "currentADC", "ambientTemperature", "electrolyteTemperature"].includes(field)) {
      updatedValue = value.trim() === "" ? undefined : parseFloat(value) || 0;
    }
    if (field === "temperature") {
      updatedValue = value.trim() === "" ? undefined : parseFloat(value) || 0;
    }
    const updated = { ...savedRecord, [field]: updatedValue };
    setSavedRecord(updated);
    updateBatteryRecord(updated);
    toast.success("Campo actualizado");
  };

  // Export ALL data
  const exportData = batteryRecords.map((r) => {
    const row: Record<string, any> = {
      Banco: r.bankName,
      Fecha: new Date(r.date).toLocaleString(),
    };
    r.cellVoltages.forEach((v, i) => { row[`Tensión C${i + 1}`] = v.toFixed(3); });
    (r.densities || []).forEach((d) => { row[`Densidad C${d.cellIndex + 1}`] = d.value.toFixed(3); });
    row["VCA"] = r.totalVCA;
    row["VDC"] = r.totalVDC;
    row["ACA"] = r.currentACA;
    row["ADC"] = r.currentADC;
    row["Temp. ambiente °C"] = r.ambientTemperature ?? r.temperature ?? "";
    row["Temp. electrolito °C"] = r.electrolyteTemperature ?? "";
    row["Observaciones"] = r.observations ?? "";
    return row;
  });

  const sanitizeFileName = (value: string) =>
    value
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_\-]/g, "");

  const exportFileName = `baterias_${sanitizeFileName(bank?.name || savedRecord?.bankName || "banco")}_${dateStamp()}`;

  return (
    <div className="min-h-screen bg-background pb-20">
      <PageHeader title="Baterías" subtitle="Medición de tensión por celda" />

      <div className="p-4">
        {(showBankHint && (!selectedBank || banks.length === 0)) && (
          <div className="relative rounded-[2rem] border border-secondary/30 bg-secondary/10 p-6 text-sm text-secondary shadow-lg">
            <div className="flex items-start gap-4">
              <div className="rounded-full bg-secondary/20 p-3 text-secondary">
                <span className="text-xl font-bold">!</span>
              </div>
              <div className="flex-1">
                <p className="font-bold text-lg text-foreground">Necesitas un banco para comenzar</p>
                <p className="mt-2 text-muted-foreground">Crea uno nuevo aquí mismo o selecciona uno existente para continuar.</p>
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
          Si no ves el banco correcto, créalo desde esta pantalla y sigue con la medición.
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Bank selector */}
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
              <p className="text-xs text-muted-foreground">Úsalo para registrar un banco antes del ensayo.</p>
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

        {/* ===== PHASE: VOLTAGES ===== */}
        {bank && phase === "voltages" && (
          <>
            <div className="flex items-center gap-2 text-sm font-mono">
              <span className="px-3 py-1 bg-primary text-primary-foreground rounded font-bold">1. TENSIONES</span>
              <ArrowRight className="w-4 h-4 text-muted-foreground" />
              <span className="text-muted-foreground">2. Densidades</span>
              <ArrowRight className="w-4 h-4 text-muted-foreground" />
              <span className="text-muted-foreground">3. Totales</span>
            </div>

            {trend && (
              <div className="text-xs font-mono text-info bg-info/10 px-3 py-2 rounded-lg">
                Tendencia activa: {trend}__ — Escribí 2 dígitos para completar
              </div>
            )}

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {cellVoltages.map((v, i) => (
                <div key={i} className="relative">
                  <label className="absolute top-1 left-2 text-[10px] text-muted-foreground font-mono">C{i + 1}</label>
                  <input
                    ref={(el) => { inputRefs.current[i] = el; }}
                    type="text"
                    value={rawInputs[i]}
                    onChange={(e) => {
                      const newRaws = [...rawInputs];
                      newRaws[i] = e.target.value;
                      setRawInputs(newRaws);
                    }}
                    onKeyDown={(e) => handleVoltageKeyDown(i, e)}
                    className="w-full pt-5 pb-2 px-2 bg-input border border-border rounded-lg text-foreground text-center text-lg font-mono focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                    inputMode="decimal"
                    placeholder={trend ? `${trend}__` : "X.XXX"}
                  />
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground font-mono text-center">
              ENTER avanza a la siguiente celda · Al completar todas pasa automáticamente a densidades
            </p>
          </>
        )}

        {/* ===== PHASE: DENSITIES ===== */}
        {bank && phase === "densities" && (
          <>
            <div className="flex items-center gap-2 text-sm font-mono">
              <span className="text-accent">✓ Tensiones</span>
              <ArrowRight className="w-4 h-4 text-muted-foreground" />
              <span className="px-3 py-1 bg-primary text-primary-foreground rounded font-bold">2. DENSIDADES</span>
              <ArrowRight className="w-4 h-4 text-muted-foreground" />
              <span className="text-muted-foreground">3. Totales</span>
            </div>

            <div className="text-xs font-mono text-info bg-info/10 px-3 py-2 rounded-lg">
              Medí densidad de {densityCells.length} celdas al azar — Escribí 4 dígitos (ej: 1220 → 1.220)
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {densityCells.map((cellIdx, i) => (
                <div key={cellIdx} className="relative">
                  <label className="absolute top-1 left-2 text-[10px] text-muted-foreground font-mono">C{cellIdx + 1}</label>
                  <input
                    ref={(el) => { densityRefs.current[i] = el; }}
                    type="text"
                    value={densityValues[i]}
                    onChange={(e) => {
                      const newVals = [...densityValues];
                      newVals[i] = e.target.value;
                      setDensityValues(newVals);
                    }}
                    onKeyDown={(e) => handleDensityKeyDown(i, e)}
                    onBlur={() => {
                      const parsed = parseDensityInput(densityValues[i]);
                      if (parsed > 0) {
                        const newVals = [...densityValues];
                        newVals[i] = parsed.toFixed(3);
                        setDensityValues(newVals);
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
              ENTER avanza · Al completar todas pasa automáticamente a totales
            </p>
          </>
        )}

        {/* ===== PHASE: TOTALS ===== */}
        {bank && phase === "totals" && (
          <>
            <div className="flex items-center gap-2 text-sm font-mono">
              <span className="text-accent">✓ Tensiones</span>
              <ArrowRight className="w-4 h-4 text-muted-foreground" />
              <span className="text-accent">✓ Densidades</span>
              <ArrowRight className="w-4 h-4 text-muted-foreground" />
              <span className="px-3 py-1 bg-primary text-primary-foreground rounded font-bold">3. TOTALES</span>
            </div>

            <div className="bg-card border border-border rounded-lg p-4 space-y-3">
              <h4 className="text-xs font-mono text-muted-foreground uppercase">Tensión total</h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-muted-foreground font-mono mb-1">VCA</label>
                  <input ref={(el) => { totalsRefs.current[0] = el; }} type="text" value={totalVCA} onChange={(e) => setTotalVCA(e.target.value)} onKeyDown={(e) => handleTotalsKeyDown(1, e)} className="w-full p-4 bg-input border-2 border-border rounded-lg text-foreground text-lg font-mono text-center focus:border-primary outline-none" inputMode="decimal" />
                </div>
                <div>
                  <label className="block text-[10px] text-muted-foreground font-mono mb-1">VDC</label>
                  <input ref={(el) => { totalsRefs.current[1] = el; }} type="text" value={totalVDC} onChange={(e) => setTotalVDC(e.target.value)} onKeyDown={(e) => handleTotalsKeyDown(2, e)} className="w-full p-4 bg-input border-2 border-border rounded-lg text-foreground text-lg font-mono text-center focus:border-primary outline-none" inputMode="decimal" />
                </div>
              </div>
              <h4 className="text-xs font-mono text-muted-foreground uppercase mt-4">Corriente</h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-muted-foreground font-mono mb-1">ACA</label>
                  <input ref={(el) => { totalsRefs.current[2] = el; }} type="text" value={currentACA} onChange={(e) => setCurrentACA(e.target.value)} onKeyDown={(e) => handleTotalsKeyDown(3, e)} className="w-full p-4 bg-input border-2 border-border rounded-lg text-foreground text-lg font-mono text-center focus:border-primary outline-none" inputMode="decimal" />
                </div>
                <div>
                  <label className="block text-[10px] text-muted-foreground font-mono mb-1">ADC</label>
                  <input ref={(el) => { totalsRefs.current[3] = el; }} type="text" value={currentADC} onChange={(e) => setCurrentADC(e.target.value)} onKeyDown={(e) => handleTotalsKeyDown(4, e)} className="w-full p-4 bg-input border-2 border-border rounded-lg text-foreground text-lg font-mono text-center focus:border-primary outline-none" inputMode="decimal" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-muted-foreground mb-1">Temp. ambiente (°C)</label>
                <input ref={(el) => { totalsRefs.current[4] = el; }} type="text" value={ambientTemperature} onChange={(e) => setAmbientTemperature(e.target.value)} className="w-full p-4 bg-input border-2 border-border rounded-lg text-foreground text-lg font-mono" inputMode="decimal" />
              </div>
              <div>
                <label className="block text-sm text-muted-foreground mb-1">Temp. electrolito (°C)</label>
                <input ref={(el) => { totalsRefs.current[5] = el; }} type="text" value={electrolyteTemperature} onChange={(e) => setElectrolyteTemperature(e.target.value)} className="w-full p-4 bg-input border-2 border-border rounded-lg text-foreground text-lg font-mono" inputMode="decimal" />
              </div>
            </div>

            <div>
              <label className="block text-sm text-muted-foreground mb-1">Observaciones</label>
              <textarea value={observations} onChange={(e) => setObservations(e.target.value)} className="w-full p-4 bg-input border-2 border-border rounded-lg text-foreground font-mono resize-none" rows={3} />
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

        {/* ===== PHASE: SAVED (Review/Edit) ===== */}
        {bank && phase === "saved" && savedRecord && (
          <>
            <div className="bg-accent/10 border-2 border-accent/30 rounded-lg p-4 text-center">
              <p className="text-accent font-mono font-bold text-lg">✓ ENSAYO GUARDADO</p>
              <p className="text-xs text-muted-foreground mt-1">Revisá los datos. Tocá cualquier valor para editarlo.</p>
            </div>

            {/* Voltages review */}
            <div className="bg-card border border-border rounded-lg p-3">
              <h4 className="text-xs font-mono text-muted-foreground uppercase mb-2">Tensiones por celda</h4>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-1">
                {savedRecord.cellVoltages.map((v, i) => (
                  <div key={i} className="text-center">
                    <span className="text-[10px] text-muted-foreground font-mono">C{i + 1}</span>
                    <input
                      type="text"
                      defaultValue={v.toFixed(3)}
                      onBlur={(e) => updateSavedVoltage(i, e.target.value)}
                      className="w-full text-center text-sm font-mono bg-transparent border border-transparent hover:border-border focus:border-primary rounded p-1 outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Densities review */}
            {savedRecord.densities && savedRecord.densities.length > 0 && (
              <div className="bg-card border border-border rounded-lg p-3">
                <h4 className="text-xs font-mono text-muted-foreground uppercase mb-2">Densidades</h4>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {savedRecord.densities.map((d, i) => (
                    <div key={i} className="text-center">
                      <span className="text-[10px] text-muted-foreground font-mono">C{d.cellIndex + 1}</span>
                      <input
                        type="text"
                        defaultValue={d.value.toFixed(3)}
                        onBlur={(e) => updateSavedDensity(i, e.target.value)}
                        className="w-full text-center text-sm font-mono bg-transparent border border-transparent hover:border-border focus:border-primary rounded p-1 outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Totals review */}
            <div className="bg-card border border-border rounded-lg p-3">
              <h4 className="text-xs font-mono text-muted-foreground uppercase mb-2">Totales</h4>
              <div className="grid grid-cols-2 gap-3 text-sm font-mono">
                <div>
                  <label className="text-[10px] text-muted-foreground">VCA</label>
                  <input
                    type="text"
                    defaultValue={savedRecord.totalVCA}
                    onBlur={(e) => updateSavedField("totalVCA", e.target.value)}
                    className="w-full mt-1 p-2 bg-transparent border border-transparent hover:border-border focus:border-primary rounded font-mono text-right outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground">VDC</label>
                  <input
                    type="text"
                    defaultValue={savedRecord.totalVDC}
                    onBlur={(e) => updateSavedField("totalVDC", e.target.value)}
                    className="w-full mt-1 p-2 bg-transparent border border-transparent hover:border-border focus:border-primary rounded font-mono text-right outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground">ACA</label>
                  <input
                    type="text"
                    defaultValue={savedRecord.currentACA}
                    onBlur={(e) => updateSavedField("currentACA", e.target.value)}
                    className="w-full mt-1 p-2 bg-transparent border border-transparent hover:border-border focus:border-primary rounded font-mono text-right outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground">ADC</label>
                  <input
                    type="text"
                    defaultValue={savedRecord.currentADC}
                    onBlur={(e) => updateSavedField("currentADC", e.target.value)}
                    className="w-full mt-1 p-2 bg-transparent border border-transparent hover:border-border focus:border-primary rounded font-mono text-right outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground">Temp. ambiente °C</label>
                  <input
                    type="text"
                    defaultValue={savedRecord.ambientTemperature?.toString() ?? savedRecord.temperature?.toString() ?? ""}
                    onBlur={(e) => updateSavedField("ambientTemperature", e.target.value)}
                    className="w-full mt-1 p-2 bg-transparent border border-transparent hover:border-border focus:border-primary rounded font-mono text-right outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground">Temp. electrolito °C</label>
                  <input
                    type="text"
                    defaultValue={savedRecord.electrolyteTemperature?.toString() ?? ""}
                    onBlur={(e) => updateSavedField("electrolyteTemperature", e.target.value)}
                    className="w-full mt-1 p-2 bg-transparent border border-transparent hover:border-border focus:border-primary rounded font-mono text-right outline-none"
                  />
                </div>
              </div>
              <div className="mt-3">
                <label className="text-[10px] text-muted-foreground">Observaciones</label>
                <textarea
                  defaultValue={savedRecord.observations ?? ""}
                  onBlur={(e) => updateSavedField("observations", e.target.value)}
                  className="w-full mt-1 p-2 bg-transparent border border-border rounded-lg font-mono text-sm text-foreground outline-none"
                  rows={3}
                />
              </div>
            </div>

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
        {batteryRecords.length > 0 && phase !== "saved" && (
          <div className="space-y-2">
            <h3 className="text-sm font-mono text-muted-foreground uppercase">Registros recientes</h3>
            {batteryRecords.slice(-5).reverse().map((r) => (
              <div key={r.id} className="p-3 bg-card border border-border rounded-lg flex items-center justify-between cursor-pointer hover:border-primary/50" onClick={() => { setSelectedBank(r.bankId); setSavedRecord(r); setPhase("saved"); }}>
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
        defaultFileName={exportFileName}
      />
    </div>
  );
}
