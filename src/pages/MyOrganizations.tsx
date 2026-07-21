import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/store/AppContext";
import { PageHeader } from "@/components/PageHeader";
import { Lock, Users, Copy, CheckCircle } from "lucide-react";

export default function MyOrganizations() {
  const navigate = useNavigate();
  const { organizations, setCurrentOrganizationId, user } = useApp();
  const [copied, setCopied] = useState<string | null>(null);

  const myOrgs = organizations.filter((org) => 
    org.members.some((m) => m.userId === user?.name)
  );

  const isAdmin = (orgId: string) => {
    const org = organizations.find((o) => o.id === orgId);
    return org?.members.some((m) => m.userId === user?.name && m.role === "admin");
  };

  const handleSelectOrganization = (orgId: string) => {
    setCurrentOrganizationId(orgId);
    navigate("/dashboard");
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="min-h-screen bg-background">
      <PageHeader 
        title="Mis Organizaciones" 
        subtitle={myOrgs.length > 0 ? `Perteneces a ${myOrgs.length} organización(es)` : "Aún no perteneces a ninguna"}
        backTo="/welcome" 
      />
      
      <div className="p-4 max-w-4xl mx-auto space-y-6">
        {myOrgs.length === 0 ? (
          <div className="bg-card border border-border/50 rounded-3xl p-12 text-center space-y-4">
            <Users className="w-16 h-16 text-muted-foreground mx-auto opacity-50" />
            <div>
              <h3 className="text-lg font-bold text-foreground">Sin organizaciones</h3>
              <p className="text-sm text-muted-foreground mt-2">
                Crea una nueva organización o únete a una existente para comenzar.
              </p>
            </div>
            <div className="flex gap-3 justify-center flex-wrap">
              <button
                onClick={() => navigate("/organizations/create")}
                className="px-6 py-3 bg-primary text-primary-foreground rounded-2xl font-bold font-mono text-sm hover:bg-primary/90 transition-colors"
              >
                Crear organización
              </button>
              <button
                onClick={() => navigate("/organizations/join")}
                className="px-6 py-3 bg-secondary/20 text-foreground rounded-2xl font-bold font-mono text-sm hover:bg-secondary/30 transition-colors"
              >
                Unirse
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {myOrgs.map((org) => {
              const userRole = org.members.find((m) => m.userId === user?.name)?.role;
              const isUserAdmin = userRole === "admin";

              return (
                <div
                  key={org.id}
                  className="bg-card border border-border rounded-3xl p-6 hover:border-primary/60 transition-all"
                >
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-xl font-bold text-foreground font-mono">{org.name}</h3>
                        {org.description && (
                          <p className="text-sm text-muted-foreground mt-1">{org.description}</p>
                        )}
                      </div>
                      {isUserAdmin && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-primary/10 text-primary text-xs font-bold">
                          <Lock className="w-3 h-3" />
                          Admin
                        </span>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        {org.members.length} miembro{org.members.length !== 1 ? "s" : ""}
                      </div>
                      {isUserAdmin && (
                        <div className="flex items-center gap-1 cursor-pointer hover:text-foreground" onClick={() => handleCopyCode(org.inviteCode)}>
                          {copied === org.inviteCode ? (
                            <>
                              <CheckCircle className="w-4 h-4" />
                              Copiado
                            </>
                          ) : (
                            <>
                              <Copy className="w-4 h-4" />
                              {org.inviteCode}
                            </>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Buttons */}
                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={() => handleSelectOrganization(org.id)}
                        className="flex-1 p-3 bg-primary text-primary-foreground rounded-2xl font-bold font-mono text-sm hover:bg-primary/90 transition-colors"
                      >
                        Acceder
                      </button>
                      {isUserAdmin && (
                        <button
                          onClick={() => navigate(`/organizations/${org.id}/admin`)}
                          className="flex-1 p-3 bg-secondary/20 text-foreground rounded-2xl font-bold font-mono text-sm hover:bg-secondary/30 transition-colors"
                        >
                          Administrar
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 justify-center flex-wrap">
          <button
            onClick={() => navigate("/organizations/create")}
            className="px-6 py-3 bg-primary text-primary-foreground rounded-2xl font-bold font-mono text-sm hover:bg-primary/90 transition-colors"
          >
            + Crear organización
          </button>
          <button
            onClick={() => navigate("/organizations/join")}
            className="px-6 py-3 bg-secondary/20 text-foreground rounded-2xl font-bold font-mono text-sm hover:bg-secondary/30 transition-colors"
          >
            + Unirse a organizacion
          </button>
        </div>
      </div>
    </div>
  );
}
