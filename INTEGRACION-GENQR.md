# GenQR - API dinámica + OLED Studio v2

Este ZIP es un **paquete de actualización**, no un clon completo del repositorio. Se basa en los archivos públicos consultados en `Ameth1208/qr-app`, rama `main` (11 de diciembre de 2026). No se pudo clonar el repositorio desde el entorno de trabajo. No se incluyen credenciales, dependencias ni datos reales.

## Instalar sobre el proyecto original

1. Descarga o clona tu repositorio y crea una rama nueva. Conserva una copia de tu `.env.local` y de tus datos de Firestore.
2. Copia el contenido de `src/` de este paquete sobre `src/` de tu repositorio. Acepta reemplazar los archivos existentes del mismo nombre; conserva los demás archivos. Copia `tests/` y este documento también. No borres `src/lib/firebase.ts`, `src/components/features/qr/form/`, `src/app/layout.tsx`, ni los archivos de configuración actuales.
3. Instala una única dependencia adicional: `npm install qrcode` (o `pnpm add qrcode` si utilizas pnpm). El proyecto original ya incluye `@types/qrcode`, `firebase`, `qr-code-styling`, React y Next.js. Usa un solo gestor de paquetes y conserva su lockfile actualizado.
4. Conserva las variables `NEXT_PUBLIC_FIREBASE_*` actuales. Añade `QR_API_KEY` al entorno del servidor. Si no tienes `NEXT_PUBLIC_BASE_URL`, su valor por defecto continúa siendo `https://qrz.vercel.app`.
5. Ejecuta `npm run dev`, `npx tsc --noEmit`, `npm run build` y `node --test tests/qr-contracts.cjs`.

Generar la API key de uso administrativo:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Añade la salida en `.env.local` o Vercel Environment Variables, sin el prefijo `NEXT_PUBLIC_`. No la subas a GitHub ni la incluyas en código cliente.

```dotenv
NEXT_PUBLIC_BASE_URL=https://qrz.vercel.app
QR_API_KEY=REEMPLAZAR_POR_CLAVE_GENERADA
# Mantener todas las NEXT_PUBLIC_FIREBASE_* existentes
```

En desarrollo local usa `NEXT_PUBLIC_BASE_URL=http://localhost:3000` **solo** con una base de pruebas; los códigos creados con ese origen no son accesibles desde un teléfono externo a tu PC. Para publicar, vuelve al dominio original de producción. El dominio forma parte del QR: no cambies el dominio ni retires la ruta antigua si ya tienes códigos impresos.

## Qué permanece igual en Firebase

- Colección `urls`.
- Campos `originalUrl`, `shortId`, `clicks`, `createdAt`, `updatedAt`.
- Los seis caracteres son sensibles a mayúsculas y minúsculas.
- La búsqueda histórica sigue usando el campo `shortId`, no el ID del documento. No se migran ni eliminan registros antiguos.
- Los registros nuevos usan el `shortId` también como ID de documento, de manera que un transaction reserva el código de forma atómica. Se consulta previamente si el código existe entre los documentos antiguos. **Despliega todos los escritores actualizados juntos**: la versión anterior usaba `addDoc` sin reserva transaccional y podría generar una colisión durante un despliegue mixto. Un código histórico duplicado sigue redirigiendo al primer documento como antes; la API administrativa devuelve 409 para que no se modifique un documento ambiguo.
- La imagen QR no se guarda en Firebase; se vuelve a generar a partir del enlace corto. No se añade una nueva colección.
- Las nuevas URL dinámicas y las redirecciones permiten solo HTTP/HTTPS sin credenciales. Si guardaste anteriormente otros esquemas (por ejemplo, `mailto:`), revisa esos registros antes del despliegue; esta versión no los redirige.
- Las estadísticas de clics se incrementan al resolver `/r/:id`; una lectura administrativa no incrementa el contador. Si falla solo el contador, el destino todavía se abre. No equivale a una métrica de escaneos únicos.

## API v1

Todos los endpoints de `/api/v1/qr` requieren `Authorization: Bearer <QR_API_KEY>`. La clave es administrativa y compartida; esta primera fase no ofrece claves por cliente, cuentas, cuotas ni permisos por enlace. El generador público conserva el flujo actual de creación mediante server action; no recibe ni expone la clave administrativa.

### Crear

```sh
curl -X POST 'https://qrz.vercel.app/api/v1/qr' \
  -H 'Authorization: Bearer YOUR_API_KEY' \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://ejemplo.com/catalogo","format":"png","size":512}'
```

`url` es obligatorio; `format` (`png`, `svg`) y `size` (128 a 2048, entero, default 512) son opcionales. Este endpoint genera QR dinámicos para URL HTTP/HTTPS. `mode`, si se envía, debe ser `dynamic`. El código lo asigna el servidor. La respuesta HTTP 201 contiene `success`, `data.shortId`, `data.qrData`, `data.originalUrl`, `data.clicks`, `data.format`, `data.size` y `data.qrImage` (data URL PNG o SVG en base64). Una repetición de POST crea un enlace nuevo; no hay idempotencia en esta versión.

### Consultar / regenerar imagen

```sh
curl 'https://qrz.vercel.app/api/v1/qr/aB3kL9?format=svg&size=1024' \
  -H 'Authorization: Bearer YOUR_API_KEY'
```

### Cambiar destino sin volver a imprimir

