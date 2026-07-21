import { useState, useRef } from "react";
import { useApp } from "@/store/AppContext";
import { PageHeader } from "@/components/PageHeader";
import { ExportDialog } from "@/components/ExportDialog";
import { Save, Download, Eye, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import type { MotorRecord } from "@/store/useAppStore";

const emptyMotor = (): Omit<MotorRecord, "id" | "date"> => ({
  equipment: "",
  performer: "",
  responsible: "",
  motorData: { power: "", speed: "", serialNumber: "", voltage: "380", frequency: "50", current: "", phases: "3", bearings: "" },
  motorInsulationToGround: "",
  cableInsulation: { rToGround: "", sToGround: "", tToGround: "", rToS: "", rToT: "", sToT: "" },
  windingResistance: { rToS: "", rToT: "", sToT: "" },
  windingInductance: { rToS: "", rToT: "", sToT: "" },
  heaterResistance: { ohmic: "", h1ToGround: "", h2ToGround: "", h1ToH2: "" },
  terminalBoxStatus: "",
  terminalBoxObservation: "",
  fanStatus: "",
  fanObservation: "",
  consumptionR: "",
  consumptionS: "",
  consumptionT: "",
  observations: "",
});

function dateStamp() {
  return new Date().toISOString().slice(0, 10);
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-6 mb-3 pb-2 border-b-2 border-primary/30">
      <h3 className="text-sm font-mono font-bold text-primary uppercase tracking-wider">{children}</h3>
    </div>
  );
}

function FieldRow({ label, value, onChange, unit, placeholder, inputRef, onKeyDown }: {
  label: string; value: string; onChange: (v: string) => void; unit?: string; placeholder?: string;
  inputRef?: React.Ref<HTMLInputElement>; onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="min-w-[120px] text-sm font-mono text-muted-foreground shrink-0">{label}</span>
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        onKeyDown={onKeyDown}
        className="flex-1 p-3 bg-input border border-border rounded-lg text-foreground font-mono text-center focus:border-primary outline-none"
        inputMode="decimal"
      />
      {unit && <span className="text-xs font-mono text-muted-foreground w-12 shrink-0">{unit}</span>}
    </div>
  );
}

