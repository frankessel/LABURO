import { useState, useEffect, useCallback, useRef } from "react";
import { fetchRemoteCollection, saveRemoteCollection } from "@/api/remoteData";
import { API_BASE_URL } from "@/config";
import { buildPreventiveHistoryEntry, type PreventiveRecordHistoryEntry } from "@/utils/organizationAnalytics";

export interface PreventiveBlock {
  id: string;
  name: string;
  type: "number" | "text" | "checklist" | "select" | "observations" | "separator";
  required: boolean;
  options?: string[];
  placeholder?: string;
  width?: "full" | "half" | "third";
  layoutLine?: number;
}

export interface PreventiveTemplate {
  id: string;
  name: string;
  blocks: PreventiveBlock[];
  createdAt: string;
  ownerId?: string;
  organizationId?: string;
  isHidden?: boolean;
  xlsCell?: string;
  xlsCellMap?: Record<string, string>;
}

export interface PreventiveRecord {
  id: string;
  templateId: string;
  templateName: string;
  values: Record<string, any>;
  createdAt: string;
  ownerId?: string;
  organizationId?: string;
  history?: PreventiveRecordHistoryEntry[];
}

export interface BatteryBank {
  id: string;
  name: string;
  cellCount: number;
  nominalVoltage: number;
  ownerId?: string;
}

export interface BatteryRecord {
  id: string;
  bankId: string;
  bankName: string;
  date: string;
  cellVoltages: number[];
  densities: { cellIndex: number; value: number }[];
  totalVCA: number;
  totalVDC: number;
  currentACA: number;
  currentADC: number;
  ambientTemperature?: number;
  electrolyteTemperature?: number;
  temperature?: string; // Legacy field, kept for backward compatibility
  observations?: string;
  ownerId?: string;
}

export interface AutonomyRecord {
  id: string;
  bankId: string;
  bankName: string;
  date: string;
  hourlyReadings: {
    hour: number;
    cellVoltages: number[];
    totalVoltage: number;
    totalCurrent: number;
  }[];
  initialDensities: { cellIndex: number; value: number }[];
  finalDensities: { cellIndex: number; value: number }[];
  observations?: string;
  ownerId?: string;
}

export interface MotorRecord {
  id: string;
  date: string;
  equipment: string;
  performer: string;
  responsible: string;
  motorData: {
    power: string;
    speed: string;
    serialNumber: string;
    voltage: string;
    frequency: string;
    current: string;
    phases: string;
    bearings: string;
  };
  motorInsulationToGround: string;
  cableInsulation: {
    rToGround: string;
    sToGround: string;
    tToGround: string;
    rToS: string;
    rToT: string;
    sToT: string;
  };
  windingResistance: { rToS: string; rToT: string; sToT: string };
  windingInductance: { rToS: string; rToT: string; sToT: string };
  heaterResistance: { ohmic: string; h1ToGround: string; h2ToGround: string; h1ToH2: string };
  terminalBoxStatus: string;
  terminalBoxObservation: string;
  fanStatus: string;
  fanObservation: string;
  consumptionR: string;
  consumptionS: string;
  consumptionT: string;
  observations?: string;
  ownerId?: string;
}

export interface EmailContact {
  id: string;
  name: string;
  email: string;
  ownerId?: string;
}

export type OrganizationRole = "admin" | "member";

export interface OrganizationMember {
  userId: string;
  userName: string;
  userEmail?: string;
  role: OrganizationRole;
  joinedAt: string;
}

export interface MembershipRequest {
  id: string;
  organizationId: string;
  userId: string;
  userName: string;
  userEmail?: string;
  status: "pending" | "approved" | "rejected";
  requestedAt: string;
}

export interface Organization {
  id: string;
  name: string;
  description?: string;
  createdBy: string;
  createdAt: string;
  members: OrganizationMember[];
  inviteCode: string;
  isPublic: boolean;
}

export interface User {
  name: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
  googleId?: string;
  googleToken?: string;
  microsoftId?: string;
  microsoftToken?: string;
  picture?: string;
}

export interface AppAccount {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  isVerified: boolean;
  verificationCode?: string;
  createdAt: string;
}

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
}

