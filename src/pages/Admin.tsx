import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/store/AppContext";
import { PageHeader } from "@/components/PageHeader";
import { Database, Mail, Trash2, User, Save, Languages } from "lucide-react";
import { toast } from "sonner";

export default function Admin() {
  const navigate = useNavigate();
  const { user, loginUser, banks, addBank, deleteBank, contacts, addContact, deleteContact } = useApp();
  const [language, setLanguage] = useState("es");
  const [view, setView] = useState<"menu" | "banks" | "contacts" | "user">("menu");
  const [newBankName, setNewBankName] = useState("");
  const [newBankCells, setNewBankCells] = useState("");
  const [newBankVoltage, setNewBankVoltage] = useState("");
  const [newContactName, setNewContactName] = useState("");
  const [newContactEmail, setNewContactEmail] = useState("");
  const [userName, setUserName] = useState(user?.name ?? "");
  const [userEmail, setUserEmail] = useState(user?.email ?? "");

  const handleAddBank = () => {
    if (!newBankName.trim() || !newBankCells) return;
    addBank({
      id: crypto.randomUUID(),
      name: newBankName,
      cellCount: parseInt(newBankCells),
      nominalVoltage: parseFloat(newBankVoltage) || 0,
    });
    setNewBankName("");
    setNewBankCells("");
    setNewBankVoltage("");
  };

  const handleAddContact = () => {
    if (!newContactName.trim() || !newContactEmail.trim()) return;
    addContact({
      id: crypto.randomUUID(),
      name: newContactName,
      email: newContactEmail,
    });
    setNewContactName("");
    setNewContactEmail("");
  };

  const handleSaveUser = () => {
    if (!userName.trim()) {
      toast.error("El nombre es obligatorio");
      return;
    }
    loginUser({ name: userName.trim(), email: userEmail.trim() || undefined });
    toast.success("Información de usuario actualizada");
    setView("menu");
  };

  if (view === "menu") {
    return (
      <div className="min-h-screen bg-background">
        <PageHeader title="Administración" backTo="/dashboard" />
        <div className="p-4 grid grid-cols-2 gap-4">
          <button
            onClick={() => setView("user")}
            className="flex flex-col items-center justify-center gap-3 p-8 rounded-lg bg-card border-2 border-border hover:border-primary/50 transition-all active:scale-95"
          >
            <User className="w-10 h-10 text-primary" />
            <span className="text-sm font-bold font-mono text-foreground uppercase">Usuario</span>
          </button>
          <button
            onClick={() => setView("banks")}
            className="flex flex-col items-center justify-center gap-3 p-8 rounded-lg bg-card border-2 border-border hover:border-primary/50 transition-all active:scale-95"
          >
            <Database className="w-10 h-10 text-primary" />
            <span className="text-sm font-bold font-mono text-foreground uppercase">Bancos de baterías</span>
          </button>
          <button
            onClick={() => setView("contacts")}
            className="flex flex-col items-center justify-center gap-3 p-8 rounded-lg bg-card border-2 border-border hover:border-primary/50 transition-all active:scale-95"
          >
            <Mail className="w-10 h-10 text-primary" />
            <span className="text-sm font-bold font-mono text-foreground uppercase">Emails</span>
          </button>
        </div>
      </div>
    );
  }

  if (view === "banks") {
    return (
      <div className="min-h-screen bg-background">
        <PageHeader title="Gestión de Bancos" backTo="/admin" onBack={() => setView("menu")} />
        <div className="p-4 space-y-4">
          <div className="space-y-3 bg-card p-4 rounded-lg border border-border">
            <input
              type="text"
              value={newBankName}
              onChange={(e) => setNewBankName(e.target.value)}
              placeholder="Nombre del banco"
              className="w-full p-3 bg-input border border-border rounded-lg text-foreground font-mono"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                value={newBankCells}
                onChange={(e) => setNewBankCells(e.target.value)}
                placeholder="Nº celdas"
                className="p-3 bg-input border border-border rounded-lg text-foreground font-mono"
                inputMode="numeric"
              />
              <input
                type="number"
                value={newBankVoltage}
                onChange={(e) => setNewBankVoltage(e.target.value)}
                placeholder="V nominal"
                className="p-3 bg-input border border-border rounded-lg text-foreground font-mono"
                inputMode="decimal"
              />
            </div>
            <button
              onClick={handleAddBank}
              className="w-full p-4 bg-accent text-accent-foreground rounded-lg font-bold font-mono active:scale-95 transition-transform"
            >
              AGREGAR BANCO
            </button>
          </div>
          {banks.map((b) => (
            <div key={b.id} className="flex items-center justify-between p-4 bg-card border border-border rounded-lg">
              <div>
                <span className="font-mono font-bold text-foreground">{b.name}</span>
                <span className="text-sm text-muted-foreground ml-2">{b.cellCount} celdas · {b.nominalVoltage}V</span>
              </div>
              <button onClick={() => deleteBank(b.id)} className="p-2 text-destructive hover:bg-destructive/10 rounded-lg">
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          ))}
        </div>
        <div className="p-4">
          <button onClick={() => setView("menu")} className="w-full p-4 bg-secondary text-foreground rounded-lg font-bold font-mono">
            ← VOLVER
          </button>
        </div>
      </div>
    );
  }

  if (view === "contacts") {
    return (
      <div className="min-h-screen bg-background">
        <PageHeader title="Contactos Email" backTo="/admin" onBack={() => setView("menu")} />
        <div className="p-4 space-y-4">
          <div className="space-y-3 bg-card p-4 rounded-lg border border-border">
            <input
              type="text"
              value={newContactName}
              onChange={(e) => setNewContactName(e.target.value)}
              placeholder="Nombre"
              className="w-full p-3 bg-input border border-border rounded-lg text-foreground font-mono"
            />
            <input
              type="email"
              value={newContactEmail}
              onChange={(e) => setNewContactEmail(e.target.value)}
              placeholder="email@ejemplo.com"
              className="w-full p-3 bg-input border border-border rounded-lg text-foreground font-mono"
            />
            <button
              onClick={handleAddContact}
              className="w-full p-4 bg-accent text-accent-foreground rounded-lg font-bold font-mono active:scale-95 transition-transform"
            >
              AGREGAR CONTACTO
            </button>
          </div>
          {contacts.map((c) => (
            <div key={c.id} className="flex items-center justify-between p-4 bg-card border border-border rounded-lg">
              <div>
                <span className="font-mono font-bold text-foreground">{c.name}</span>
                <span className="text-sm text-muted-foreground ml-2">{c.email}</span>
              </div>
              <button onClick={() => deleteContact(c.id)} className="p-2 text-destructive hover:bg-destructive/10 rounded-lg">
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          ))}
        </div>
        <div className="p-4">
          <button onClick={() => setView("menu")} className="w-full p-4 bg-secondary text-foreground rounded-lg font-bold font-mono">
            ← VOLVER
          </button>
        </div>
      </div>
    );
  }

  if (view === "user") {
    return (
      <div className="min-h-screen bg-background">
        <PageHeader title="Perfil de usuario" backTo="/admin" onBack={() => setView("menu")} />
        <div className="p-4 space-y-4">
          <div className="bg-card rounded-3xl border border-border p-6 space-y-4">
            <div>
              <h2 className="text-xl font-bold text-foreground font-mono">Tu información</h2>
              <p className="text-sm text-muted-foreground mt-1">Edita tu nombre y correo para asociar los cambios a tu usuario.</p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-muted-foreground mb-2">Nombre</label>
                <input
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="w-full p-4 bg-input border border-border rounded-xl text-foreground font-mono"
                  placeholder="Nombre completo"
                />
              </div>
              <div>
                <label className="block text-sm text-muted-foreground mb-2">Email</label>
                <input
                  type="email"
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  className="w-full p-4 bg-input border border-border rounded-xl text-foreground font-mono"
                  placeholder="correo@empresa.com"
                />
              </div>
            </div>
            <button
              onClick={handleSaveUser}
              className="w-full p-4 bg-primary text-primary-foreground rounded-3xl font-bold font-mono hover:bg-primary/90 transition-colors"
            >
              <Save className="w-5 h-5 inline mr-2" />
              GUARDAR USUARIO
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
