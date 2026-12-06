# Playbook — Release, APK ligero y publicación en GitHub

Guía replicable para mis apps Expo/React Native. Recoge el flujo completo y los
problemas ya conocidos (con su solución) para repetirlo sin volver a tropezar.

---

## 0. Requisitos previos

```powershell
gh --version                       # GitHub CLI instalado y autenticado
gh auth status                     # debe mostrar tu cuenta con scope "repo"
npx eas-cli@latest whoami          # sesión de Expo (cuenta correcta)
```

Objetivo del flujo: **doctor limpio → APK pequeño → landing → Release + Pages**.

---

## 1. Página de presentación (`index.html`)

Un único archivo **autocontenido** en la raíz del repo (sin dependencias externas),
publicable tal cual con GitHub Pages.

> **Nota (EvoRange):** los tokens y el logo referenciados arriba (`src/ui/theme.ts`,
> `assets/Logo.svg`) viven en el repo de la app (`evorange/`), pero hoy el
> `index.html` está en la **raíz del workspace**, fuera de ese repo. Para publicar
> con Pages hay que moverlo dentro de `evorange/` (raíz o `docs/`) o servirlo desde
> otro branch. Pendiente de decidir.

- Copiar los **tokens de color** desde `src/ui/theme.ts` a variables CSS
  (`--green`, `--green-deep`, `--blue`, `--radius-*`, etc.).
- Reutilizar el **logo SVG** original de `assets/Logo.svg` (fidelidad de marca).
- Mantener el lenguaje visual de la app: glassmorphism, bordes luminosos, botón
  primario con degradado y efecto **inset** al pulsar.
- Detalles que suman: toggle claro/oscuro, reveal al hacer scroll con
  `cubic-bezier(0.22, 1, 0.36, 1)`, responsive (sin ancho completo), y CTA de
  descarga apuntando a:

  ```
  https://github.com/<usuario>/<repo>/releases/latest
  ```

---

## 2. APK más ligero (solo `arm64-v8a`)

El APK de EAS es **universal** (incluye 4 ABIs) → ~100 MB. Limitar a una sola
arquitectura lo reduce a ~40–60 MB y acelera subida/descarga.

**Instalar el plugin** (fuera del sandbox, o con el workaround de §4):

```powershell
npx expo install expo-build-properties
# alternativa: npm install expo-build-properties@~<versionDelSDK>
```

**Configurar** en `app.json` → `plugins`:

```json
["expo-build-properties", { "android": { "buildArchs": ["arm64-v8a"] } }]
```

**Rebuild** (el perfil `preview` con `distribution: "internal"` ya produce APK):

```powershell
npx eas-cli@latest build --platform android --profile preview
```

**Trade-off a tener en cuenta:**

| Opción          | Tamaño    | Compatibilidad                                       |
| --------------- | --------- | ---------------------------------------------------- |
| Universal (def) | ~100 MB   | Máxima (incl. emuladores x86)                        |
| `arm64-v8a`     | ~40–60 MB | Todo móvil moderno (no emulador x86 ni 32-bit viejo) |

- Sube `versionCode` si vas a reemplazar una instalación previa existente.
- La URL de artefacto de EAS (`https://expo.dev/artifacts/eas/….apk`) es **temporal**:
  no sirve para distribución, hay que adjuntarla al Release de GitHub.

---

## 3. `expo-doctor` impecable

Tiene **dos causas distintas**; conviene revisar el mensaje exacto:

1. **Real (código): diferencias de _patch_ respecto al SDK.**

   El doctor imprime la tabla `package / expected / found`. Actualizar a las
   versiones esperadas:

   ```powershell
   npm install expo@~<ver> expo-file-system@~<ver> expo-notifications@~<ver> expo-router@~<ver>
   ```

2. **Falsa (entorno/sandbox): `EPERM` al escribir la caché.**

   Error típico:

   ```
   Error: EPERM: operation not permitted, open 'C:\Users\<user>\.expo\...'
   ```

   Sale código 1 **aunque imprima "20/20 checks passed"**. Soluciones:
   - **Permanente:** Settings → Permission & Approval → Custom Configuration →
     permitir `C:\Users\<user>\.expo`.
   - **Workaround temporal** (redirigir el "home" de Expo a una ruta permitida):

     ```powershell
     $env:USERPROFILE = "D:\ruta\permitida\.expo-home"
     npx expo-doctor
     ```

   Borrar la carpeta `.expo-home` al terminar.

---

## 4. Publicación en GitHub

### 4.1 `.gitignore`

```
release/                       # el APK nunca entra al repo
.expo-home/
```

### 4.2 Release con el APK adjunto

```powershell
gh release create v1.0.0 ".\release\app.apk" `
  --title "App v1.0.0" `
  --notes "Descarga el APK y actívalo desde 'Instalar apps desconocidas'."
```

**Gotcha — subidas grandes:** con APK de ~100 MB puede fallar con `HTTP 408`
(timeout por inactividad). Plan B:

```powershell
# crear el Release sin asset…
gh release create v1.0.0 --title "App v1.0.0" --notes "..."
# …y subir el APK por separado (reintentar si falla)
gh release upload v1.0.0 ".\release\app.apk"
```

Si aún así falla, **subir el APK desde el navegador** en la página del Release
(GitHub reintenta/reanuda mejor que la CLI).

### 4.3 GitHub Pages (landing)

Settings → Pages → Source `Deploy from a branch` → `master` / `(root)`.
Quedará en `https://<usuario>.github.io/<repo>/`.

---

## 5. Checklist final (orden recomendado)

1. `npx expo-doctor` → corregir _patch mismatches_ hasta **20/20**.
2. `npx tsc --noEmit` y `npx expo lint` → **0 errores y 0 warnings**.
3. Crear/actualizar `index.html` con los colores y logo reales de la app.
4. `app.json`: añadir `expo-build-properties` con `buildArchs: ["arm64-v8a"]`.
5. `npx eas-cli@latest build -p android --profile preview` → obtener el APK.
6. `git add <archivos>` → commit por etapa → **push solo tras mi OK**.
7. `gh release create vX.Y.Z …apk` (o subir por navegador si da 408).
8. Activar GitHub Pages y verificar que el CTA de la landing descarga el APK.

---

## Problemas conocidos (chuleta)

| Síntoma                                 | Causa                                   | Solución                                                |
| --------------------------------------- | --------------------------------------- | ------------------------------------------------------- |
| `expo-doctor` exit 1 con "20/20 passed" | Sandbox bloquea `C:\Users\<user>\.expo` | Whitelist de la ruta o `$env:USERPROFILE` temporal      |
| `expo install` falla con `EPERM`        | Caché `native-modules-cache` en el home | Igual que arriba / usar `npm install`                   |
| `gh release upload` → `HTTP 408`        | Subida grande cortada                   | Crear Release sin asset y subir aparte, o por navegador |
| APK pesa ~100 MB                        | Es universal (4 ABIs)                   | `expo-build-properties` → `buildArchs: ["arm64-v8a"]`   |
| Emulador Android no instala el APK      | Emulador es `x86_64`                    | Usar APK universal o build por ABI                      |
| URL de artefacto EAS caduca             | Es temporal                             | Adjuntar el APK al Release de GitHub                    |
