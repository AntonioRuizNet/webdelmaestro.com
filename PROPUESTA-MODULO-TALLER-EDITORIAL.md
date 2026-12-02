# Prompt para implementar el módulo Taller editorial en AdminPanel

Actúa como desarrollador sénior full stack del proyecto **AdminPanel | Hosting | IA**. Antes de implementar, inspecciona el repositorio real, sus instrucciones, arquitectura, sistema de clientes, permisos, blog, galerías, almacenamiento, generación con IA y pruebas existentes. Adapta esta propuesta a los componentes y patrones ya implantados. No supongas que los nombres o rutas de ejemplo de este documento ya existen.

## Objetivo

Implementar un módulo reutilizable llamado **Taller editorial**, integrado en adminpanel, que permita preparar artículos y cuadernos educativos con un coste de IA lo más bajo posible y publicar el resultado en el blog del cliente. El primer caso de uso es **webdelmaestro.com**, pero la funcionalidad debe servir a otros clientes y nichos sin imponerles sus criterios editoriales ni alterar sus flujos.

Una persona indicará el tema y el taller preparará el contenido editorial, la imagen principal, imágenes en el contenido y entre 5 y 8 PDF cuando así esté configurado para ese cliente. La composición de las fichas debe apoyarse en plantillas y recursos locales del servidor, evitando pedir a la IA que reconstruya el diseño o la infraestructura para cada artículo. El contenido se adapta a cada tema y edad; las plantillas no deben generar páginas repetitivas sin valor educativo.

## Aislamiento y activación por cliente

- El taller debe ser una capacidad activable **individualmente para cada cliente o sitio**, desactivada por defecto. Los clientes que no la tengan activada no deben ver el módulo ni poder acceder a sus operaciones mediante URL o API.
- Autorizar cada operación en el servidor según la sesión, el cliente, el sitio y los permisos ya existentes. No confiar en identificadores de sitio suministrados por el navegador sin verificar su pertenencia y autorización.
- Configuración editorial, plantillas, imágenes, archivos, trabajos y credenciales quedan aislados por cliente. Conservar los permisos de los originales de galería al crear copias públicas para el blog.
- La funcionalidad es opcional y no debe cambiar ni romper la creación manual o la automatización de blog ya existentes.

## Flujo funcional propuesto

1. El usuario abre el taller, selecciona un sitio autorizado si procede e indica tema, etapa o público, materia, idioma y cualquier instrucción adicional. Puede escoger una configuración guardada o ajustar los parámetros aplicables a ese trabajo.
2. El módulo consulta las categorías y rutas reales del sitio y permite elegir categoría principal y adicionales. Sugiere una URL descriptiva y evita colisiones con artículos, borradores y rutas reservadas. Para sitios grandes, usar búsqueda o paginación; no es obligatorio transferir el listado completo. El servidor vuelve a comprobar la unicidad al publicar y comunica conflictos sin sobrescribir contenido.
3. La IA genera la propuesta editorial necesaria: título, texto estructurado, título SEO, metadescripción, extracto, actividades y datos para componer los PDF. La palabra clave principal es el tema. Usar una petición estructurada o la estrategia existente más eficiente, sin prometer que una sola llamada bastará para todos los temas. Usar fuentes contrastables cuando el tema lo requiera y no inventar recursos ni referencias.
4. La imagen principal se genera para cada artículo y representa fielmente su tema y la ficha real. Variar la composición: no incorporar personajes por defecto; por ejemplo, mostrar números, palabras o sumas según corresponda. Ofrecer el proveedor y modelo de imagen existentes de la plataforma o el mecanismo que resulte viable, manteniendo sus costes separados y visibles si están disponibles.
5. El taller selecciona imágenes pertinentes de la galería local del sitio para los contenidos de las fichas e incluye al menos una imagen de galería en una zona central del artículo. Permitir sustituirlas manualmente. No inventar ni usar recursos de otro cliente. Si falta una imagen necesaria, solicitarla al usuario según la configuración editorial; no fingir que está disponible.
6. Generar los PDF localmente en el servidor a partir de plantillas configurables, con datos y actividades diferentes. El resultado debe poder verse y descargarse antes de publicarse.
7. **Antes de publicar, mostrar al usuario uno de los PDF terminados y esperar su visto bueno explícito para ese artículo.** El sistema debe permitir abrir cualquier otro PDF si el usuario lo desea. Asociar la aprobación a una versión concreta de los materiales: si cambia el artículo, la imagen o cualquiera de los PDF después de aprobar, invalidar la aprobación y solicitarla de nuevo. Preparar, guardar o previsualizar no equivale a aprobar.
8. Tras la aprobación, publicar mediante un único flujo de usuario que guarde el artículo y sus archivos, suba los PDF a la galería «PDFs» del sitio y los enlace al final del artículo para que webdelmaestro genere sus vistas previas. Abrir la URL pública devuelta para revisarla con el usuario. Informar si la URL aún no es accesible, sin afirmar que lo es.

