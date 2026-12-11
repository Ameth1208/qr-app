# GenQR Studio v2

Paquete acumulativo de actualización para `Ameth1208/qr-app`. Si ya aplicaste el ZIP anterior, basta con copiar `src/` y `tests/` sobre tu proyecto. Si partes del repositorio original, sigue INTEGRACION-GENQR.md y conserva Firebase y las variables existentes. El backend API, la server action y el redirect se conservan byte por byte respecto al paquete anterior.

La UI ahora tiene dos columnas, negro OLED/blanco, navbar translúcida, campos de foco fino, selectores popover, pestañas de contenido/diseño, QR de muestra, personalización de módulos, esquinas, color y logo, exportaciones ajustables, y documentación de API con ejemplos y copia de código. No se añade un sistema de cuentas ni un gestor de enlaces existente; editar destinos sigue siendo una operación de la API autenticada.

Pruebas: `node --test tests/qr-contracts.cjs` (15/15), `node tests/check-source.cjs` (22 archivos sin errores de sintaxis, no equivale a typecheck). Revisar `npx tsc --noEmit` y `npm run build` después de instalar dependencias. La previsualización visual fue estática en Chromium; npm y Firebase no estuvieron disponibles.