function StatusSelector({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="min-w-[120px] text-sm font-mono text-muted-foreground shrink-0">{label}</span>
      <div className="flex gap-2 flex-1">
        {["OK", "NOK"].map((opt) => (
          <button
            key={opt}
            onClick={() => onChange(opt)}
            className={`flex-1 p-3 rounded-lg font-bold font-mono border-2 transition-colors active:scale-95 ${
              value === opt
                ? opt === "OK" ? "bg-accent text-accent-foreground border-accent" : "bg-destructive text-destructive-foreground border-destructive"
                : "bg-input border-border text-muted-foreground"
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Motors() {
  const { motorRecords, addMotorRecord, updateMotorRecord } = useApp();
  const [form, setForm] = useState(emptyMotor());
  const [showExport, setShowExport] = useState(false);
  const [savedRecord, setSavedRecord] = useState<MotorRecord | null>(null);
  const [viewMode, setViewMode] = useState(false);

  // All field refs for Enter navigation
  const fieldRefs = useRef<(HTMLInputElement | null)[]>([]);
  let fieldIndex = 0;

  const getNextRef = () => {
    const idx = fieldIndex++;
    return {
      inputRef: (el: HTMLInputElement | null) => { fieldRefs.current[idx] = el; },
      onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
          e.preventDefault();
          fieldRefs.current[idx + 1]?.focus();
        }
      },
    };
  };

  // Reset fieldIndex each render
  fieldIndex = 0;

  const set = <K extends keyof typeof form>(key: K, val: (typeof form)[K]) =>
    setForm((prev) => ({ ...prev, [key]: val }));

  const setNested = <K extends keyof typeof form>(key: K, subKey: string, val: string) =>
    setForm((prev) => ({ ...prev, [key]: { ...(prev[key] as any), [subKey]: val } }));

  const handleSave = () => {
    const record: MotorRecord = {
      ...form,
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
    };
    addMotorRecord(record);
    setSavedRecord(record);
    setViewMode(true);
    toast.success("✓ Ensayo de motor guardado");
  };

  const handleNewTest = () => {
    setForm(emptyMotor());
    setSavedRecord(null);
    setViewMode(false);
  };

  const calcDeviation = (vals: string[]) => {
    const nums = vals.map(Number).filter((n) => n > 0);
    if (nums.length < 2) return null;
    const avg = nums.reduce((a, b) => a + b, 0) / nums.length;
    const maxDev = Math.max(...nums.map((n) => Math.abs(n - avg)));
    return avg > 0 ? ((maxDev / avg) * 100).toFixed(1) : null;
  };

  const resDeviation = calcDeviation([form.windingResistance.rToS, form.windingResistance.rToT, form.windingResistance.sToT]);
  const indDeviation = calcDeviation([form.windingInductance.rToS, form.windingInductance.rToT, form.windingInductance.sToT]);

  // Export ALL data clearly
  const exportData = motorRecords.map((r) => ({
    Equipo: r.equipment,
    Fecha: new Date(r.date).toLocaleString(),
    "Realizó": r.performer,
    Responsable: r.responsible,
    "Potencia (KW)": r.motorData.power,
    "Velocidad (rpm)": r.motorData.speed,
    "N° Serie": r.motorData.serialNumber,
    "Tensión (V)": r.motorData.voltage,
    "Frecuencia (Hz)": r.motorData.frequency,
    "Corriente (A)": r.motorData.current,
    Fases: r.motorData.phases,
    Rodamientos: r.motorData.bearings,
    "Aisl. Motor a tierra (MΩ)": r.motorInsulationToGround,
    "Cable R a tierra (MΩ)": r.cableInsulation.rToGround,
    "Cable S a tierra (MΩ)": r.cableInsulation.sToGround,
    "Cable T a tierra (MΩ)": r.cableInsulation.tToGround,
    "Cable R-S (MΩ)": r.cableInsulation.rToS,
    "Cable R-T (MΩ)": r.cableInsulation.rToT,
    "Cable S-T (MΩ)": r.cableInsulation.sToT,
    "Res. R-S (mΩ)": r.windingResistance.rToS,
    "Res. R-T (mΩ)": r.windingResistance.rToT,
    "Res. S-T (mΩ)": r.windingResistance.sToT,
    "Ind. R-S (mH)": r.windingInductance.rToS,
    "Ind. R-T (mH)": r.windingInductance.rToT,
    "Ind. S-T (mH)": r.windingInductance.sToT,
    "Calef. Res. Óhmica (Ω)": r.heaterResistance.ohmic,
    "Calef. H1 a tierra (MΩ)": r.heaterResistance.h1ToGround,
    "Calef. H2 a tierra (MΩ)": r.heaterResistance.h2ToGround,
    "Calef. H1-H2 (MΩ)": r.heaterResistance.h1ToH2,
    "Borneras Estado": r.terminalBoxStatus,
    "Borneras Obs.": r.terminalBoxObservation,
    "Ventilador Estado": r.fanStatus,
    "Ventilador Obs.": r.fanObservation,
    "Consumo R (A)": r.consumptionR,
    "Consumo S (A)": r.consumptionS,
    "Consumo T (A)": r.consumptionT,
    Observaciones: r.observations ?? "",
  }));

  // For the saved review mode
  if (viewMode && savedRecord) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <PageHeader title="Motores 380V" subtitle="Resultado del ensayo" />
        <div className="p-4 space-y-3">
          <div className="bg-accent/10 border-2 border-accent/30 rounded-lg p-4 text-center">
            <p className="text-accent font-mono font-bold text-lg">✓ ENSAYO GUARDADO</p>
            <p className="text-xs text-muted-foreground mt-1">Revisá los datos. Tocá cualquier valor para editarlo.</p>
          </div>

          <div className="bg-card border border-border rounded-lg p-3 space-y-1 text-sm font-mono">
            <div className="flex justify-between"><span className="text-muted-foreground">Equipo:</span><span>{savedRecord.equipment}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Realizó:</span><span>{savedRecord.performer}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Responsable:</span><span>{savedRecord.responsible}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Fecha:</span><span>{new Date(savedRecord.date).toLocaleString()}</span></div>
          </div>

          <div className="bg-card border border-border rounded-lg p-3 space-y-1 text-sm font-mono">
            <h4 className="text-xs text-muted-foreground uppercase mb-1">Datos del motor</h4>
            {Object.entries(savedRecord.motorData).map(([k, v]) => (
              <div key={k} className="flex justify-between"><span className="text-muted-foreground">{k}:</span><span>{v}</span></div>
            ))}
          </div>

          <div className="bg-card border border-border rounded-lg p-3 space-y-1 text-sm font-mono">
            <h4 className="text-xs text-muted-foreground uppercase mb-1">Aislación motor</h4>
            <div className="flex justify-between"><span className="text-muted-foreground">A tierra:</span><span>{savedRecord.motorInsulationToGround} MΩ</span></div>
            <h4 className="text-xs text-muted-foreground uppercase mb-1 mt-2">Cables</h4>
            {Object.entries(savedRecord.cableInsulation).map(([k, v]) => (
              <div key={k} className="flex justify-between"><span className="text-muted-foreground">{k}:</span><span>{v} MΩ</span></div>
            ))}
          </div>

          <div className="bg-card border border-border rounded-lg p-3 space-y-1 text-sm font-mono">
            <h4 className="text-xs text-muted-foreground uppercase mb-1">Bobinado - Resistencia</h4>
            {Object.entries(savedRecord.windingResistance).map(([k, v]) => (
              <div key={k} className="flex justify-between"><span className="text-muted-foreground">{k}:</span><span>{v} mΩ</span></div>
            ))}
            <h4 className="text-xs text-muted-foreground uppercase mb-1 mt-2">Bobinado - Inductancia</h4>
            {Object.entries(savedRecord.windingInductance).map(([k, v]) => (
              <div key={k} className="flex justify-between"><span className="text-muted-foreground">{k}:</span><span>{v} mH</span></div>
            ))}
          </div>

          <div className="bg-card border border-border rounded-lg p-3 space-y-1 text-sm font-mono">
            <h4 className="text-xs text-muted-foreground uppercase mb-1">Consumo en servicio</h4>
            <div className="flex justify-between"><span className="text-muted-foreground">R:</span><span>{savedRecord.consumptionR} A</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">S:</span><span>{savedRecord.consumptionS} A</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">T:</span><span>{savedRecord.consumptionT} A</span></div>
          </div>

          {savedRecord.observations && (
            <div className="bg-card border border-border rounded-lg p-3 text-sm font-mono">
              <h4 className="text-xs text-muted-foreground uppercase mb-1">Observaciones</h4>
              <p>{savedRecord.observations}</p>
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
        </div>

        <ExportDialog open={showExport} onClose={() => setShowExport(false)} data={exportData} defaultFileName={`motores_380V_${form.equipment || "export"}_${dateStamp()}`} />
      </div>
    );
  }

  // Build refs array for enter navigation - we need stable indices
  const refs: { inputRef: (el: HTMLInputElement | null) => void; onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void }[] = [];
  for (let i = 0; i < 50; i++) {
    const idx = i;
    refs.push({
      inputRef: (el: HTMLInputElement | null) => { fieldRefs.current[idx] = el; },
      onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
          e.preventDefault();
          // Find next focusable
          for (let j = idx + 1; j < 50; j++) {
            if (fieldRefs.current[j]) {
              fieldRefs.current[j]?.focus();
              break;
            }
          }
        }
      },
    });
  }
  let ri = 0;

  return (
    <div className="min-h-screen bg-background pb-20">
      <PageHeader title="Motores 380V" subtitle="Planilla de toma de datos" />

      <div className="p-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <FieldRow label="Equipo" value={form.equipment} onChange={(v) => set("equipment", v)} {...refs[ri++]} />
          <FieldRow label="Fecha" value={new Date().toLocaleDateString()} onChange={() => {}} />
          <FieldRow label="Realizó" value={form.performer} onChange={(v) => set("performer", v)} {...refs[ri++]} />
          <FieldRow label="Responsable" value={form.responsible} onChange={(v) => set("responsible", v)} {...refs[ri++]} />
        </div>

        <SectionTitle>Datos del motor</SectionTitle>
        <div className="grid grid-cols-2 gap-3">
          <FieldRow label="Potencia" value={form.motorData.power} onChange={(v) => setNested("motorData", "power", v)} unit="KW" {...refs[ri++]} />
          <FieldRow label="Velocidad" value={form.motorData.speed} onChange={(v) => setNested("motorData", "speed", v)} unit="rpm" {...refs[ri++]} />
          <FieldRow label="N° Serie" value={form.motorData.serialNumber} onChange={(v) => setNested("motorData", "serialNumber", v)} {...refs[ri++]} />
          <FieldRow label="Tensión" value={form.motorData.voltage} onChange={(v) => setNested("motorData", "voltage", v)} unit="V" {...refs[ri++]} />
          <FieldRow label="Frecuencia" value={form.motorData.frequency} onChange={(v) => setNested("motorData", "frequency", v)} unit="Hz" {...refs[ri++]} />
          <FieldRow label="Corriente" value={form.motorData.current} onChange={(v) => setNested("motorData", "current", v)} unit="A" {...refs[ri++]} />
          <FieldRow label="Fases" value={form.motorData.phases} onChange={(v) => setNested("motorData", "phases", v)} {...refs[ri++]} />
          <FieldRow label="Rodamientos" value={form.motorData.bearings} onChange={(v) => setNested("motorData", "bearings", v)} {...refs[ri++]} />
        </div>

        <SectionTitle>Mediciones con equipo fuera de servicio</SectionTitle>

        <div className="bg-card border border-border rounded-lg p-3 space-y-2">
          <p className="text-xs font-mono text-muted-foreground">Resistencia de aislación del motor respecto a tierra</p>
          <FieldRow label="Valor medido" value={form.motorInsulationToGround} onChange={(v) => set("motorInsulationToGround", v)} unit="MΩ" {...refs[ri++]} />
          <p className="text-[10px] text-muted-foreground/70 font-mono">Criterio: Valor final mayor a 5 MΩ</p>
        </div>

        <div className="bg-card border border-border rounded-lg p-3 space-y-2">
          <p className="text-xs font-mono text-muted-foreground">Resistencia de aislación de cables de alimentación [MΩ]</p>
          <div className="grid grid-cols-2 gap-2">
            <FieldRow label="R a tierra" value={form.cableInsulation.rToGround} onChange={(v) => setNested("cableInsulation", "rToGround", v)} unit="MΩ" {...refs[ri++]} />
            <FieldRow label="S a tierra" value={form.cableInsulation.sToGround} onChange={(v) => setNested("cableInsulation", "sToGround", v)} unit="MΩ" {...refs[ri++]} />
            <FieldRow label="T a tierra" value={form.cableInsulation.tToGround} onChange={(v) => setNested("cableInsulation", "tToGround", v)} unit="MΩ" {...refs[ri++]} />
            <FieldRow label="Entre R y S" value={form.cableInsulation.rToS} onChange={(v) => setNested("cableInsulation", "rToS", v)} unit="MΩ" {...refs[ri++]} />
            <FieldRow label="Entre R y T" value={form.cableInsulation.rToT} onChange={(v) => setNested("cableInsulation", "rToT", v)} unit="MΩ" {...refs[ri++]} />
            <FieldRow label="Entre S y T" value={form.cableInsulation.sToT} onChange={(v) => setNested("cableInsulation", "sToT", v)} unit="MΩ" {...refs[ri++]} />
          </div>
          <p className="text-[10px] text-muted-foreground/70 font-mono">Criterio: Valor final mayor a 5 MΩ</p>
        </div>

        <div className="bg-card border border-border rounded-lg p-3 space-y-2">
          <p className="text-xs font-mono text-muted-foreground">Bobinado - Resistencia óhmica entre fases [mΩ]</p>
          <div className="grid grid-cols-3 gap-2">
            <FieldRow label="R-S" value={form.windingResistance.rToS} onChange={(v) => setNested("windingResistance", "rToS", v)} unit="mΩ" {...refs[ri++]} />
            <FieldRow label="R-T" value={form.windingResistance.rToT} onChange={(v) => setNested("windingResistance", "rToT", v)} unit="mΩ" {...refs[ri++]} />
            <FieldRow label="S-T" value={form.windingResistance.sToT} onChange={(v) => setNested("windingResistance", "sToT", v)} unit="mΩ" {...refs[ri++]} />
          </div>
          {resDeviation && (
            <p className={`text-xs font-mono ${Number(resDeviation) > 5 ? "text-destructive" : "text-accent"}`}>
              Desviación: {resDeviation}% {Number(resDeviation) > 5 ? "⚠ FUERA DE RANGO" : "✓"}
            </p>
          )}

          <p className="text-xs font-mono text-muted-foreground mt-3">Inductancia entre fases [mH]</p>
          <div className="grid grid-cols-3 gap-2">
            <FieldRow label="R-S" value={form.windingInductance.rToS} onChange={(v) => setNested("windingInductance", "rToS", v)} unit="mH" {...refs[ri++]} />
            <FieldRow label="R-T" value={form.windingInductance.rToT} onChange={(v) => setNested("windingInductance", "rToT", v)} unit="mH" {...refs[ri++]} />
            <FieldRow label="S-T" value={form.windingInductance.sToT} onChange={(v) => setNested("windingInductance", "sToT", v)} unit="mH" {...refs[ri++]} />
          </div>
          {indDeviation && (
            <p className={`text-xs font-mono ${Number(indDeviation) > 5 ? "text-destructive" : "text-accent"}`}>
              Desviación: {indDeviation}% {Number(indDeviation) > 5 ? "⚠ FUERA DE RANGO" : "✓"}
            </p>
          )}
          <p className="text-[10px] text-muted-foreground/70 font-mono">Criterio: desviación máxima 5% entre valores</p>
        </div>

        <div className="bg-card border border-border rounded-lg p-3 space-y-2">
          <p className="text-xs font-mono text-muted-foreground">Resistencia de calefacción</p>
          <FieldRow label="Res. óhmica" value={form.heaterResistance.ohmic} onChange={(v) => setNested("heaterResistance", "ohmic", v)} unit="Ω" {...refs[ri++]} />
          <p className="text-xs font-mono text-muted-foreground mt-2">Aislación [MΩ]</p>
          <div className="grid grid-cols-2 gap-2">
            <FieldRow label="H1 a tierra" value={form.heaterResistance.h1ToGround} onChange={(v) => setNested("heaterResistance", "h1ToGround", v)} unit="MΩ" {...refs[ri++]} />
            <FieldRow label="H2 a tierra" value={form.heaterResistance.h2ToGround} onChange={(v) => setNested("heaterResistance", "h2ToGround", v)} unit="MΩ" {...refs[ri++]} />
            <FieldRow label="H1 y H2" value={form.heaterResistance.h1ToH2} onChange={(v) => setNested("heaterResistance", "h1ToH2", v)} unit="MΩ" {...refs[ri++]} />
          </div>
          <p className="text-[10px] text-muted-foreground/70 font-mono">Criterio: Valor final mayor a 5 MΩ</p>
        </div>

        <div className="bg-card border border-border rounded-lg p-3 space-y-3">
          <p className="text-xs font-mono text-muted-foreground">Inspección de caja de borneras / terminales</p>
          <StatusSelector label="Estado" value={form.terminalBoxStatus} onChange={(v) => set("terminalBoxStatus", v)} />
          <FieldRow label="Observación" value={form.terminalBoxObservation} onChange={(v) => set("terminalBoxObservation", v)} {...refs[ri++]} />
        </div>

        <div className="bg-card border border-border rounded-lg p-3 space-y-3">
          <p className="text-xs font-mono text-muted-foreground">Inspección de ventilador</p>
          <StatusSelector label="Estado" value={form.fanStatus} onChange={(v) => set("fanStatus", v)} />
          <FieldRow label="Observación" value={form.fanObservation} onChange={(v) => set("fanObservation", v)} {...refs[ri++]} />
        </div>

        <SectionTitle>Mediciones con equipo en servicio</SectionTitle>

        <div className="bg-card border border-border rounded-lg p-3 space-y-2">
          <p className="text-xs font-mono text-muted-foreground">Consumo [A]</p>
          <div className="grid grid-cols-3 gap-2">
            <FieldRow label="Fase R" value={form.consumptionR} onChange={(v) => set("consumptionR", v)} unit="A" {...refs[ri++]} />
            <FieldRow label="Fase S" value={form.consumptionS} onChange={(v) => set("consumptionS", v)} unit="A" {...refs[ri++]} />
            <FieldRow label="Fase T" value={form.consumptionT} onChange={(v) => set("consumptionT", v)} unit="A" {...refs[ri++]} />
          </div>
          <p className="text-[10px] text-muted-foreground/70 font-mono">
            Criterio: Corrientes menores a la nominal ({form.motorData.current || "—"} A) y equilibradas entre fases
          </p>
        </div>

        <div>
          <label className="block text-sm text-muted-foreground mb-1">Observaciones generales</label>
          <textarea
            value={form.observations || ""}
            onChange={(e) => set("observations", e.target.value)}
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

        {/* Recent records */}
        {motorRecords.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-mono text-muted-foreground uppercase">Registros recientes</h3>
            {motorRecords.slice(-5).reverse().map((r) => (
              <div key={r.id} className="p-3 bg-card border border-border rounded-lg flex items-center justify-between cursor-pointer hover:border-primary/50" onClick={() => { setSavedRecord(r); setViewMode(true); }}>
                <div>
                  <span className="font-mono text-sm text-foreground">{r.equipment}</span>
                  <span className="text-xs text-muted-foreground ml-2">{new Date(r.date).toLocaleString()}</span>
                </div>
                <Eye className="w-4 h-4 text-muted-foreground" />
              </div>
            ))}
          </div>
        )}
      </div>

      <ExportDialog open={showExport} onClose={() => setShowExport(false)} data={exportData} defaultFileName={`motores_380V_${form.equipment || "export"}_${dateStamp()}`} />
    </div>
  );
}