El usuario realizará personalmente las comprobaciones de contenido y diseño. No añadir un paso obligatorio de revisión editorial automática o comprobaciones adicionales por artículo. Sí son necesarias las validaciones técnicas mínimas para operar correctamente: permisos, campos, tipos y tamaños de archivo, integridad del proceso, prevención de colisiones y manejo de errores. La aprobación del PDF es obligatoria y no sustituye a esas validaciones técnicas.

## Pautas editoriales iniciales de webdelmaestro

Guardar estas pautas como configuración específica de webdelmaestro, editable por el cliente. Otros clientes deben disponer de sus propias opciones y no heredar contenidos educativos si no desean usarlos.

- Escribir en español para maestros y padres, con objetivo informativo y tono cercano, profesional y divulgativo.
- Orientar el artículo a unas 500 palabras; adaptar extensión y estructura al tema. Responder a la intención de búsqueda, integrar de forma natural la palabra clave, usar encabezados descriptivos, título SEO y metadescripción.
- Aportar información precisa y contrastable, ideas originales, ejemplos, soluciones prácticas y enlaces internos relevantes existentes. Evitar lenguaje artificial, estructuras repetitivas, relleno, afirmaciones inventadas y conclusiones redundantes. Usar llamadas a la acción naturales, sin exceso comercial.
- Generar una imagen principal relevante y al menos una imagen de la galería en la parte central del texto.
- Preparar entre **5 y 8 PDF diferentes por artículo**. Cada PDF tendrá **una portada más entre 4 y 6 páginas de actividades**: entre 5 y 7 páginas totales por PDF.
- Mantener el contenido adecuado a la edad y las actividades variadas, útiles y específicas del tema.

## Plantilla de PDF reutilizable

Desarrollar un motor de plantillas con parámetros editables y valores predeterminados por cliente. Evitar que el modelo de IA controle coordenadas de bajo nivel para cada página: la aplicación debe combinar contenido estructurado con bloques y estilos reutilizables.

### Portada

- Logo, título, categoría y una imagen relacionada procedente de las galerías disponibles.
- Permitir configurar tipografía, tamaños, colores, márgenes, posición y escala del logo, título, categoría e imagen, así como otros elementos visuales. Mantener una composición legible y apropiada para el público.

### Páginas de actividades

- Cada página, salvo la portada, incluye logo y encabezado descriptivo compactos; debajo del encabezado, separador; luego campos para nombre y fecha; después la actividad y al pie el aviso de gratuidad.
- Para webdelmaestro, el pie debe expresar: «Material gratuito de webdelmaestro.com. Prohibida su venta». Debe ser configurable por cliente.
- Usar una fuente redondeada, apropiada para niños y compatible con español. La tipografía debe estar disponible en el servidor con licencia de uso y distribución adecuadas y ser incrustada correctamente; no depender de una fuente instalada solo en el ordenador de Antonio.
- Márgenes reducidos con espacio suficiente para imprimir y responder. Permitir ajustar márgenes, espaciados, tamaño del texto, número de elementos, espacio de respuesta, colores y dimensiones según la actividad.
- Incorporar una imagen pertinente de la galería **cada dos o tres actividades**, integrada y alineada con la actividad correspondiente. Permitir definir su ubicación, tamaño y escala sin que tape contenido o espacio de respuesta.
- Toda numeración debe acompañar al enunciado o contenido correspondiente; evitar números aislados, encabezados solapados y separadores que atraviesen nombre o fecha.
- Soportar bloques extensibles: texto e instrucciones, líneas para escribir, casillas o series, selección, emparejamiento, dibujo/coloreado, imágenes y operaciones. Cada bloque debe parametrizar su contenido y disposición. Añadir otros tipos según la arquitectura real; no obligar a que todos los temas utilicen los mismos bloques.
- La vista previa pública de los PDF debe ser compatible con el mecanismo existente de webdelmaestro, que detecta enlaces a PDF al final del artículo. Revisar la implementación real antes de elegir el formato de los enlaces.

## Galería local y recursos

