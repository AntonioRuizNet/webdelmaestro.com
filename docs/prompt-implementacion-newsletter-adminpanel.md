# Prompt para el chat que implementará Newsletter

Copia el texto siguiente en el chat que trabaje sobre `C:/dev/adminpanel`.

---

Implementa una aplicación «Newsletter» en mi adminpanel para Web del Maestro, integrada con la API de Mailrelay para gestionar datos y consultar resultados. La prioridad es trabajar con el plan gratuito y organizar la reactivación de una lista histórica por ciclos.

**Requisito obligatorio: NO usar la API para enviar emails.** Todos los envíos y pruebas de correo se harán manualmente desde la interfaz de Mailrelay. No implementes botones, rutas, llamadas, programación ni automatizaciones que manden correos mediante API. No sustituyas esos envíos por Resend, SMTP u otro proveedor.

Lee primero:

1. `C:/dev/adminpanel/AGENTS.md` y los AGENTS más específicos que correspondan a los archivos que vayas a tocar.
2. `C:/dev/adminpanel/docs/DOCUMENTACION.md`, especialmente arquitectura, APIs públicas, integraciones y Web del Maestro.
3. `C:/dev/adminpanel/docs/ROADMAP.md`.
4. `C:/dev/webdelmaestro.com/docs/especificacion-newsletter-mailrelay-adminpanel.md`, que contiene las funcionalidades, restricciones, modelo de datos propuesto, condiciones de la cuenta y criterios de aceptación.

La especificación es una propuesta para implementar, no evidencia de que sus rutas, modelos o pantallas ya existan. Revisa código real y contratos vigentes. No atribuyas a la API flags o garantías que no estén documentados. Si hay una restricción vigente sobre cambios de esquema de Web del Maestro, resuélvela antes de aplicar una migración; no la ignores por tratarse de una funcionalidad nueva.

## Resultado esperado

Una aplicación coherente con el resto del panel, aislada por Site/Tenant, que permita:

- Conectar una cuenta Mailrelay mediante una clave restringida, cifrada y solo en servidor.
- Mostrar conectividad, permisos comprobados, remitente, cuota real, fecha de renovación y última sincronización.
- Guardar el inventario completo de suscriptores localmente, deduplicar y gestionar origen, consentimiento, exclusiones e historial.
- Importar XLSX/CSV con vista previa y progreso, y sincronizar al proveedor solo los lotes elegibles y autorizados que quepan en su almacenamiento y cuota.
- Gestionar grupos y etiquetas propios sin afectar a los existentes.
- Organizar ciclos y lotes, con selección reproducible y separación entre importado, preparado, sincronizado y enviado observado.
- Editar y previsualizar contenido y, si el contrato permite hacerlo sin efectos de correo, guardar un borrador en Mailrelay.
- Abrir el borrador en Mailrelay para que yo pruebe y envíe allí manualmente.
- Consultar resultados de esos envíos manuales y sincronizar bajas.
- Reconciliar la continuidad por clic en el CTA exacto, versionar el texto y su procedencia y retirar de futuros envíos a quienes no confirmen en el plazo configurado.

## Contexto de la cuenta y lista

Cuenta: `https://webdelmaestro1.ipzmarketing.com`. La clave API no está incluida en estos documentos y no debes buscar ni copiar contraseñas o cookies. Diseña una conexión segura para que pueda introducirse después.

El 31/12/2026 se observó un plan gratuito con 80.000 envíos y 20.000 destinatarios distintos por ciclo, consumo cero en la observación inicial, antes de las dos pruebas, siguiente renovación 31/01/2027 13:23 según la interfaz. Esos valores deben releerse cuando se conecte la cuenta, no fijarse como estado actual permanente. La capacidad documentada de almacenamiento es 40.000 contactos y las cuentas nuevas pueden tener límites temporales.