function saveToStorage(key: string, value: any) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function useAppStore() {
  const [templates, setTemplates] = useState<PreventiveTemplate[]>(() =>
    loadFromStorage("preventive_templates", [])
  );
  const [preventiveRecords, setPreventiveRecords] = useState<PreventiveRecord[]>(() =>
    loadFromStorage("preventive_records", [])
  );
  const [banks, setBanks] = useState<BatteryBank[]>(() =>
    loadFromStorage("battery_banks", [])
  );
  const [batteryRecords, setBatteryRecords] = useState<BatteryRecord[]>(() =>
    loadFromStorage("battery_records", [])
  );
  const [autonomyRecords, setAutonomyRecords] = useState<AutonomyRecord[]>(() =>
    loadFromStorage("autonomy_records", [])
  );
  const [motorRecords, setMotorRecords] = useState<MotorRecord[]>(() =>
    loadFromStorage("motor_records", [])
  );
  const [contacts, setContacts] = useState<EmailContact[]>(() =>
    loadFromStorage("email_contacts", [])
  );
  const [accounts, setAccounts] = useState<AppAccount[]>(() =>
    loadFromStorage("app_accounts", [])
  );
  const [verificationState, setVerificationState] = useState<{ email: string; code: string } | null>(
    () => loadFromStorage("app_verification_state", null)
  );
  const [user, setUser] = useState<User | null>(() =>
    loadFromStorage("app_user", null)
  );
  const [organizations, setOrganizations] = useState<Organization[]>(() =>
    loadFromStorage("organizations", [])
  );
  const [membershipRequests, setMembershipRequests] = useState<MembershipRequest[]>(() =>
    loadFromStorage("membership_requests", [])
  );
  const [currentOrganizationId, setCurrentOrganizationId] = useState<string | null>(() =>
    loadFromStorage("current_organization_id", null)
  );
  const isSyncing = useRef(false);

  useEffect(() => {
    if (user && !user.googleToken && !user.microsoftToken) return;

    ;(async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/auth/user`, {
          method: "GET",
          credentials: "include",
        });

        if (!response.ok) return;
        const data = await response.json();
        if (data?.user) {
          setUser(data.user);
        }
      } catch {
        // ignore fetch errors while restoring session
      }
    })();
  }, [user]);

  useEffect(() => saveToStorage("preventive_templates", templates), [templates]);
  useEffect(() => saveToStorage("preventive_records", preventiveRecords), [preventiveRecords]);
  useEffect(() => saveToStorage("battery_banks", banks), [banks]);
  useEffect(() => saveToStorage("battery_records", batteryRecords), [batteryRecords]);
  useEffect(() => saveToStorage("autonomy_records", autonomyRecords), [autonomyRecords]);
  useEffect(() => saveToStorage("motor_records", motorRecords), [motorRecords]);
  useEffect(() => saveToStorage("email_contacts", contacts), [contacts]);
  useEffect(() => saveToStorage("app_accounts", accounts), [accounts]);
  useEffect(() => saveToStorage("app_verification_state", verificationState), [verificationState]);
  useEffect(() => saveToStorage("app_user", user), [user]);

  useEffect(() => {
    const token = user?.googleToken || user?.microsoftToken;
    if (!token) return;
    let active = true;
    isSyncing.current = true;

    const mergeById = <T extends { id: string }>(local: T[], remote: T[]) => {
      const map = new Map<string, T>(remote.map((item) => [item.id, item]));
      local.forEach((item) => map.set(item.id, item));
      return Array.from(map.values());
    };

    const organizationId = currentOrganizationId ?? undefined;

    Promise.all([
      fetchRemoteCollection<PreventiveTemplate>("templates", token, organizationId),
      fetchRemoteCollection<PreventiveRecord>("preventive_records", token, organizationId),
      fetchRemoteCollection<BatteryBank>("battery_banks", token, organizationId),
      fetchRemoteCollection<BatteryRecord>("battery_records", token, organizationId),
      fetchRemoteCollection<AutonomyRecord>("autonomy_records", token, organizationId),
      fetchRemoteCollection<MotorRecord>("motor_records", token, organizationId),
      fetchRemoteCollection<EmailContact>("email_contacts", token, organizationId),
    ])
      .then(([
        remoteTemplates,
        remotePreventiveRecords,
        remoteBanks,
        remoteBatteryRecords,
        remoteAutonomyRecords,
        remoteMotorRecords,
        remoteContacts,
      ]) => {
        if (!active) return;

        setTemplates((current) => mergeById(current, remoteTemplates));
        setPreventiveRecords((current) => mergeById(current, remotePreventiveRecords));
        setBanks((current) => mergeById(current, remoteBanks));
        setBatteryRecords((current) => mergeById(current, remoteBatteryRecords));
        setAutonomyRecords((current) => mergeById(current, remoteAutonomyRecords));
        setMotorRecords((current) => mergeById(current, remoteMotorRecords));
        setContacts((current) => mergeById(current, remoteContacts));
      })
      .catch((error) => {
        console.warn("No se pudo cargar datos remotos:", error);
      })
      .finally(() => {
        isSyncing.current = false;
      });

    return () => {
      active = false;
      isSyncing.current = false;
    };
  }, [user?.googleToken, user?.microsoftToken, currentOrganizationId]);

  useEffect(() => {
    const token = user?.googleToken || user?.microsoftToken;
    if (!token || isSyncing.current) return;
    saveRemoteCollection("templates", templates, token, currentOrganizationId ?? undefined).catch((error) => {
      console.warn("Error guardando preventivos remotos:", error);
    });
  }, [templates, user?.googleToken, user?.microsoftToken, currentOrganizationId]);

  useEffect(() => {
    const token = user?.googleToken || user?.microsoftToken;
    if (!token || isSyncing.current) return;
    saveRemoteCollection("preventive_records", preventiveRecords, token, currentOrganizationId ?? undefined).catch((error) => {
      console.warn("Error guardando registros preventivos remotos:", error);
    });
  }, [preventiveRecords, user?.googleToken, user?.microsoftToken, currentOrganizationId]);

  useEffect(() => {
    const token = user?.googleToken || user?.microsoftToken;
    if (!token || isSyncing.current) return;
    saveRemoteCollection("battery_banks", banks, token, currentOrganizationId ?? undefined).catch((error) => {
      console.warn("Error guardando bancos remotos:", error);
    });
  }, [banks, user?.googleToken, user?.microsoftToken, currentOrganizationId]);

  useEffect(() => {
    const token = user?.googleToken || user?.microsoftToken;
    if (!token || isSyncing.current) return;
    saveRemoteCollection("battery_records", batteryRecords, token, currentOrganizationId ?? undefined).catch((error) => {
      console.warn("Error guardando registros de baterías remotos:", error);
    });
  }, [batteryRecords, user?.googleToken, user?.microsoftToken, currentOrganizationId]);

  useEffect(() => {
    const token = user?.googleToken || user?.microsoftToken;
    if (!token || isSyncing.current) return;
    saveRemoteCollection("autonomy_records", autonomyRecords, token, currentOrganizationId ?? undefined).catch((error) => {
      console.warn("Error guardando registros de autonomía remotos:", error);
    });
  }, [autonomyRecords, user?.googleToken, user?.microsoftToken, currentOrganizationId]);

  useEffect(() => {
    const token = user?.googleToken || user?.microsoftToken;
    if (!token || isSyncing.current) return;
    saveRemoteCollection("motor_records", motorRecords, token, currentOrganizationId ?? undefined).catch((error) => {
      console.warn("Error guardando registros de motores remotos:", error);
    });
  }, [motorRecords, user?.googleToken, user?.microsoftToken, currentOrganizationId]);

  useEffect(() => {
    const token = user?.googleToken || user?.microsoftToken;
    if (!token || isSyncing.current) return;
    saveRemoteCollection("email_contacts", contacts, token, currentOrganizationId ?? undefined).catch((error) => {
      console.warn("Error guardando contactos remotos:", error);
    });
  }, [contacts, user?.googleToken, user?.microsoftToken, currentOrganizationId]);

  useEffect(() => saveToStorage("organizations", organizations), [organizations]);
  useEffect(() => saveToStorage("membership_requests", membershipRequests), [membershipRequests]);
  useEffect(() => saveToStorage("current_organization_id", currentOrganizationId), [currentOrganizationId]);

  const addTemplate = useCallback((t: PreventiveTemplate) => {
    const organizationId = t.organizationId ?? currentOrganizationId ?? undefined;
    setTemplates((prev) => [...prev, { ...t, organizationId }]);
  }, [currentOrganizationId]);
  const updateTemplate = useCallback((t: PreventiveTemplate) => {
    setTemplates((prev) =>
      prev.map((x) =>
        x.id === t.id
          ? {
              ...t,
              organizationId: t.organizationId ?? x.organizationId ?? currentOrganizationId ?? undefined,
            }
          : x
      )
    );
  }, [currentOrganizationId]);
  const deleteTemplate = useCallback((id: string) => {
    setTemplates((prev) => prev.filter((x) => x.id !== id));
  }, []);
  const addPreventiveRecord = useCallback((r: PreventiveRecord) => {
    const organizationId = r.organizationId ?? currentOrganizationId ?? undefined;
    const history = r.history?.length
      ? r.history
      : [buildPreventiveHistoryEntry(r.values, undefined, user?.name || "Usuario", user?.email)];
    setPreventiveRecords((prev) => [...prev, { ...r, organizationId, history }]);
  }, [currentOrganizationId, user?.email, user?.name]);
  const addBank = useCallback((b: BatteryBank) => {
    setBanks((prev) => [...prev, b]);
  }, []);
  const updateBank = useCallback((b: BatteryBank) => {
    setBanks((prev) => prev.map((x) => (x.id === b.id ? b : x)));
  }, []);
  const deleteBank = useCallback((id: string) => {
    setBanks((prev) => prev.filter((x) => x.id !== id));
  }, []);
  const addBatteryRecord = useCallback((r: BatteryRecord) => {
    setBatteryRecords((prev) => [...prev, r]);
  }, []);
  const addAutonomyRecord = useCallback((r: AutonomyRecord) => {
    setAutonomyRecords((prev) => [...prev, r]);
  }, []);
  const addMotorRecord = useCallback((r: MotorRecord) => {
    setMotorRecords((prev) => [...prev, r]);
  }, []);
  const updateBatteryRecord = useCallback((r: BatteryRecord) => {
    setBatteryRecords((prev) => prev.map((x) => (x.id === r.id ? r : x)));
  }, []);
  const updateAutonomyRecord = useCallback((r: AutonomyRecord) => {
    setAutonomyRecords((prev) => prev.map((x) => (x.id === r.id ? r : x)));
  }, []);
  const updateMotorRecord = useCallback((r: MotorRecord) => {
    setMotorRecords((prev) => prev.map((x) => (x.id === r.id ? r : x)));
  }, []);
  const updatePreventiveRecord = useCallback((r: PreventiveRecord) => {
    setPreventiveRecords((prev) =>
      prev.map((x) => {
        if (x.id !== r.id) return x;
        const historyEntry = buildPreventiveHistoryEntry(r.values, x.values, user?.name || "Usuario", user?.email);
        const nextHistory = [...(x.history ?? []), historyEntry];
        return {
          ...r,
          organizationId: r.organizationId ?? x.organizationId ?? currentOrganizationId ?? undefined,
          history: nextHistory,
        };
      })
    );
  }, [currentOrganizationId, user?.email, user?.name]);
  const addContact = useCallback((c: EmailContact) => {
    setContacts((prev) => [...prev, c]);
  }, []);
  const deleteContact = useCallback((id: string) => {
    setContacts((prev) => prev.filter((x) => x.id !== id));
  }, []);
  const loginUser = useCallback((newUser: User) => {
    setUser(newUser);
  }, []);

  const registerUser = useCallback((payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }) => {
    const trimmedFirstName = payload.firstName.trim();
    const trimmedLastName = payload.lastName.trim();
    const normalizedEmail = payload.email.trim().toLowerCase();
    const trimmedPassword = payload.password.trim();

    if (!trimmedFirstName || !trimmedLastName || !normalizedEmail || !trimmedPassword) {
      return { ok: false as const, error: "Completa nombre, apellido, correo y contraseña." };
    }

    if (accounts.some((account) => account.email.toLowerCase() === normalizedEmail)) {
      return { ok: false as const, error: "Ya existe una cuenta con ese correo electrónico." };
    }

    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const createdAccount: AppAccount = {
      id: crypto.randomUUID(),
      firstName: trimmedFirstName,
      lastName: trimmedLastName,
      email: normalizedEmail,
      password: trimmedPassword,
      isVerified: false,
      verificationCode,
      createdAt: new Date().toISOString(),
    };

    setAccounts((prev) => [...prev, createdAccount]);
    setVerificationState({ email: normalizedEmail, code: verificationCode });

    return {
      ok: true as const,
      requiresVerification: true,
      verificationCode,
    };
  }, [accounts]);

  const getPendingVerificationCode = useCallback((email: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    const match = accounts.find((account) => account.email.toLowerCase() === normalizedEmail);
    return match?.verificationCode ?? verificationState?.email === normalizedEmail ? verificationState.code : undefined;
  }, [accounts, verificationState]);

  const confirmUserRegistration = useCallback((email: string, code: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    const match = accounts.find((account) => account.email.toLowerCase() === normalizedEmail);
    if (!match) return false;
    if (match.verificationCode !== code.trim()) return false;

    setAccounts((prev) => prev.map((account) =>
      account.id === match.id ? { ...account, isVerified: true, verificationCode: undefined } : account
    ));
    setVerificationState(null);
    return true;
  }, [accounts]);

  const loginWithCredentials = useCallback((email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    const match = accounts.find(
      (account) => account.email.toLowerCase() === normalizedEmail && account.password === password
    );

    if (!match || !match.isVerified) return false;

    setUser({
      name: `${match.firstName} ${match.lastName}`,
      firstName: match.firstName,
      lastName: match.lastName,
      email: match.email,
      password: match.password,
    });
    return true;
  }, [accounts]);

  const logoutUser = useCallback(() => {
    setUser(null);
    fetch(`${API_BASE_URL}/api/auth/logout`, {
      method: "POST",
      credentials: "include",
    }).catch(() => {
      // ignore logout network errors
    });
  }, []);

  // Organization functions
  const createOrganization = useCallback((org: Omit<Organization, "id" | "createdAt" | "members" | "inviteCode">) => {
    const newOrg: Organization = {
      ...org,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      members: user ? [{ userId: user.name, userName: user.name, userEmail: user.email, role: "admin", joinedAt: new Date().toISOString() }] : [],
      inviteCode: Math.random().toString(36).substring(2, 11).toUpperCase(),
    };
    setOrganizations((prev) => [...prev, newOrg]);
    setCurrentOrganizationId(newOrg.id);
    return newOrg;
  }, [user]);

  const joinOrganization = useCallback((inviteCodeOrName: string) => {
    const org = organizations.find(
      (o) => o.inviteCode === inviteCodeOrName.toUpperCase() || o.name.toLowerCase() === inviteCodeOrName.toLowerCase()
    );
    
    if (!org || !user) return false;

    const alreadyMember = org.members.some((m) => m.userId === user.name);
    if (alreadyMember) return false;

    const request: MembershipRequest = {
      id: crypto.randomUUID(),
      organizationId: org.id,
      userId: user.name,
      userName: user.name,
      userEmail: user.email,
      status: "pending",
      requestedAt: new Date().toISOString(),
    };
    
    setMembershipRequests((prev) => [...prev, request]);
    return true;
  }, [organizations, user]);

  const approveRequest = useCallback((requestId: string) => {
    const request = membershipRequests.find((r) => r.id === requestId);
    if (!request) return false;

    const org = organizations.find((o) => o.id === request.organizationId);
    if (!org) return false;

    const newMember: OrganizationMember = {
      userId: request.userId,
      userName: request.userName,
      userEmail: request.userEmail,
      role: "member",
      joinedAt: new Date().toISOString(),
    };

    setOrganizations((prev) =>
      prev.map((o) => (o.id === org.id ? { ...o, members: [...o.members, newMember] } : o))
    );
    setMembershipRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status: "approved" } : r))
    );
    return true;
  }, [membershipRequests, organizations]);

  const rejectRequest = useCallback((requestId: string) => {
    setMembershipRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status: "rejected" } : r))
    );
  }, []);

  const updateMemberRole = useCallback((organizationId: string, userId: string, newRole: OrganizationRole) => {
    setOrganizations((prev) =>
      prev.map((o) =>
        o.id === organizationId
          ? {
              ...o,
              members: o.members.map((m) => (m.userId === userId ? { ...m, role: newRole } : m)),
            }
          : o
      )
    );
  }, []);

  const removeMember = useCallback((organizationId: string, userId: string) => {
    setOrganizations((prev) =>
      prev.map((o) =>
        o.id === organizationId
          ? { ...o, members: o.members.filter((m) => m.userId !== userId) }
          : o
      )
    );
  }, []);

  const hideTemplate = useCallback((templateId: string) => {
    setTemplates((prev) =>
      prev.map((t) => (t.id === templateId ? { ...t, isHidden: true } : t))
    );
  }, []);

  const showTemplate = useCallback((templateId: string) => {
    setTemplates((prev) =>
      prev.map((t) => (t.id === templateId ? { ...t, isHidden: false } : t))
    );
  }, []);

  return {
    user,
    loginUser,
    registerUser,
    getPendingVerificationCode,
    confirmUserRegistration,
    loginWithCredentials,
    logoutUser,
    templates, addTemplate, updateTemplate, deleteTemplate, hideTemplate, showTemplate,
    preventiveRecords, addPreventiveRecord, updatePreventiveRecord,
    banks, addBank, updateBank, deleteBank,
    batteryRecords, addBatteryRecord, updateBatteryRecord,
    autonomyRecords, addAutonomyRecord, updateAutonomyRecord,
    motorRecords, addMotorRecord, updateMotorRecord,
    contacts, addContact, deleteContact,
    organizations, createOrganization, joinOrganization, approveRequest, rejectRequest, updateMemberRole, removeMember, currentOrganizationId, setCurrentOrganizationId,
    membershipRequests,
  };
}