- Antonio descargará las imágenes de la galería en una carpeta local del proyecto webdelmaestro excluida de Git. El módulo en adminpanel puede ejecutarse en otro equipo o servidor: **no presuponer acceso directo a esa carpeta local**. Diseñar una forma explícita de importar o sincronizar los recursos al almacenamiento del sitio, con los permisos y límites existentes, o documentar la alternativa viable. No crear una segunda copia pública de todos los originales de forma indiscriminada.
- Permitir buscar recursos por nombre, categoría y etiquetas, y seleccionar los utilizados. El cliente debe poder sustituir una imagen seleccionada.
- Los PDF finales deben almacenarse en la galería «PDFs» del sitio y sus enlaces públicos deben quedar asociados al artículo. Definir qué ocurre si la galería no existe y ofrecer una resolución compatible con las reglas del producto.

## Publicación mediante una operación integrada

El usuario propuso un endpoint exclusivo para el taller. Si se mantiene una API, proponer una interfaz de lectura para categorías y disponibilidad de rutas y una operación de escritura que reciba conjuntamente artículo, imagen principal, imágenes secundarias y PDF. Puede ser una sola ruta con operaciones diferenciadas o adaptarse al diseño existente de adminpanel.

Una propuesta inicial está en `taller-editorial/CONTRATO-ENDPOINT.md` del proyecto webdelmaestro; tratarla como propuesta, no como API existente. El endpoint debe:

- Aplicar autenticación y autorización por sitio y capability del taller, tanto en lectura como en escritura.
- Resolver referencias a imágenes secundarias por identificadores estables, no por rutas arbitrarias aportadas por el cliente.
- Crear los enlaces públicos de PDF y ubicarlos al final del artículo sin duplicados, manteniendo los originales de la galería con sus permisos.
- Gestionar el fallo parcial y los reintentos sin artículos duplicados ni publicaciones incompletas. Usar idempotencia o el mecanismo equivalente del proyecto; documentar qué se revierte y qué queda recuperable.
- Responder con estado real, ID del artículo, slug y URL canónica, y referencias a imágenes y PDF. Ofrecer errores claros para conflicto de slug, permiso, archivos y fallos de servicio; no filtrar secretos.
- Exigir una aprobación vigente asociada a la versión exacta del material antes de publicar. Esto debe aplicarse también en el servidor, no solo escondiendo el botón en la interfaz.

## Coste y experiencia

- Optimizar el uso de IA mediante plantillas persistentes, configuración compacta y generación estructurada de contenido. Composición de PDF, manipulación de imágenes y almacenamiento deben usar procesamiento convencional cuando sea posible.
- Mostrar, si el proveedor y el sistema existentes lo permiten, consumo o estimación de texto e imagen por separado, aclarando que es orientativo. No garantizar un porcentaje de ahorro hasta medirlo.
- Permitir reintentar solo la fase fallida y reutilizar los materiales ya generados, manteniendo la aprobación coherente con la versión resultante.
- El usuario quiere producir muchos artículos; priorizar una interfaz clara y un flujo ágil sin ocultar el paso de aprobación.

## Criterios de aceptación

1. Un cliente sin la capacidad no ve ni puede utilizar el taller; webdelmaestro puede activarlo individualmente.
2. El usuario puede preparar contenido y obtener entre 5 y 8 PDF, cada uno con portada y 4–6 páginas de actividades, con la configuración indicada y recursos del cliente.
3. El usuario puede ver al menos un PDF completo antes de aprobar y publicar. La publicación está bloqueada sin aprobación válida; cualquier cambio posterior la invalida.
4. El artículo publicado conserva categoría principal, categorías adicionales, SEO, imagen principal, imagen central y PDF alojados en la galería «PDFs», enlazados al final y compatibles con la vista previa existente.
5. El servidor impide sobrescrituras por conflicto de rutas, aísla los clientes, comunica fallos con claridad y permite reintentar sin duplicados.
6. Al publicar, se devuelve y abre la URL pública real. Si todavía no es accesible, se informa de ello sin indicar una verificación inexistente.
7. Los flujos existentes de blog, galerías y automatización siguen funcionando. Las pautas y configuración son por cliente.

## Entrega esperada

Primero identifica qué partes existen y cuáles faltan, y comunica brevemente las decisiones técnicas que resulten del repositorio. Implementa el módulo de extremo a extremo dentro del alcance autorizado, con migraciones necesarias, controles de acceso, interfaz, generación, almacenamiento e integración de publicación. Comprueba los cambios y entrega instrucciones para activar la funcionalidad en webdelmaestro, importar la galería y realizar el primer artículo. Si una dependencia externa o una decisión de producto impide terminar, deja documentado el bloqueo exacto sin afirmar que la funcionalidad está completa.
