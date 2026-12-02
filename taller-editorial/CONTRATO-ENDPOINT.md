# Propuesta de integración del taller con adminpanel

Documento de propuesta: el endpoint aún no existe y sus rutas y campos deberán acordarse con el proyecto adminpanel. El taller no publica automáticamente en esta fase.

## Objetivo y alcance

Un único punto de entrada autenticado por cliente para consultar el contexto del sitio y, mediante otra operación del mismo endpoint, recibir un artículo, su imagen principal, imágenes secundarias y entre 5 y 8 PDF. Cada PDF debe subirse también a la galería del cliente llamada «PDFs». La opción es exclusiva para el cliente autorizado, desactivada por defecto y no visible para otros clientes.

## Lectura: categorías y rutas

`GET /api/taller-editorial` devuelve categorías activas con `id`, `nombre`, `slug`, identificador del sitio y rutas públicas ocupadas (incluidos borradores y rutas reservadas cuando corresponda). Para sitios grandes, admitir paginación o búsqueda exacta de slug mediante parámetros, en vez de devolver obligatoriamente todas las URL. El servidor es la autoridad y vuelve a comprobar unicidad al crear.

Ejemplo de respuesta: `{ "sitio": { "id": "..." }, "categorias": [{ "id": "...", "nombre": "Infantil", "slug": "infantil" }], "rutas": ["/ejemplo"], "siguienteCursor": null }`.

## Escritura: publicación

`POST /api/taller-editorial` con `multipart/form-data`:

- `articulo`: JSON UTF-8 con `titulo`, `slug`, `extracto`, `tituloSeo`, `descripcionSeo`, `categoriaPrincipalId`, `categoriaAdicionalIds` y `contenidoHtml`.
- `imagenPrincipal`: un archivo JPG, PNG o WebP.
- `imagenesSecundarias`: cero o más archivos. Para referenciarlos dentro de `contenidoHtml`, acordar marcadores explícitos como `taller://imagen/0` que el servidor sustituye por las URL públicas definitivas.
- `pdfs`: entre 5 y 8 archivos PDF, en el orden deseado. El servidor los sube a la galería «PDFs» del sitio y añade al final del artículo enlaces a copias públicas compatibles con las vistas previas existentes. No duplicar enlaces si el HTML ya los incluye; elegir una sola estrategia en el contrato final.
- `Idempotency-Key`: cabecera única por intento lógico para que un reintento no cree artículos ni archivos duplicados. Una clave reutilizada con contenido distinto debe dar conflicto.

La operación debe publicar solo después de guardar correctamente artículo y archivos; si falla, informar de manera explícita y evitar dejar una publicación incompleta. La implementación debe documentar cómo revierte o reanuda archivos parciales y cómo se recupera un resultado después de un corte de conexión. No borrar recursos preexistentes al compensar fallos.

Respuesta satisfactoria sugerida: `{ "id": "...", "estado": "publicado", "slug": "...", "urlPublica": "https://webdelmaestro.com/...", "imagenPrincipalUrl": "...", "imagenesSecundarias": [], "pdfs": [{ "nombre": "...", "urlPublica": "...", "galeriaId": "..." }] }`. La URL debe ser la canónica real. Si la web aún no la sirve, devolver el estado conocido sin afirmar que ya está accesible.

Errores: `400` formato o campos inválidos; `401/403` acceso; `409` slug ocupado o idempotencia en conflicto; `413/415` archivo no admitido; `422` datos incompletos; `5xx` error de servidor. Cada respuesta debe incluir un código legible y mensaje, sin credenciales ni trazas internas.

## Acceso y autorización

Autenticación y privilegios limitados al sitio y a esta función, mediante el mecanismo seguro que acuerde adminpanel. No guardar secretos en el repositorio ni en el JSON del artículo. El servidor determina el cliente a partir de las credenciales, nunca de un identificador enviado por el cliente. Definir límites de tamaño y tipos reales admitidos; no exponer archivos privados originales por accidente.

## Flujo humano obligatorio

El taller crea localmente el artículo y los PDF y presenta al usuario un PDF terminado. Solo cuando el usuario da su visto bueno para ese artículo se llama al `POST`. Consultar el `GET` y preparar archivos no constituye aprobación. Se abre después la URL devuelta; las comprobaciones de contenido las realizará el usuario.
