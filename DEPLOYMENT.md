# Field Ease Forms - Guía de Publicación en App Stores

## 📱 Overview
Field Ease Forms está configurado como una Progressive Web App (PWA) con soporte para Android e iOS mediante Capacitor. Sigue esta guía para publicar en Google Play Store, Apple App Store y como Web App.

---

## 🌐 1. Publicación como Web App (Recomendado para inicio)

### Pre-requisitos
- Servidor web (Netlify, Vercel, Firebase Hosting, AWS S3+CloudFront, etc.)
- Dominio HTTPS configurado

### Pasos

1. **Build de Producción**
   ```bash
   npm run build
   ```
   Los archivos compilados estarán en `/dist`

2. **Desplegar a tu proveedor de hosting**
   - **Netlify**: Conecta tu repo de Git o arrastra la carpeta `/dist`
   - **Vercel**: Ejecuta `vercel` en la terminal
   - **Firebase**: `firebase init` y `firebase deploy`
   - **AWS S3**: Sube `/dist` a un bucket S3 y configura CloudFront

3. **Verificar PWA**
   - Abre DevTools (F12) → Application → Manifest
   - Deberías ver el manifest.json cargado
   - Busca "Instalar" en la barra de direcciones del navegador

---

## 🌤️ 1.1 Opción gratis recomendada: Frontend + Backend separados

### Opción más simple y gratis
- Frontend web: Vercel o Netlify (gratis)
- Backend: Render (gratis, con uso limitado)
- Base de datos: no hace falta si usas el almacenamiento local del servidor actual; para demo/uso inicial sirve bien

### Pasos
1. Sube el frontend a Vercel o Netlify.
2. Sube el backend a Render con el comando de inicio: `npm start`.
3. En el frontend, define la variable de entorno:
   ```env
   VITE_API_URL=https://tu-backend-render-url.onrender.com
   ```
4. En Google Cloud Console, agrega los dominios del frontend y del backend a la lista de Authorized JavaScript origins / redirect URIs.
5. Si no quieres usar IA, puedes dejar el backend sin `AI_INTEGRATIONS_ANTHROPIC_API_KEY` y usará el modo fallback gratuito.

### Alternativas gratis
- Frontend: Cloudflare Pages
- Backend: Fly.io (gratis inicial), Render (gratis), Railway (gratis inicial)
- Base de datos: Supabase (gratis) si luego quieres reemplazar el almacenamiento local del servidor

---

## 📦 2. Publicación en Google Play Store (Android)

### Pre-requisitos
- Cuenta de Google Play Developer ($25 costo único)
- Android Studio instalado
- JDK 11+
- Keystore para firmar APK

### Pasos

#### 2.1 Preparar el Build

```bash
# Sincronizar cambios con Android
npm run build
npx cap sync android

# Abrir Android Studio
npm run cap:open:android
```

#### 2.2 Crear Keystore (una sola vez)

```bash
# Generar keystore para firma (Windows)
keytool -genkey -v -keystore field-ease-key.keystore ^
  -alias field-ease-key ^
  -keyalg RSA -keysize 2048 -validity 10000

# Guardar la contraseña de forma segura (needed para futuras actualizaciones)
```

#### 2.3 Configurar Firma en Android Studio

1. Abre el proyecto en Android Studio: `npm run cap:open:android`
2. Build → Generate Signed APK/Bundle
3. Selecciona "Android App Bundle" para Play Store
4. Selecciona tu keystore 
5. Configura la versión: `versionCode` (número) y `versionName` (semver)

#### 2.4 Subir a Play Store

1. Ve a Google Play Console (play.google.com/console)
2. Crea una app nueva
3. Completa la información de la tienda:
   - Nombre de la app
   - Descripción
   - Screenshots (captura imágenes de tu app)
   - Política de privacidad
   - Categoría: Productividad
4. Sube el App Bundle (`.aab`) a Releases → Production
5. Espera revisión (usualmente 24-48 horas)

#### 2.5 Automatizar con Gradle (Opcional)

Modifica `android/app/build.gradle` para automatizar firma:

```gradle
signingConfigs {
    release {
        storeFile file("../field-ease-key.keystore")
        storePassword System.getenv("KEYSTORE_PASSWORD")
        keyAlias System.getenv("KEY_ALIAS")
        keyPassword System.getenv("KEY_PASSWORD")
    }
}
buildTypes {
    release {
        signingConfig signingConfigs.release
    }
}
```

---

## 🍎 3. Publicación en Apple App Store (iOS)

### Pre-requisitos
- Cuenta de Apple Developer ($99/año)
- Mac con Xcode y CocoaPods instalados
- Apple ID con acceso a App Store Connect
- Certificados de firma de Apple

### Pasos

#### 3.1 Preparar Build

```bash
npm run build
npx cap sync ios

# Abrir Xcode
npm run cap:open:ios
```

#### 3.2 Configurar Certificados en Xcode