Se revisó un remitente confirmado, ID 1, `webdelmaestro@webdelmaestro.com`; un grupo `Default`, ID 1, con un contacto; ninguna clave API. Después se añadieron en Cloudflare los dos CNAME de DKIM y `emails.webdelmaestro.com` sin proxy. Mailrelay mostró SPF, DKIM, DMARC y dominio personalizado como Configurado. No recrees registros ni cambies el correo de Zoho: revalida el estado actual primero.

Lista: 67.316 direcciones distintas originales; 23 de sustitución en `wordpress.invalid` separadas; 67.293 en la hoja `Emails`. Conservar todos los registros como inventario, pero no activar las 23 excluidas. La comprobación de formato no verifica buzones. El propietario confirma que el origen es The Newsletter Plugin y que hubo doble opt-in; autorizó aceptar la declaración y exención del importador. No conserva pruebas individuales ni copias antiguas de WordPress. Registra esa declaración del propietario sin inventar evidencia histórica, fechas o IP y sin tratar el estado remoto «activo» como un nuevo consentimiento explícito.

El primer lote orientativo es 19.000. Luego 19.000, 19.000 y 10.293 si los cupos reales lo permiten. No presupongas que terminará en cuatro ciclos: los confirmados anteriores que reciban correos, nuevas altas y cualquier uso externo a esta app también consumen capacidad. El propietario ha descartado planes de pago. Solo se permite una cuenta gratuita por proyecto/usuario.

Ya existen: grupo C01 ID 2 con 19.000 contactos, importación ID 1 completada; grupo Confirmados ID 3 con el contacto propio ID 1 tras el clic de la segunda prueba, el 31/12/2026 14:14:49; boletín ID 1; automatización ID 1 activa, «WDM - Continuidad por clic - Sin envios». Esta regla escucha solo `https://webdelmaestro.com/?wdm_newsletter=continuar_v1` y añade solo al grupo 3: no contiene ningún envío. Clics activado, aperturas desactivado. Dos pruebas enviadas por interfaz al buzón propio. El propietario ha autorizado enviar C01 cuando la pantalla esté publicada; consulta el resultado final al pie de la especificación y el estado real de Mailrelay antes de actuar. No lo reenvíes ni lo dupliques.

El formulario nativo ID 1, `https://webdelmaestro1.ipzmarketing.com/f/jebuzqel2_4`, está conservado pero ya no interviene en la continuidad. Por decisión expresa del propietario, **un clic en el CTA basta: no pedir formulario ni otro correo**. La pantalla de agradecimiento está implementada en la web cliente. Abrir directamente su URL genérica no identifica ni da de alta: la confirmación procede del clic rastreado en el correo. Los escáneres pueden producir falsos clics; no presentar este método como prueba garantizada de acción humana o nuevo doble opt-in.

Reconciliar los IDs existentes. Las otras 48.293 direcciones siguen en tres CSV locales. Hay una tarea local Codex activa, ID `157f91d4-73dd-4f4e-aae6-6efcd8ed2aa5`, para preparar C02/C03/C04 y avisar el 1 de febrero/marzo/abril de 2027 a las 10:00 Europe/Madrid, sin enviar. No duplicar ese calendario con otro proceso sin reconciliarlo. Revisar cupos reales, almacenamiento, bajas, confirmados y archivo de no respuesta tras 14 días desde el envío observado. No existe aún limpieza automática de servidor. No aceptar nuevas declaraciones legalmente vinculantes ni borrar permanentemente por el mero hecho de recibir este prompt.

Los archivos privados locales están en `C:/Users/Antonio/.codex/visualizations/2026/12/31/01a2cbf7-fc07-7d60-b5b7-0b899591a564/outputs/lista_suscriptores/`: Excel limpio `suscriptores_unicos_corregido.xlsx`, carpeta `ciclos_mailrelay/` con cuatro CSV y `manifiesto_ciclos.json`. No los añadas a Git. El borrador puede revisarse en `https://webdelmaestro1.ipzmarketing.com/admin/campaigns/1` y su diseño en `https://webdelmaestro1.ipzmarketing.com/admin/campaigns/1/preview`. No lo envíes ni lo dupliques para probar.