```sh
curl -X PATCH 'https://qrz.vercel.app/api/v1/qr/aB3kL9' \
  -H 'Authorization: Bearer YOUR_API_KEY' \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://ejemplo.com/nuevo-catalogo"}'
```

El `shortId` y `qrData` permanecen iguales si el origen configurado no cambia. El ejemplo `aB3kL9` es ilustrativo, no un enlace creado. La ruta pública sigue siendo `GET /r/:id`, sin autenticación. Los errores API devuelven `{ success: false, error: { code, message } }`, con códigos 400, 401, 404, 409, 413, 415, 500 o 503 según el caso. No se exponen errores internos de Firestore al consumidor.

## UI v2

- Estudio de dos columnas con pestañas Contenido y Diseño, navbar flotante con aproximación CSS a Liquid Glass, modo claro/oscuro OLED y preferencia de sistema.
- Cuatro tipos de contenido con iconos SVG. Elegir texto, Wi-Fi o contacto activa automáticamente modo estático; el sitio web admite modo dinámico y estático. Se preservan los datos al cambiar de pestaña.
- Vista previa de muestra claramente etiquetada antes de crear el QR. El render real del navegador utiliza `qr-code-styling` y la vista previa se actualiza al cambiar la apariencia. La muestra no se puede descargar desde los controles de exportación.
- Cinco formas de módulos, tres estilos de esquinas, paletas, colores editables por hexadecimal, aviso orientativo de contraste (no certifica que un código sea escaneable), carga de logotipo por selección o arrastre y restablecimiento de estilo.
- Popovers reutilizables para cifrado, tema, formato y resolución. Navegación por teclado, selección, Escape y cierre al salir. Exportación PNG/SVG de 256, 512, 1024 o 2048 píxeles.
- El contenido modificado requiere generar otra vez. No se crea otro enlace por cambiar solo la apariencia o repetir la generación con el mismo resultado. El destino de un QR dinámico existente se puede editar mediante PATCH autenticado; el botón de generar contenido actualizado crea un nuevo código.
- La vista previa muestra el identificador y la URL corta, con copia y apertura del enlace. Abrirlo registra una visita.
- `/developers` incluye navegación por endpoint, ejemplos cURL, JavaScript y Go, resaltado de sintaxis, copia y parámetros de las solicitudes. Los ejemplos de respuesta no proceden de llamadas reales.
- Separación de hooks (`use-qr-studio` y `use-qr-appearance`), construcción de contenido (`lib/qr/studio-content.ts`), formulario, personalización, vista previa, popovers y documentación.

No se añaden dependencias a las de la actualización anterior. Las animaciones son CSS, no Framer Motion ni Anime.js. Se respeta `prefers-reduced-motion`. El tema utiliza el fondo #000000 y acentos azules únicamente en interacción. Los estilos del QR se mantienen en memoria durante la sesión, no en Firebase. La API sigue devolviendo un QR estándar sin logotipo ni estilos personalizados; las personalizaciones se exportan desde el navegador. Verifica la legibilidad con un dispositivo real antes de imprimirlo.

## Seguridad y despliegue

La implementación conserva el SDK web de Firebase y la conexión existente (`src/lib/firebase.ts`). La API key protege las rutas HTTP administrativas, **no las reglas de seguridad de Firestore**. No se pudieron consultar tus reglas de producción. Verifica que las operaciones de consulta y reserva transaccional sean compatibles con tus reglas. Si hoy permites lecturas/listados/escrituras directas sin autenticación, terceros podrían acceder o modificar documentos sin pasar por esta API. Antes de una publicación con datos privados, migra el adaptador de servidor a Firebase Admin SDK con identidad de servicio y restringe el acceso directo con reglas; conserva la colección y sus campos. No despliegues reglas de prueba abiertas en producción. Añade cuotas/rate limiting de plataforma y mecanismos antiabuso para el generador público, pues es un acortador de enlaces. No se incluyen dichos controles de infraestructura ni gestión multiusuario en este paquete.

## Verificación

- Ejecutadas 15 pruebas: 12 de contratos, HTTP y rutas con adaptadores simulados para almacenamiento y renderizado QR, y 3 de construcción/validación del contenido del Studio. Comprueban validación, autorización, código corto, lectura, cambios de destino y compatibilidad de la server action.
- El entorno no pudo descargar el repositorio completo ni instalar las dependencias. No se ha ejecutado la compilación de Next.js, la UI React en ejecución, el encoder real ni las operaciones en Firebase. Se revisó una representación HTML/CSS estática derivada de los componentes TSX en Chromium (320, 390, 850 y 1440 px); la muestra QR se generó con un encoder independiente para esa comprobación. No es una prueba de interacciones React. 22 archivos TS/TSX pasaron comprobación sintáctica y CSS pasó el parser. No se han modificado datos reales o el repositorio remoto.
- Para realizar una prueba real en un proyecto Firebase aislado, ejecuta el servidor de desarrollo con tu base de pruebas. El script requiere una autorización explícita para crear y editar un enlace de prueba:

```sh
QR_TEST_BASE_URL=http://localhost:3000 QR_TEST_API_KEY=TU_CLAVE_DE_PRUEBA QR_TEST_ALLOW_WRITE=1 node tests/smoke-qr.mjs
```

El script crea un documento de prueba, comprueba PNG y SVG, modifica el destino y comprueba la redirección. No elimina el documento al finalizar; bórralo manualmente de tu proyecto de pruebas si lo necesitas. No ejecutes contra producción salvo que aceptes crear ese registro.
