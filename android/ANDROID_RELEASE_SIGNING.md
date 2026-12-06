# Firma permanente de MAX CUBA CLIMA

La APK de depuración se genera automáticamente. Para obtener una APK de lanzamiento firmada con una clave permanente, el propietario debe crear y custodiar una clave privada. **No subas el archivo .jks al repositorio ni lo compartas públicamente.** Perder esta clave puede impedir que Android acepte futuras actualizaciones instaladas sobre la misma aplicación.

## 1. Crear la clave en un ordenador con Java

Abre una terminal en una carpeta privada y ejecuta:

```bash
keytool -genkeypair -v -keystore max-cuba-clima-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias max-cuba-clima
```

Guarda el archivo `max-cuba-clima-release.jks`, la contraseña del almacén, el alias y la contraseña de la clave en un lugar seguro. No pierdas ninguno.

## 2. Convertir el archivo a Base64

En macOS o Linux:

```bash
base64 -w 0 max-cuba-clima-release.jks
```

En PowerShell:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("max-cuba-clima-release.jks"))
```

Copia el resultado completo solo al campo secreto de GitHub, no a un archivo público.

## 3. Crear cuatro GitHub Actions secrets

En el repositorio, abre Settings → Secrets and variables → Actions → New repository secret. Crea estos cuatro secretos:

- `ANDROID_KEYSTORE_BASE64`: contenido Base64 del archivo JKS.
- `ANDROID_KEYSTORE_PASSWORD`: contraseña del almacén.
- `ANDROID_KEY_ALIAS`: `max-cuba-clima` (o el alias elegido).
- `ANDROID_KEY_PASSWORD`: contraseña de la clave.

Después ejecuta manualmente el workflow **Build MAX CUBA CLIMA APK**. Si los cuatro secretos están configurados, publicará el artefacto `MAX-CUBA-CLIMA-APK-RELEASE`.

## Importante

- Conserva al menos dos copias privadas y seguras de la clave y sus contraseñas.
- No cambies ni regeneres la clave para futuras versiones de esta misma aplicación.
- La firma permanente permite actualizaciones compatibles; no garantiza por sí sola que todas las versiones sean compatibles en sus datos o funciones.
- Sin esos cuatro secretos, el workflow genera únicamente la APK de depuración.
