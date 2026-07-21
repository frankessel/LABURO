import dotenv from "dotenv";
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import nodemailer from "nodemailer";
import { anthropic } from "./lib/anthropic.js";

dotenv.config();

const PORT = parseInt(process.env.PORT || "4000", 10);
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID ?? "";
const SMTP_HOST = process.env.SMTP_HOST ?? "";
const SMTP_PORT = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : undefined;
const SMTP_SECURE = process.env.SMTP_SECURE === "true";
const SMTP_USER = process.env.SMTP_USER ?? "";
const SMTP_PASS = process.env.SMTP_PASS ?? "";
const SMTP_FROM = (process.env.SMTP_FROM ?? SMTP_USER) || "no-reply@field-ease.local";
const SMTP_TRANSPORTER = SMTP_HOST && SMTP_PORT && SMTP_USER && SMTP_PASS
  ? nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_SECURE || SMTP_PORT === 465,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    })
  : null;
const DB_PATH = path.resolve("server", "db.json");
const SESSION_DB_PATH = path.resolve("server", "sessions.json");
const SESSION_COOKIE = "sid";
const SESSION_TTL = 7 * 24 * 60 * 60 * 1000;
const CORS_HEADERS = {
  "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Credentials": "true",
};

function parseCookies(cookieHeader = "") {
  return cookieHeader.split(";").reduce((acc, part) => {
    const [key, value] = part.split("=");
    if (!key) return acc;
    acc[key.trim()] = decodeURIComponent((value || "").trim());
    return acc;
  }, {});
}

async function readSessionDb() {
  try {
    const content = await fs.readFile(SESSION_DB_PATH, "utf-8");
    return JSON.parse(content);
  } catch (error) {
    return {};
  }
}

async function writeSessionDb(data) {
  await fs.mkdir(path.dirname(SESSION_DB_PATH), { recursive: true });
  await fs.writeFile(SESSION_DB_PATH, JSON.stringify(data, null, 2), "utf-8");
}

async function createSession(data) {
  const sid = crypto.randomBytes(32).toString("hex");
  const db = await readSessionDb();
  db[sid] = { ...data, expiresAt: Date.now() + SESSION_TTL };
  await writeSessionDb(db);
  return sid;
}

async function getSession(sid) {
  if (!sid) return null;
  const db = await readSessionDb();
  const session = db[sid];
  if (!session) return null;
  if (session.expiresAt && session.expiresAt < Date.now()) {
    delete db[sid];
    await writeSessionDb(db);
    return null;
  }
  return session;
}

async function deleteSession(sid) {
  const db = await readSessionDb();
  if (db[sid]) {
    delete db[sid];
    await writeSessionDb(db);
  }
}

function buildSessionCookie(value) {
  const secure = process.env.NODE_ENV === "production";
  const sameSite = secure ? "None" : "Lax";
  return `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; SameSite=${sameSite}; Max-Age=${Math.floor(SESSION_TTL / 1000)}${secure ? "; Secure" : ""}`;
}

