# Field Ease Forms

Aplicación web y móvil para formularios de mantenimiento y registro de datos de campo. Disponible como Progressive Web App (PWA) y apps nativas iOS/Android.

## 📱 Disponible en

- **Web**: Progressive Web App (instalable en navegadores)
- **Android**: Google Play Store (mediante Capacitor)
- **iOS**: Apple App Store (mediante Capacitor)

## ✨ Características

- ✅ Funciona offline (Service Worker PWA)
- ✅ Instalable en dispositivos móviles y desktop
- ✅ Sincronización automática con Google
- ✅ Generación de preventivos con IA (Anthropic)
- ✅ Gestión de baterías, motores y autonomía
- ✅ Exportación a Excel
- ✅ Interfaz responsive y adaptativa
- ✅ Soporte dark/light mode

## 🚀 Inicio Rápido

### Requisitos
- Node.js 18+
- npm o pnpm

### Instalación y Desarrollo

```bash
# Clonar y instalar
git clone <repo>
cd field-ease-forms
npm install

# Copiar configuración
cp .env.example .env  # Luego actualiza con tus valores

# Iniciar en desarrollo (2 terminales)
npm run dev                # Terminal 1: Vite app en :8080
npm run start:server       # Terminal 2: Backend en :4000
```

Abre http://localhost:8080 en tu navegador.

## ⚙️ Configuración de Entorno

Actualiza `.env` con:

```env
# Google OAuth
VITE_GOOGLE_CLIENT_ID=tu-client-id-aqui
GOOGLE_CLIENT_ID=tu-client-id-aqui

# Backend API
VITE_API_URL=http://localhost:4000

# (Opcional) AI Integration
AI_INTEGRATIONS_ANTHROPIC_API_KEY=sk-ant-...
AI_INTEGRATIONS_ANTHROPIC_BASE_URL=https://api.anthropic.com

# (Opcional) SMTP para correos
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=tu-email@gmail.com
SMTP_PASS=tu-app-password
SMTP_FROM=noreply@fieldease.com
```

## 📦 Build y Deploy

### Build de Producción
```bash
npm run build
# Genera ./dist listo para deploy
```

### Deploy como PWA (Recomendado)
```bash
# Netlify
npm run build
# Arrastra ./dist a https://app.netlify.com

# O Vercel
vercel
```

### Deploy en Capacitor (Android/iOS)
```bash
# Sincronizar cambios
npm run cap:sync

# Abrir en Android Studio
npm run cap:open:android

# Abrir en Xcode  
npm run cap:open:ios

# Build directo
npm run cap:build:android
npm run cap:build:ios
```

## 📋 Scripts Disponibles

```bash
npm run dev              # Dev server en :8080
npm run build            # Build de producción
npm run start:server     # Backend Node.js en :4000
npm run preview          # Preview del build
npm run test             # Tests unitarios
npm run test:watch       # Tests en watch mode
npm run lint             # Lint con ESLint

# PWA & Capacitor
npm run cap:sync         # Sincronizar web assets con plataformas nativas
npm run cap:build:android # Build APK/AAB para Android
npm run cap:build:ios    # Build for iOS
npm run cap:open:android # Abrir Android Studio
npm run cap:open:ios     # Abrir Xcode
```

## 🌐 Sincronización Remota

La app sincroniza automáticamente con Google Drive:
- Plantillas de preventivos
- Registros de preventivos
- Bancos de baterías
- Registros de baterías y autonomía
- Registros de motores
- Contactos

Requiere: Google OAuth con token válido

## 📁 Estructura del Proyecto

```
field-ease-forms/
├── src/
│   ├── components/       # Componentes React (UI + Custom)
│   ├── pages/           # Páginas de la app
│   ├── api/             # Llamadas a API
│   ├── hooks/           # Custom React hooks
│   ├── lib/             # Utilidades (googleAuth, utils, PWA)
│   ├── store/           # Context API para estado global
│   ├── utils/           # Funciones helper
│   ├── App.tsx          # Rutas principales
│   └── main.tsx         # Entry point
├── server/              # Backend Node.js
│   ├── server.js        # Servidor Express
│   └── lib/
│       └── anthropic.js # Integración con Anthropic AI
├── public/              # Archivos estáticos
│   ├── manifest.json    # Web app manifest (PWA)
│   ├── icon-*.png       # Iconos de app (múltiples tamaños)
│   ├── screenshot-*.png # Screenshots para PWA
│   └── robots.txt
├── android/             # Proyecto Android (Capacitor)
├── ios/                 # Proyecto iOS (Capacitor)
├── dist/                # Build compilado (after `npm run build`)
├── vite.config.ts       # Config de Vite + PWA
├── capacitor.config.ts  # Config de Capacitor
├── tsconfig.json        # TypeScript config
├── tailwind.config.ts   # Tailwind CSS config
└── DEPLOYMENT.md        # Guía completa de publicación
```

## 🔐 Seguridad

- ✅ HTTPS requerido (PWA requirement)
- ✅ CORS configurado en backend
- ✅ Tokens de Google almacenados seguramente
- ✅ Service Worker valida origin requests
- ✅ Ambiente de producción limpia (drop_console)

## 📊 Performance

- **Lighthouse Score**: 90+ (target)
- **Build Size**: ~850 KB (precached by PWA)
- **JS Chunks**: Optimizado con code splitting
- **CSS**: Procesado con Tailwind + minification
- **Offline**: Soportado completamente (SW cache)

## 🐛 Troubleshooting

### App no instala como PWA
```
✅ Verificar: HTTPS, manifest.json, service worker en DevTools
✅ Limpiar: Caché y cookies del navegador
```

### Google Login no funciona
```
✅ Verificar: VITE_GOOGLE_CLIENT_ID en .env
✅ Permitir: localhost:8080 en Google Cloud Console
```

### Capacitor build falla
```bash
# Resetear
rm -rf android ios
npm run build
npx cap add android
npx cap add ios
```

## 📚 Recursos

- [Vite Docs](https://vitejs.dev)
- [React 18 Docs](https://react.dev)
- [Capacitor Docs](https://capacitorjs.com)
- [PWA Checklist](https://pwa-checklist.web.app)
- [Guía de Publicación](./DEPLOYMENT.md) ← **Lee esto antes de publicar**

## 🎯 Roadmap

- [ ] Push notifications (Capacitor)
- [ ] Offline sync mejorado
- [ ] Multi-language i18n
- [ ] Custom branding (configurable logos)
- [ ] Analytics dashboard
- [ ] Export a PDF con firmas digitales

## 📄 Licencia

Proprietary - Contacta a Field Ease para detalles

## 👥 Contribuciones

Para cambios, crea un PR o contacta al equipo de desarrollo.

---

**¿Listo para publicar?** 📖 Lee [DEPLOYMENT.md](./DEPLOYMENT.md) para instrucciones completas.

**Estado**: ✅ Listo para producción
