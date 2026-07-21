import { useEffect, useRef, useState } from "react";
import { loadGoogleScript } from "@/lib/googleAuth";
import { API_BASE_URL, GOOGLE_CLIENT_ID } from "@/config";

interface GoogleSignInPayload {
  name: string;
  email: string;
  picture?: string;
  googleId: string;
  googleToken: string;
}

interface GoogleSignInButtonProps {
  onLogin: (payload: GoogleSignInPayload) => void;
}

export default function GoogleSignInButton({ onLogin }: GoogleSignInButtonProps) {
  const buttonRef = useRef<HTMLDivElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) {
      setError("Configura VITE_GOOGLE_CLIENT_ID para activar Google Sign-In.");
      return;
    }

    let canceled = false;

    loadGoogleScript()
      .then(() => {
        if (canceled) return;
        if (!window.google?.accounts?.id) {
          setError("No se pudo inicializar Google Sign-In.");
          return;
        }

        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: async (response) => {
            if (!response.credential) {
              setError("No se recibió credencial de Google.");
              return;
            }

            try {
              const authResponse = await fetch(`${API_BASE_URL}/api/auth/google`, {
                method: "POST",
                credentials: "include",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({ credential: response.credential }),
              });

              if (!authResponse.ok) {
                const errorData = await authResponse.json().catch(() => ({ error: "Error desconocido" }));
                setError(`Error de autenticación: ${errorData.error ?? authResponse.statusText}`);
                return;
              }

              const data = await authResponse.json();
              if (!data.name || !data.email || !data.sub) {
                setError("Respuesta de autenticación incompleta.");
                return;
              }

              onLogin({
                name: data.name,
                email: data.email,
                picture: data.picture,
                googleId: data.sub,
                googleToken: response.credential,
              });
            } catch (error) {
              setError("Error al verificar la credencial con el servidor.");
            }
          },
        });

        if (buttonRef.current) {
          window.google.accounts.id.renderButton(buttonRef.current, {
            theme: "outline",
            size: "large",
            width: "100%",
            text: "signin_with",
            shape: "rectangular",
            logo_alignment: "left",
          });
        }
      })
      .catch(() => {
        setError("No se pudo cargar el SDK de Google.");
      });

    return () => {
      canceled = true;
    };
  }, [onLogin]);

  return (
    <div className="space-y-3">
      <div ref={buttonRef} />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
