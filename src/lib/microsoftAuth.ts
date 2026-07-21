import * as msal from "@azure/msal-browser";

const MICROSOFT_CLIENT_ID = import.meta.env.VITE_MICROSOFT_CLIENT_ID ?? "";
const REDIRECT_URI = `${window.location.origin}/`;

export const msalConfig = {
  auth: {
    clientId: MICROSOFT_CLIENT_ID,
    authority: "https://login.microsoftonline.com/common",
    redirectUri: REDIRECT_URI,
  },
  cache: {
    cacheLocation: "localStorage",
    storeAuthStateInCookie: true,
  },
};

export const loginRequest = {
  scopes: ["user.read"],
};

export let publicClientApplication: msal.IPublicClientApplication;

export async function initializeMSAL(): Promise<void> {
  publicClientApplication = new msal.PublicClientApplication(msalConfig);
  await publicClientApplication.initialize();
}