## Arquitectura y permisos

Trabaja principalmente en `C:/dev/adminpanel`, que tiene App Router, TypeScript, PostgreSQL, Prisma e integraciones cifradas por sitio. Reutiliza autenticación, permisos, UI, tokens de diseño, notificaciones y patrones de worker persistente/lease. Respeta las versiones instaladas sin actualizar dependencias por conveniencia.

Los datos locales de consentimiento e inventario pertenecen a Administración; Mailrelay determina cuota y resultados de transporte. La web cliente está en `C:/dev/webdelmaestro.com`, usa Pages Router y consume las APIs del panel. Revisa `lib/adminpanel.js` y `pages/api/forms.js` para seguir el patrón existente de integración. No dupliques el almacén de suscriptores en ambas webs.

Una cuenta Mailrelay por sitio en la primera versión; no compartir una cuenta entre negocios independientes suponiendo que los grupos ofrecen aislamiento. Clave única local por `(siteId, emailNormalizado)`. No unir listas ni exponer datos entre tenants.

ADMIN configura conexión, permisos, importación/exportación de datos y aprobación de lotes. EDITOR puede trabajar en borradores según las reglas existentes. VIEWER no modifica ni exporta datos personales. La aplicación desactivada no aparece ni es accesible por URL.

La clave API debe carecer de permisos de envío. Si no puede separarse una escritura de sus efectos de correo, deja esa operación manual. Incluye una lista positiva de rutas y métodos: nada de proxy genérico a Mailrelay.

Prohíbe expresamente `/send_emails`, `/campaigns/{id}/send_all`, `/campaigns/{id}/send_test`, reenvío de confirmaciones por API, confirmación de remitentes por API y cualquier operación que programe o active mensajes. La automatización de gestión 1 existente se conserva sin añadir bloques de envío. Revisa flags y grupos al crear contactos/importar: también pueden desencadenar emails aunque no se invoque una ruta llamada «send».

No cambies los correos transaccionales existentes del panel, que usan Resend. No actives el complemento SMTP + API para esta aplicación.

## Datos y procesos

Diseña primero la migración aditiva y relaciones. Usa la propuesta del documento para integrar conexión, suscriptores, evidencia de consentimiento, exclusiones, importaciones, ciclos, miembros de lote, borradores, trabajos de sincronización y eventos. No dupliques entidades si existe un equivalente adecuado. No ejecutes una migración de producción como parte de una prueba.

Separa consentimiento desconocido/concedido/revocado del estado operativo y del estado en Mailrelay. Una reimportación no reactiva una baja. Mantén una exclusión incluso si una sincronización falla. Una dirección sin respuesta no es una baja explícita, pero no recibe nuevos correos de esta reactivación.

Procesa importaciones por bloques con progreso, errores de fila y reanudación; no hagas una petición por email desde el navegador. Respeta paginación, límites por cuenta, 429/Retry-After y timeouts. Para una escritura con resultado incierto, consulta y reconcilia antes de repetir. No afirmes idempotencia remota si el proveedor no la garantiza.

La cuota se calcula con destinatarios distintos por ciclo, no solo el número de filas del lote. No reinicies cupos al borrar contactos ni asumas renovación el día 1. Si una campaña queda pausada por límite en el proveedor, no dupliques su envío: puede reanudarse en la renovación.

Lee bajas por API y, si se configura, recibe los eventos de suscripción/baja documentados. Autentica webhooks con un mecanismo realmente soportado, como cabecera secreta, y rechaza falsificaciones, repeticiones y cruces de cuenta. No inventes una firma HMAC del proveedor ni webhooks de clic/entrega por analogía con SMS. Usa reportes para lo que no esté cubierto por eventos.

## Confirmación y baja en la web

