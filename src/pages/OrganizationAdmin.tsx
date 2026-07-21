import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useApp } from "@/store/AppContext";
import { PageHeader } from "@/components/PageHeader";
import { ExportDialog } from "@/components/ExportDialog";
import { buildOrganizationSummary } from "@/utils/organizationAnalytics";
import { Trash2, Shield, User, Check, X, Copy, CheckCircle, Download } from "lucide-react";

export default function OrganizationAdmin() {
  const navigate = useNavigate();
  const { orgId } = useParams();
  const { organizations, membershipRequests, approveRequest, rejectRequest, updateMemberRole, removeMember, user, preventiveRecords, templates } = useApp();
  const [copied, setCopied] = useState(false);
  const [showExport, setShowExport] = useState(false);

  const org = organizations.find((o) => o.id === orgId);
  const isAdmin = org?.members.some((m) => m.userId === user?.name && m.role === "admin");
  const pendingRequests = membershipRequests.filter(
    (r) => r.organizationId === orgId && r.status === "pending"
  );
  const orgRecords = useMemo(
    () => preventiveRecords.filter((record) => record.organizationId === orgId),
    [preventiveRecords, orgId]
  );
  const orgTemplates = useMemo(
    () => templates.filter((template) => template.organizationId === orgId),
    [templates, orgId]
  );
  const summary = useMemo(() => buildOrganizationSummary(orgRecords, orgTemplates), [orgRecords, orgTemplates]);
  const exportData = useMemo(() => orgRecords.map((record) => {
    const row: Record<string, any> = {
      Organización: org?.name ?? orgId,
      Preventivo: record.templateName,
      Fecha: new Date(record.createdAt).toLocaleString(),
      Responsable: record.history?.[record.history.length - 1]?.performedBy ?? user?.name ?? "Usuario",
    };
    orgTemplates.forEach((template) => {
      if (template.id === record.templateId) {
        template.blocks.forEach((block) => {
          if (block.type !== "separator") {
            row[block.name] = record.values[block.id] ?? "";
          }
        });
      }
    });
    return row;
  }), [org?.name, orgId, orgRecords, orgTemplates, user?.name]);

  useEffect(() => {
    if (!org || !isAdmin) {
      navigate("/organizations/list", { replace: true });
    }
  }, [org, isAdmin, navigate]);

  if (!org || !isAdmin) {
    return null;
  }

  const handleCopyCode = () => {
    navigator.clipboard.writeText(org.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleApprove = (requestId: string) => {
    approveRequest(requestId);
  };

  const handleReject = (requestId: string) => {
    rejectRequest(requestId);
  };

  const handleChangeRole = (userId: string, newRole: "admin" | "member") => {
    updateMemberRole(org.id, userId, newRole);
  };

  const handleRemoveMember = (userId: string) => {
    if (window.confirm("¿Estás seguro de que deseas eliminar a este miembro?")) {
      removeMember(org.id, userId);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <PageHeader 
        title={org.name} 
        subtitle="Panel de administración"
        backTo="/organizations/list" 
      />
      
      <div className="p-4 max-w-4xl mx-auto space-y-6">
        <div className="bg-card border border-border rounded-3xl p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-foreground font-mono">Resumen de preventivos</h3>
              <p className="text-sm text-muted-foreground mt-1">Indicadores de actividad y seguimiento para la organización activa.</p>
            </div>
            <button
              onClick={() => setShowExport(true)}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground"
            >
              <Download className="w-4 h-4" />
              Exportar
            </button>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-border/60 bg-background p-4">
              <p className="text-xs uppercase text-muted-foreground">Registros</p>
              <p className="mt-2 text-2xl font-bold text-foreground">{summary.totalRecords}</p>
            </div>
            <div className="rounded-2xl border border-border/60 bg-background p-4">
              <p className="text-xs uppercase text-muted-foreground">Preventivos con datos</p>
              <p className="mt-2 text-2xl font-bold text-foreground">{summary.templatesWithRecords}</p>
            </div>
            <div className="rounded-2xl border border-border/60 bg-background p-4">
              <p className="text-xs uppercase text-muted-foreground">Hallazgos NOK</p>
              <p className="mt-2 text-2xl font-bold text-foreground">{summary.issueCount}</p>
            </div>
          </div>
        </div>

        {/* Invite Code */}
        <div className="bg-card border border-border rounded-3xl p-6">
          <h3 className="text-lg font-bold text-foreground font-mono mb-4">Código de invitación</h3>
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={org.inviteCode}
              readOnly
              className="flex-1 p-4 bg-input border border-border rounded-xl text-foreground font-mono text-sm"
            />
            <button
              onClick={handleCopyCode}
              className="p-4 bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 transition-colors flex items-center gap-2"
            >
              {copied ? (
                <>
                  <CheckCircle className="w-5 h-5" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="w-5 h-5" />
                  Copiar
                </>
              )}
            </button>
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            Comparte este código con otros usuarios para que se unan a tu organización.
          </p>
        </div>

        {/* Pending Requests */}
        {pendingRequests.length > 0 && (
          <div className="bg-card border border-border rounded-3xl p-6">
            <h3 className="text-lg font-bold text-foreground font-mono mb-4">
              Solicitudes pendientes ({pendingRequests.length})
            </h3>
            <div className="space-y-3">
              {pendingRequests.map((request) => (
                <div
                  key={request.id}
                  className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-border/50 bg-background"
                >
                  <div>
                    <p className="text-sm font-bold text-foreground">{request.userName}</p>
                    {request.userEmail && (
                      <p className="text-xs text-muted-foreground">{request.userEmail}</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleApprove(request.id)}
                      className="p-2 bg-green-500/10 text-green-600 rounded-lg hover:bg-green-500/20 transition-colors"
                      title="Aceptar solicitud"
                    >
                      <Check className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleReject(request.id)}
                      className="p-2 bg-red-500/10 text-red-600 rounded-lg hover:bg-red-500/20 transition-colors"
                      title="Rechazar solicitud"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Members */}
        <div className="bg-card border border-border rounded-3xl p-6">
          <h3 className="text-lg font-bold text-foreground font-mono mb-4">
            Miembros ({org.members.length})
          </h3>
          <div className="space-y-3">
            {org.members.map((member) => (
              <div
                key={member.userId}
                className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-border/50 bg-background"
              >
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="text-xs font-bold text-primary">{member.userName.charAt(0).toUpperCase()}</span>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground">{member.userName}</p>
                    {member.userEmail && (
                      <p className="text-xs text-muted-foreground">{member.userEmail}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {member.role === "admin" ? (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-primary/10 text-primary text-xs font-bold">
                      <Shield className="w-3 h-3" />
                      Admin
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-secondary/10 text-secondary text-xs font-bold">
                      <User className="w-3 h-3" />
                      Miembro
                    </span>
                  )}

                  {member.userId !== user?.name && (
                    <div className="flex gap-1">
                      {member.role === "member" ? (
                        <button
                          onClick={() => handleChangeRole(member.userId, "admin")}
                          className="p-2 text-xs font-bold text-foreground hover:bg-primary/10 rounded transition-colors"
                          title="Hacer administrador"
                        >
                          Promover
                        </button>
                      ) : (
                        <button
                          onClick={() => handleChangeRole(member.userId, "member")}
                          className="p-2 text-xs font-bold text-foreground hover:bg-foreground/10 rounded transition-colors"
                          title="Hacer miembro regular"
                        >
                          Degradar
                        </button>
                      )}
                      <button
                        onClick={() => handleRemoveMember(member.userId)}
                        className="p-2 text-red-600 hover:bg-red-500/10 rounded transition-colors"
                        title="Eliminar miembro"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Back Button */}
        <button
          onClick={() => navigate("/organizations/list")}
          className="w-full p-4 bg-secondary/20 text-foreground rounded-3xl font-bold font-mono hover:bg-secondary/30 transition-colors"
        >
          Volver a organizaciones
        </button>
      </div>
      <ExportDialog open={showExport} onClose={() => setShowExport(false)} data={exportData} defaultFileName={`preventivos_${org?.name || orgId}_${new Date().toISOString().slice(0,10)}`} />
    </div>
  );
}
