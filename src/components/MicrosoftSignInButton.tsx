import { useEffect, useState } from "react";
import { initializeMSAL, publicClientApplication, loginRequest } from "@/lib/microsoftAuth";
import { API_BASE_URL, MICROSOFT_CLIENT_ID } from "@/config";

interface MicrosoftSignInPayload {
  name: string;
  email: string;
  picture?: string;
  microsoftId: string;
  microsoftToken: string;
}

interface MicrosoftSignInButtonProps {
  onLogin: (payload: MicrosoftSignInPayload) => void;
}

export default function MicrosoftSignInButton({ onLogin }: MicrosoftSignInButtonProps) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!MICROSOFT_CLIENT_ID) {
      setError("Configura VITE_MICROSOFT_CLIENT_ID para activar Microsoft Sign-In.");
      return;
    }

    initializeMSAL().catch((err) => {
      setError("No se pudo inicializar Microsoft Sign-In: " + err.message);
    });
  }, []);

  const handleMicrosoftLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await publicClientApplication.loginPopup(loginRequest);
      const account = response.account;

      if (!account?.name || !account?.username) {
        setError("No se recibió información del usuario.");
        setLoading(false);
        return;
      }

      // Enviar token al backend
      const authResponse = await fetch(`${API_BASE_URL}/api/auth/microsoft`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accessToken: response.accessToken,
          idToken: response.idToken,
        }),
      });

      if (!authResponse.ok) {
        setError("Error al autenticar con el servidor.");
        setLoading(false);
        return;
      }

      const data = await authResponse.json();

      onLogin({
        name: account.name,
        email: account.username,
        microsoftId: account.homeAccountId,
        microsoftToken: response.accessToken,
        picture: data.picture,
      });
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      setError(`Error: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  if (error) {
    return <p className="text-sm text-red-500">{error}</p>;
  }

  return (
    <button
      onClick={handleMicrosoftLogin}
      disabled={loading}
      className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-mono font-medium transition disabled:opacity-50"
    >
      <svg className="w-5 h-5" viewBox="0 0 23 23" fill="currentColor">
        <rect x="1" y="1" width="10" height="10" fill="currentColor" />
        <rect x="12" y="1" width="10" height="10" fill="currentColor" />
        <rect x="1" y="12" width="10" height="10" fill="currentColor" />
        <rect x="12" y="12" width="10" height="10" fill="currentColor" />
      </svg>
      {loading ? "Iniciando..." : "Iniciar con Microsoft"}
    </button>
  );
}