1. Abre el proyecto en Xcode (`ios/App/App.xcodeproj`)
2. Selecciona "App" en Project Navigator
3. Ve a "Signing & Capabilities"
4. Selecciona tu equipo en "Team"
5. Configura Bundle Identifier: `com.fieldease.forms`

#### 3.3 Crear App en App Store Connect

1. Ve a appstoreconnect.apple.com
2. Crea una app nueva
3. Completa la información:
   - Nombre de la app
   - Descripción
   - Palabras clave
   - Screenshots (6 tamaños diferentes)
   - Categoría: Productivity
   - Edad recomendada
   - Privacidad

#### 3.4 Build y Submisión

```bash
# Run en Xcode
# Product → Archive
# Distribute App → App Store Connect
# Sigue el wizard para subir
```

O usa `fastlane` para automatizar:

```bash
# Instalar fastlane (una sola vez)
sudo gem install fastlane

# Configurar fastlane
fastlane init ios

# Build y upload
fastlane ios beta
```

---

## 📋 4. Updates y Versionado

### Actualizar Versión de la App

Actualiza en `package.json`:
```json
{
  "version": "1.0.0"
}
```

Actualiza en `capacitor.config.ts`:
```typescript
const config: CapacitorConfig = {
  ios: {
    webDir: 'dist',
    // ...
  },
  android: {
    webDir: 'dist',
    // ...
  }
};
```

### Actualizar Web App (PWA)

El Service Worker se actualiza automáticamente. Los usuarios verán una notificación de actualización disponible.

```bash
npm run build
# Deploy a tu servidor web
```

### Actualizar Apps Nativas

1. Incrementa versión en `package.json`
2. Actualiza en Google Play Console (versión + versión code)
3. Actualiza en App Store Connect
4. Sube nuevo build a cada tienda

---

## 🔐 5. Seguridad y Configuración de Producción

### Actualizar API Base URL

En producción, actualiza `.env`:
```env
VITE_API_URL=https://api.fieldease.app
```

### Configurar CORS (Backend)

Asegúrate de que tu servidor backend (server/server.js) incluya:
```javascript
const cors = require('cors');
app.use(cors({
  origin: ['https://fieldease.app', 'https://app.fieldease.app'],
  credentials: true
}));
```

### Habilitar HTTPS

- Web App: Tu hosting provider lo configura automáticamente
- Apps Nativas: Capacitor maneja HTTPS en certificados del device

---

## 📊 6. Monitoreo Post-Publicación

### Configurar Analytics
- Google Analytics 4 (GA4): Agregar a index.html
- Firebase Analytics: Instalar @capacitor/google-analytics
- Crashlytics: Instalar @capacitor/firebase

### Monitorear Errores
```typescript
// En main.tsx
import { captureException } from './lib/errorReporting';

window.onerror = (msg, url, line, col, err) => {
  captureException(new Error(msg));
};
```

### Checklist de Lanzamiento
- [ ] PWA instalable en web
- [ ] App funciona offline
- [ ] Todas las rutas funcionan
- [ ] Login con Google funciona
- [ ] Formularios guardan datos
- [ ] Sincronización obra
- [ ] Performance >= 90 (Lighthouse)
- [ ] SEO OK
- [ ] Privacidad configurada
- [ ] Términos de servicio listos

---

## 🚀 7. Comparativa de Métodos

| Método | Tiempo | Costo | Alcance | Mantenimiento |
|--------|--------|-------|--------|--------|
| **PWA Web** | Horas | $5-50/mes | Navegador | Mínimo |
| **Android (Play)** | 24-48h | $25 único | Android | Medio |
| **iOS (App Store)** | 1-3 días | $99/año | iPhone/iPad | Medio |
| **Ambas (Nativo)** | 3-7 días | $124/año | Todas | Alto |

**Recomendado**: Comenzar con PWA Web, luego agregar Android y iOS.

---

## 📞 Troubleshooting

### "App rechazada por Google Play"
- Revisa política de privacidad
- Asegúrate de pedir permisos necesarios
- Evita contenido prohibido

### "App no visible en App Store"
- Espera 24-48 horas
- Verifica que esté en Build correcto
- Revisa Estado en App Store Connect

### "PWA no se instala"
- Verifica manifest.json válido
- Asegúrate HTTPS está habilitado
- Requiere Web App manifest en `<head>`

### "Service Worker no carga"
- DevTools → Application → Service Workers
- Verifica que `dist/sw.js` existe
- Limpia caché del navegador

---

## 📚 Recursos Adicionales

- [Capacitor Docs](https://capacitorjs.com)
- [Google Play Console Docs](https://support.google.com/googleplay/android-developer)
- [App Store Connect Docs](https://help.apple.com/app-store-connect)
- [PWA Checklist](https://web.dev/pwa-checklist)
- [Semantic Versioning](https://semver.org)

---

**Última actualización**: Mayo 2026
**Estado**: Listo para publicación ✅