function buildClearCookie() {
  const secure = process.env.NODE_ENV === "production";
  const sameSite = secure ? "None" : "Lax";
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=${sameSite}; Max-Age=0${secure ? "; Secure" : ""}`;
}

async function readDb() {
  try {
    const content = await fs.readFile(DB_PATH, "utf-8");
    return JSON.parse(content);
  } catch (error) {
    return { templates: [] };
  }
}

async function writeDb(data) {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    ...CORS_HEADERS,
    "Content-Type": "application/json",
  });
  res.end(JSON.stringify(payload));
}

function sendEmpty(res) {
  res.writeHead(204, CORS_HEADERS);
  res.end();
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk.toString();
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function createTextBasedAIResult(text) {
  const lines = String(text || "")
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/^[-*•\s]+/, ""))
    .filter(Boolean)
    .slice(0, 10);

  const basicFields = lines.length
    ? lines.map((line) => {
        const lower = line.toLowerCase();
        let type = "text";
        if (/\b(ok|nok|n\/a|sí|si|no|bueno|malo|correcto|incorrecto)\b/i.test(lower)) {
          type = "checklist";
        } else if (/\b(observaciones|comentarios|notas|diagn[oó]stico|descripci[oó]n|detalle|reporte)\b/i.test(lower)) {
          type = "textarea";
        } else if (/\b(fecha|serie|serial|c[oó]digo|marca|modelo|identificaci[oó]n|equipo|situaci[oó]n)\b/i.test(lower)) {
          type = "text";
        } else if (/\b(tensi[oó]n|voltaje|corriente|temperatura|presi[oó]n|resistencia|amperaje|carga|nivel|porcentaje|rpm)\b/i.test(lower)) {
          type = "number";
        }

        return {
          label: line,
          type,
          placeholder: type === "textarea" ? "Describe aquí..." : type === "number" ? "0" : "Ingrese valor",
          size: type === "textarea" ? "large" : type === "checklist" ? "small" : "medium",
        };
      })
    : [
        {
          label: "Descripción del elemento",
          type: "text",
          placeholder: "Ingrese el nombre del equipo o componente",
          size: "medium",
        },
        {
          label: "Estado general",
          type: "checklist",
          placeholder: "OK / NOK / N/A",
          size: "small",
        },
        {
          label: "Observaciones",
          type: "textarea",
          placeholder: "Anota aquí cualquier hallazgo importante",
          size: "large",
        },
      ];

  return {
    nombre: `Preventivo generado: ${lines[0] || "Inspección"}`,
    campos: basicFields,
  };
}

function createImageFallbackAIResult() {
  return {
    nombre: "Preventivo visual genérico",
    campos: [
      {
        label: "Equipo inspeccionado",
        type: "text",
        placeholder: "Nombre o ubicación del equipo",
        size: "medium",
      },
      {
        label: "Condición visual",
        type: "checklist",
        placeholder: "OK / NOK / N/A",
        size: "medium",
      },
      {
        label: "Temperatura / tensión",
        type: "number",
        placeholder: "Valor registrado",
        size: "medium",
      },
      {
        label: "Observaciones generales",
        type: "textarea",
        placeholder: "Describe cualquier problema o recomendación",
        size: "large",
      },
    ],
  };
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin || "http://localhost:5173";
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    sendEmpty(res);
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host}`);

  if (pathname === "/health") {
    sendJson(res, 200, { ok: true, service: "field-ease-forms-api" });
    return;
  }
  const pathname = url.pathname;

  async function authorizeRequest() {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.replace("Bearer ", "");
      const tokenInfoUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(token)}`;
      const authResponse = await fetch(tokenInfoUrl);
      if (!authResponse.ok) return null;

      const tokenData = await authResponse.json();
      if (tokenData.aud !== GOOGLE_CLIENT_ID) return null;

      const now = Math.floor(Date.now() / 1000);
      if (tokenData.exp && Number(tokenData.exp) < now) return null;

      return tokenData;
    }

    const cookies = parseCookies(req.headers.cookie || "");
    const sid = cookies[SESSION_COOKIE];
    if (!sid) return null;

    const session = await getSession(sid);
    if (!session || !session.user) return null;
    return session.user;
  }

  if (pathname === "/api/auth/google" && req.method === "POST") {
    if (!GOOGLE_CLIENT_ID) {
      sendJson(res, 500, { error: "Servidor mal configurado: falta GOOGLE_CLIENT_ID." });
      return;
    }

    try {
      const body = await parseBody(req);
      const credential = body?.credential;
      if (!credential) {
        sendJson(res, 400, { error: "Falta el token de Google." });
        return;
      }

      const tokenInfoUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`;
      const authResponse = await fetch(tokenInfoUrl);
      if (!authResponse.ok) {
        const errorPayload = await authResponse.text();
        sendJson(res, 401, { error: `Token inválido: ${errorPayload}` });
        return;
      }

      const tokenData = await authResponse.json();
      if (tokenData.aud !== GOOGLE_CLIENT_ID) {
        sendJson(res, 401, { error: "El token no corresponde al client ID configurado." });
        return;
      }

      const now = Math.floor(Date.now() / 1000);
      if (tokenData.exp && Number(tokenData.exp) < now) {
        sendJson(res, 401, { error: "Token expirado." });
        return;
      }

      const sessionData = {
        user: {
          name: tokenData.name,
          email: tokenData.email,
          picture: tokenData.picture,
          sub: tokenData.sub,
        },
        googleToken: credential,
      };

      const sid = await createSession(sessionData);
      res.setHeader("Set-Cookie", buildSessionCookie(sid));

      sendJson(res, 200, {
        name: tokenData.name,
        email: tokenData.email,
        picture: tokenData.picture,
        sub: tokenData.sub,
        googleToken: credential,
      });
    } catch (error) {
      sendJson(res, 500, { error: "Error interno al verificar el token de Google." });
    }
    return;
  }

  if (pathname === "/api/auth/user" && req.method === "GET") {
    const cookies = parseCookies(req.headers.cookie || "");
    const session = await getSession(cookies[SESSION_COOKIE]);

    if (!session || !session.user) {
      sendJson(res, 200, { user: null });
      return;
    }

    sendJson(res, 200, {
      user: session.user,
      googleToken: session.googleToken,
    });
    return;
  }

  if (pathname === "/api/auth/logout" && req.method === "POST") {
    const cookies = parseCookies(req.headers.cookie || "");
    await deleteSession(cookies[SESSION_COOKIE]);
    res.setHeader("Set-Cookie", buildClearCookie());
    sendEmpty(res);
    return;
  }

  if (pathname === "/api/email/send" && req.method === "POST") {
    if (!SMTP_TRANSPORTER) {
      sendJson(res, 500, {
        error: "Servidor de correo no configurado. Configura SMTP_HOST, SMTP_PORT, SMTP_USER y SMTP_PASS.",
      });
      return;
    }

    try {
      const body = await parseBody(req);
      const { to, subject, text, fileName, attachmentBase64 } = body;
      if (!to || !subject || !text) {
        sendJson(res, 400, { error: "Se requieren los campos to, subject y text." });
        return;
      }

      const message = {
        from: SMTP_FROM,
        to,
        subject,
        text,
        attachments: [],
      };

      if (fileName && attachmentBase64) {
        message.attachments.push({
          filename: `${fileName}.xlsx`,
          content: Buffer.from(attachmentBase64, "base64"),
          contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });
      }

      await SMTP_TRANSPORTER.sendMail(message);
      sendJson(res, 200, { message: "Correo enviado correctamente." });
    } catch (error) {
      console.error("Error enviando correo:", error);
      sendJson(res, 500, { error: "No se pudo enviar el correo." });
    }
    return;
  }

  const validCollections = [
    "templates",
    "preventive_records",
    "battery_banks",
    "battery_records",
    "autonomy_records",
    "motor_records",
    "email_contacts",
  ];

  if (pathname.startsWith("/api/data/") && (req.method === "GET" || req.method === "PUT")) {
    const tokenData = await authorizeRequest();
    if (!tokenData) {
      sendJson(res, 401, { error: "Autorización inválida." });
      return;
    }

    const collection = decodeURIComponent(pathname.replace("/api/data/", ""));
    if (!validCollections.includes(collection)) {
      sendJson(res, 400, { error: "Colección desconocida." });
      return;
    }

    const organizationId = url.searchParams.get("organizationId");
    const db = await readDb();
    const allItems = Array.isArray(db[collection]) ? db[collection] : [];

    if (req.method === "GET") {
      const userItems = allItems.filter((item) => {
        if (item.ownerId !== tokenData.sub) return false;
        if (!organizationId) return true;
        return item.organizationId === organizationId;
      });
      sendJson(res, 200, userItems);
      return;
    }

    if (req.method === "PUT") {
      const payload = await parseBody(req);
      if (!Array.isArray(payload)) {
        sendJson(res, 400, { error: "Se esperaba un arreglo de objetos." });
        return;
      }

      const filtered = allItems.filter((item) => {
        if (item.ownerId !== tokenData.sub) return true;
        if (!organizationId) return item.organizationId !== undefined;
        return item.organizationId !== organizationId;
      });
      const nextItems = [
        ...filtered,
        ...payload.map((item) => ({ ...item, ownerId: tokenData.sub })),
      ];

      await writeDb({
        ...db,
        [collection]: nextItems,
      });

      sendJson(res, 200, payload.map((item) => ({ ...item, ownerId: tokenData.sub })));
      return;
    }
  }

  if (pathname === "/api/templates" && req.method === "GET") {
    const tokenData = await authorizeRequest();
    if (!tokenData) {
      sendJson(res, 401, { error: "Autorización inválida." });
      return;
    }

    const db = await readDb();
    const templates = Array.isArray(db.templates) ? db.templates : [];
    const userTemplates = templates.filter((item) => item.ownerId === tokenData.sub);
    sendJson(res, 200, userTemplates);
    return;
  }

  if (pathname.startsWith("/api/templates/") && (req.method === "PUT" || req.method === "DELETE")) {
    const tokenData = await authorizeRequest();
    if (!tokenData) {
      sendJson(res, 401, { error: "Autorización inválida." });
      return;
    }

    const id = decodeURIComponent(pathname.replace("/api/templates/", ""));
    const db = await readDb();
    const templates = Array.isArray(db.templates) ? db.templates : [];

    if (req.method === "PUT") {
      const payload = await parseBody(req);
      const existing = templates.find((item) => item.id === id && item.ownerId === tokenData.sub);
      const nextTemplates = existing
        ? templates.map((item) => (item.id === id ? { ...payload, ownerId: tokenData.sub } : item))
        : [...templates, { ...payload, ownerId: tokenData.sub }];
      await writeDb({ ...db, templates: nextTemplates });
      sendJson(res, 200, { ...payload, ownerId: tokenData.sub });
      return;
    }

    if (req.method === "DELETE") {
      const existing = templates.find((item) => item.id === id && item.ownerId === tokenData.sub);
      if (!existing) {
        sendJson(res, 404, { error: "Preventivo no encontrado o sin permiso." });
        return;
      }
      const nextTemplates = templates.filter((item) => item.id !== id || item.ownerId !== tokenData.sub);
      await writeDb({ ...db, templates: nextTemplates });
      sendEmpty(res);
      return;
    }
  }

  if (pathname === "/api/preventivo/analizar-imagen" && req.method === "POST") {
    try {
      const body = await parseBody(req);
      const { imageData, mimeType, textoDescripcion } = body;

      if (!imageData && !textoDescripcion) {
        sendJson(res, 400, { error: "Se requiere imageData o textoDescripcion." });
        return;
      }

      if (!anthropic) {
        if (textoDescripcion) {
          sendJson(res, 200, createTextBasedAIResult(textoDescripcion));
          return;
        }

        if (imageData) {
          sendJson(res, 200, createImageFallbackAIResult());
          return;
        }
      }

      let messageContent;
      if (imageData && mimeType) {
        const validMimeTypes = ["image/jpeg", "image/png", "image/gif", "image/webp", "application/pdf"];
        const effectiveMimeType = validMimeTypes.includes(mimeType) ? mimeType : "image/jpeg";

        if (effectiveMimeType === "application/pdf") {
          messageContent = [
            {
              type: "document",
              source: {
                type: "base64",
                media_type: "application/pdf",
                data: imageData,
              },
            },
            {
              type: "text",
              text: "Analiza este documento y extrae la estructura del formulario de inspección como se indica.",
            },
          ];
        } else {
          messageContent = [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: effectiveMimeType,
                data: imageData,
              },
            },
            {
              type: "text",
              text: "Analiza esta imagen y extrae la estructura del formulario de inspección como se indica.",
            },
          ];
        }
      } else {
        messageContent = [
          {
            type: "text",
            text: `Analiza el siguiente formulario/planilla de inspección y extrae su estructura:\n\n${textoDescripcion}`,
          },
        ];
      }

      const SYSTEM_PROMPT = `Eres un asistente especializado en analizar formularios e inspecciones industriales.
Tu tarea es leer la imagen o documento proporcionado y extraer la estructura del formulario como campos de datos.

Devuelve un JSON válido con la siguiente estructura:
{
  "nombre": "Nombre sugerido para el formulario (string)",
  "campos": [
    {
      "label": "Nombre del campo",
      "type": "number" | "text" | "checklist" | "textarea" | "separator",
      "placeholder": "Texto de ejemplo o unidad (opcional)",
      "size": "small" | "medium" | "large"
    }
  ]
}

Reglas para determinar el tipo de campo:
- "separator": encabezados de sección, títulos de grupos, líneas divisorias
- "checklist": campos de estado como OK/NOK, Bueno/Malo, Sí/No, checkboxes, casillas de verificación
- "number": campos de valores numéricos (tensión, corriente, temperatura, presión, medidas, resistencia, etc.)
- "textarea": campos de observaciones, notas, comentarios, diagnóstico, descripción
- "text": cualquier otro campo de texto (número de serie, marca, modelo, código, nombre, fecha, etc.)

Reglas para el tamaño:
- "small": campos cortos (sí/no, OK/NOK, fecha, código)
- "medium": campos normales (números, texto corto)
- "large": campos de observaciones, textarea, campos con mucho contenido

Si el documento es una planilla o formulario escaneado, intenta reproducir su estructura lo más fielmente posible: conserva el orden de secciones, los encabezados, los bloques de información y la jerarquía visual. Usa separadores para títulos o grupos grandes, checklist para estados tipo OK/NOK/Si/No, number para valores medibles y textarea para observaciones. No incluyas instrucciones de uso, solo el JSON.`;

      const response = await anthropic.messages.create({
        model: "claude-haiku-4-5",
        max_tokens: 8192,
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: messageContent,
          },
        ],
      });

      const rawText = Array.isArray(response.content) && response.content[0]?.type === "text"
        ? response.content[0].text
        : "";

      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        sendJson(res, 500, { error: "No se pudo extraer JSON de la respuesta", raw: rawText });
        return;
      }

      const parsed = JSON.parse(jsonMatch[0]);
      sendJson(res, 200, parsed);
      return;
    } catch (error) {
      console.error("Error en análisis de preventivo:", error);
      sendJson(res, 500, { error: error?.message || "Error interno del servidor" });
      return;
    }
  }

  sendJson(res, 404, { error: "Not found" });
});

server.listen(PORT, () => {
  console.log(`Remote data server running at http://localhost:${PORT}`);
});