Preserva el mecanismo vigente: CTA personalizado y rastreado por Mailrelay → automatización 1 sin email → grupo 3; la web solo muestra agradecimiento en `/?wdm_newsletter=continuar_v1`. Su GET no modifica datos ni identifica al visitante. No añadas un POST obligatorio, formulario o segundo correo en esta reactivación. Las altas nuevas voluntarias pueden tener un flujo separado de doble opt-in nativo, después de configurarlo y autorizarlo.

Registra método `MAILRELAY_CTA_CLICK`, origen, campaña, URL exacta, versión del texto y fecha de evento cuando el proveedor la exponga. Distingue fecha de observación de fecha de clic; no las inventes. Verifica procedencia antes de interpretar una pertenencia al grupo como confirmación. Otros clics, aperturas o mera actividad remota no dan permiso. Conserva explícitamente la limitación frente a escáneres de enlaces.

Si en el futuro se añaden acciones públicas propias, utiliza tokens opacos limitados a sitio/contacto/finalidad, sin emails en URL y con caducidad. Eso no autoriza a sustituir la modalidad actual elegida por el propietario.

Conserva el enlace de baja nativo de Mailrelay y su funcionamiento automático. Una baja global no se sustituye por salir solo de un grupo. No se requiere login ni aceptar cookies de analítica para confirmar o darse de baja. No expongas otros contactos ni cargues terceros que reciban tokens.

El plazo propuesto de 14 días sin respuesta empieza desde el envío observado en Mailrelay. Al vencer, excluir/archivar sin enviar recordatorios o despedidas. Resuelve la retención del archivo bruto, datos personales, evidencia y exclusiones con una política explícita.

## Interfaz

Implementa Resumen, Suscriptores, Importaciones, Grupos/ciclos, Borradores y Resultados/bajas, ajustando la navegación al panel existente. Tablas paginadas, búsqueda y filtros, previsualización, progreso, estados vacíos, errores útiles y accesibilidad. Tema claro y oscuro y pantallas pequeñas.

El único acceso al envío es un enlace «Abrir en Mailrelay». No marcar enviado por abrirlo ni mostrar un botón de enviar deshabilitado como si la función se fuese a activar después. La prohibición de envío por API es parte del producto, no solo un interruptor temporal de pruebas.

Muestra desconocido/no disponible cuando no hay datos. No inventes salud, estadísticas ni permisos comprobados. Oculta secretos guardados; permite sustituirlos/rotarlos por el flujo seguro existente.

## Validación y entrega

Antes de programar, comunica qué existe y qué cambios concretos harás. Implementa la funcionalidad autorizada sin enviar correos reales ni importar datos personales a producción durante pruebas. Usa fixtures sintéticos y mocks del proveedor.

Prueba al menos aislamiento entre tenants, roles, deduplicación, exclusión de `.invalid`, bajas previas, reimportación, duplicados/eventos fuera de orden, 429/timeouts, reanudación de trabajos, contador de destinatarios, GET directo sin efectos y reconciliación idempotente del CTA específico, archivado sin emails y protección de secretos.

Añade pruebas que fallen si el cliente intenta llamar a cualquier operación de envío/prueba/confirmación por API o activar una automatización de correo. Preserva la automatización 1 de gestión sin envíos. Comprueba que ninguna escritura de contactos se ejecuta con opciones que envíen correos. Usa el contrato real de Mailrelay para validar el adaptador.

Actualiza los contratos públicos en `src/lib/client-api-spec.ts`, `docs/DOCUMENTACION.md` y `docs/ROADMAP.md` cuando haya cambios reales. Sigue los checks de AGENTS, incluidos build y verificación de Swagger, respetando la orden de no enviar correos ni desplegar sin autorización.

Entrega cambios revisables, verificación realizada y pendientes externos: clave restringida, dominio, requisitos de la importación histórica y cualquier acción manual en Mailrelay. Distingue implementado de configurado y comprobado. No publiques credenciales ni datos de suscriptores en el informe final.

---
