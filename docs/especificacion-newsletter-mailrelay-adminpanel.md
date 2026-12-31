# Newsletter de Web del Maestro con Mailrelay

Especificación funcional y técnica. Fecha de revisión: 31 de diciembre de 2026.

## 1. Decisiones y alcance

- Usar el plan gratuito de Mailrelay y repartir el primer contacto entre varios ciclos.
- Crear en el futuro una aplicación «Newsletter» dentro de Administración. Su implementación corresponde a otro chat.
- **No enviar emails mediante la API.** Los envíos, incluidos los de prueba, se realizan manualmente desde la interfaz de Mailrelay.
- Usar la API exclusivamente para gestión y lectura: suscriptores, grupos, etiquetas, borradores y resultados. Crear o actualizar un contacto nunca debe disparar un email.
- No desarrollar aquí la aplicación de adminpanel ni sus migraciones. La pantalla de agradecimiento sí se implementa en la web cliente. Los modelos y contratos del panel siguen siendo propuestas.
- La preparación operativa posterior de la cuenta puede incluir grupos y lotes de contactos si los límites y las declaraciones del importador permiten hacerlo con información veraz. El propietario autorizó después dos pruebas, una automatización de gestión sin emails y finalmente enviar C01 al terminar la pantalla y documentación. Esa autorización no se extiende a futuros ciclos.

## 2. Datos de partida

El análisis del archivo `registros_faltan_MAILRELAY.xlsx` encontró 172.620 apariciones en tres hojas y 67.316 direcciones distintas después de eliminar espacios exteriores y comparar sin distinguir mayúsculas. Se separaron 23 direcciones de sustitución en `wordpress.invalid`. Quedan **67.293 direcciones en la lista principal**, sin prueba de existencia de los buzones.

La hoja que indicaba registros ausentes contenía un BUSCARV con un rango desplazado. De sus direcciones distintas, 38.189 ya estaban en la exportación y solo 8.301 estaban ausentes de ella. Esa comparación histórica no determina el estado actual en Mailrelay.

El propietario indica que se suscribieron mediante The Newsletter Plugin, pero ha perdido la prueba y no tiene copias antiguas de WordPress ni de su base de datos. Posteriormente confirmó expresamente el 31/12/2026 que fueron verificados con doble opt-in y autorizó aceptar la declaración y exención de responsabilidad del importador. Esa declaración del propietario queda registrada como tal: no equivale a recuperar las pruebas individuales originales. No inventar fechas, textos aceptados o IP históricas. Newsletter guarda sus datos en WordPress, no una copia recuperable en sus servidores. [Fuente](https://www.thenewsletterplugin.com/documentation/developers/backup-recovery/).

## 3. Cuenta comprobada en el navegador

Estado observado el 31/12/2026, sujeto a cambios posteriores:

| Elemento | Resultado observado |
|---|---|
| Cuenta | `https://webdelmaestro1.ipzmarketing.com` |
| Usuario de acceso | `webdelmaestro@webdelmaestro.com`, confirmado también por la captura del correo de bienvenida aportada por el propietario |
| Plan | Gratuito |
| Consumo antes del envío masivo | 2 pruebas a un buzón propio; releer el consumo actual en el proveedor |
| Destinatarios antes del envío masivo | 1 buzón propio, fuera de C01 |
| Próxima renovación | 31/01/2027 a las 13:23, según la hora mostrada por la cuenta |
| Grupos existentes al cierre | `Default`, ID 1; `WDM - Reactivacion - C01`, ID 2, con 19.000 contactos; `WDM - Newsletter - Confirmados`, ID 3, con el contacto propio confirmado en la prueba |
| Remitente | ID 1, `webdelmaestro@webdelmaestro.com`, confirmado y por defecto |
| Nombre empresarial del remitente | Antonio Ruiz; revisar si se prefiere mostrar Web del Maestro |
| SPF | Configurado, según la comprobación de Mailrelay |
| DKIM | Configurado, después de añadir los dos CNAME y comprobar en Mailrelay |
| DMARC | Configurado, según la comprobación de Mailrelay |
| Dominio personalizado | `emails.webdelmaestro.com`, configurado, por defecto y con rebotes asíncronos habilitados según el listado de Mailrelay |
| Claves API | Ninguna en el listado revisado |
| SMTP + API transaccional | No contratado; no necesario para el diseño solicitado |

No interpretar «SPF configurado» como una auditoría independiente completa de alineación o entregabilidad. Verificar de nuevo antes del envío manual.

### DNS añadidos en Cloudflare y comprobados en Mailrelay

| Nombre | Tipo | Destino mostrado |
|---|---|---|
| `ipz1._domainkey.webdelmaestro.com` | CNAME | `bylnly.dkim.ipzsv.com` |
| `ipz2._domainkey.webdelmaestro.com` | CNAME | `vdepeb.dkim.ipzsv.com` |
| `emails.webdelmaestro.com` | CNAME | `webdelmaestro1.ipzmarketing.com` |

Los tres CNAME se añadieron con TTL automático y estado «Solo DNS». Mailrelay comprobó SPF, DKIM, DMARC y dominio personalizado como «Configurado». El listado de dominios mostró `emails.webdelmaestro.com` como DNS configurado y por defecto, ID 241518. No se modificaron los MX ni el selector DKIM de Zoho. La recepción real en clientes de correo y el comportamiento de enlaces personalizados deberán probarse antes del envío autorizado.

El SPF existente observado es `v=spf1 include:zohomail.eu include:spf.ipzmarketing.com a mx ?all`; ya incluye Mailrelay. Se conservó su política neutral para no alterar otros emisores sin inventariarlos. DMARC permaneció `v=DMARC1; p=none;`. «Configurado» no significa que se haya endurecido la política de autenticación del dominio.

La autorización para preparar Mailrelay no aporta por sí sola acceso al DNS. No incluir enlaces temporales de Domain Connect, cookies, tokens ni credenciales en este documento.

## 4. Coste y estrategia elegida

### Referencia de pago, descartada por el propietario

El configurador público, en Prepago y con 100.000 créditos seleccionados, mostró Standard por **120 € + IVA** y Enterprise por **168 € + IVA**, pago único. Con IVA del 21 %, si corresponde, serían 145,20 € y 203,28 €. Standard no incluye seguimiento de aperturas y clics; Enterprise sí. [Tarifas](https://mailrelay.com/es/precios/).

Para un mensaje de hasta 100 kB completos, un primer contacto a 67.293 destinatarios consumiría 67.293 créditos y dejaría 32.707 de un paquete de 100.000, antes de pruebas u otros mensajes. El cálculo no incluye validación de buzones ni desarrollo. Un cuerpo más grande incrementa el consumo por bloques. Se conserva esta referencia para comparar; **no contratar un plan de pago**.

### Plan gratuito

La documentación indica 80.000 envíos y 20.000 destinatarios distintos por ciclo, con almacenamiento de hasta 40.000 contactos. La renovación corresponde al ciclo de la cuenta, no necesariamente al primer día del mes. Borrar contactos no reinicia el consumo. Las cuentas nuevas pueden tener temporalmente un límite de 500 envíos diarios. [Límites gratuitos](https://help.mailrelay.com/es/support/solutions/articles/103000411480), [consumo y renovación](https://help.mailrelay.com/es/support/solutions/articles/103000157600).

La aplicación no debe sumar como disponibles a la vez cuotas de dos planes ni dar por garantizado un cambio de modalidad. Los límites reales de la cuenta prevalecen sobre estas referencias.

El correo de bienvenida aportado por el propietario indica una sola cuenta gratuita por proyecto/usuario. Esta propuesta utiliza una única cuenta y nunca propone altas adicionales para ampliar cupos.

### Distribución inicial propuesta

| Ciclo | Nuevos destinatarios del primer contacto | Pendientes después |
|---|---:|---:|
| 1 | 19.000 | 48.293 |
| 2 | 19.000 | 29.293 |
| 3 | 19.000 | 10.293 |
| 4 | 10.293 | 0 |

Es una distribución matemática, no una orden de envío ni una garantía de terminar en cuatro ciclos. Deja 1.000 destinatarios de margen en los tres primeros. Si en un ciclo también se escribe a confirmados anteriores, hay otras campañas, nuevos suscriptores o pruebas, el siguiente lote debe reducirse. Se puede posponer la newsletter recurrente hasta completar la reactivación para reservar capacidad.

El planificador debe calcular por cuenta:

- `U`: destinatarios distintos ya utilizados en el ciclo, obtenidos del proveedor y del registro operativo.
- `D`: destinatarios de todas las campañas previstas en ese ciclo, incluidos los anteriores confirmados que recibirán nuevos correos.
- Nuevos destinatarios que consumiría la selección: `D menos U`.
- Envíos previstos: cantidad de mensajes multiplicada por los bloques de tamaño facturables, más otros consumos.

Si no se conoce el uso real, mostrar «Cuota pendiente de comprobar» y no declarar el lote listo. No intentar liberar cuota eliminando contactos ni repartir una misma campaña por múltiples cuentas.

### Almacenamiento y lista completa

Las 67.293 direcciones no caben simultáneamente en una cuenta gratuita con capacidad de 40.000. La petición de importar la lista completa al proveedor solo puede completarse de forma escalonada mientras se mantenga este plan. Se han conservado los cuatro lotes localmente y se ha importado el primero, de 19.000. Cuando exista la aplicación, conservará el inventario completo y sincronizará solo los lotes necesarios.

Antes de cargar otro lote, comprobar ocupación real. Archivar no confirmados en el sistema propio y estudiar la retirada operativa de Mailrelay solo con una política aprobada que conserve las exclusiones y la trazabilidad. No borrar bajas ni registros ajenos para hacer sitio. Verificar con soporte qué estados ocupan almacenamiento.

La supervivencia de la lista no se puede predecir. Como escenarios, un 5 %, 10 % o 20 % de confirmaciones produciría aproximadamente 3.365, 6.729 o 13.459 personas. Con un 30 % serían 20.188, por encima del cupo gratuito de destinatarios de un ciclo si se escribe a todas. El plan gratuito será suficiente únicamente si el uso futuro cumple sus límites, no por una expectativa de reducción.

## 5. Encaje en los proyectos existentes

Revisión de solo lectura:

- `webdelmaestro.com`: Next.js 15, Pages Router. `lib/adminpanel.js` consume la API del panel y `pages/api/forms.js` muestra el patrón de intermediación desde servidor con `SITE_KEY` y `SITE_SECRET`.
- `adminpanel`: Next.js 16, App Router, TypeScript, PostgreSQL y Prisma 6. Tiene `Tenant`, `Site`, roles ADMIN/EDITOR/VIEWER e integraciones por sitio con secretos cifrados. No se encontró una integración Newsletter/Mailrelay en las áreas revisadas.
- `src/lib/mail.ts` de Administración usa Resend para correos transaccionales existentes. No sustituirlo ni utilizarlo para la lista histórica.
- Las reglas de `C:/dev/adminpanel/AGENTS.md` y los contratos de `docs/DOCUMENTACION.md` deben regir la implementación futura. Existe una restricción histórica para Web del Maestro sobre cambios de esquema: la migración aditiva necesaria para Newsletter debe quedar expresamente autorizada antes de ejecutarla.

Administración será la fuente de verdad del consentimiento, inventario, exclusiones y preparación de lotes. Mailrelay será la fuente de verdad de la cuota, del envío ejecutado y de los resultados del transporte. La web cliente mostrará formularios y páginas públicas mediante contratos documentados del panel. No convertir la lista histórica en usuarios de acceso a la plataforma ni tratar el consentimiento de cookies como permiso de marketing.

## 6. Información y acceso necesarios de Mailrelay

| Necesidad | Situación y forma de aportarla |
|---|---|
| Dominio de cuenta | Ya identificado: `webdelmaestro1.ipzmarketing.com` |
| Clave API | Crear más adelante una clave restringida para la integración; nunca pegarla en Git, documentación o chat |
| Usuario de integración | Preferible uno dedicado con el mínimo rol necesario; comprobar los permisos que permite la cuenta |
| Permisos iniciales | Lectura de contactos/campañas y datos de cuenta; verificar el mapeo exacto en Mailrelay |
| Permisos de gestión posteriores | Escritura de contactos, grupos y borradores. Sin permisos de envío, email transaccional, SMS, WhatsApp ni eliminación permanente |
| Remitente y Reply-To | Remitente confirmado ya visto; acordar nombre público y buzón que atenderá las respuestas |
| Destinatarios de prueba | Facilitar uno o varios buzones propios; las pruebas se lanzarán manualmente desde Mailrelay |
| Historial de bajas y rebotes | Revisar el estado actual, incluso si la cuenta parece nueva; incorporar cualquier lista previa de exclusiones disponible |
| Automatizaciones | ID 1 activa: clic en el CTA exacto → añadir al grupo 3. No contiene envíos. Preservarla y comprobar que las demás reglas no disparen emails |
| DNS | Preparado y comprobado en Mailrelay; conservar acceso administrativo para cambios o incidencias posteriores |
| Textos públicos | Identidad del responsable, política de privacidad, contenido de la newsletter y frecuencia esperada |
| Declaración histórica | El propietario confirmó doble opt-in y aceptó la exención. Conservar esa procedencia y distinguirla de pruebas individuales originales, que no se han recuperado |

La clave se introducirá mediante la pantalla segura del panel o el gestor de secretos del despliegue. Antes de crearla, acordar si será temporal y restringida por IP del servidor. No es necesaria ninguna contraseña de Mailrelay para la integración.

La API usa la base `https://<cuenta>/api/v1` y `X-AUTH-TOKEN`; `GET /ping` permite comprobar acceso. Separar conectividad, permisos y autenticación de dominio en la interfaz. [Claves y permisos](https://help.mailrelay.com/es/support/solutions/articles/103000160465).

## 7. Pantallas y funcionalidades

### 7.1 Configuración de la integración

Tarjeta en Integraciones solo para ADMIN: conectar, comprobar lectura, rotar clave, sincronizar y desconectar. Mostrar cuenta, remitente, última sincronización, cuota, renovación, problemas y permisos comprobados. No mostrar el secreto guardado ni una falsa indicación de «listo».

Desconectar detiene trabajos de sincronización propios y elimina la credencial local según la política del panel. No borra contactos en Mailrelay ni cancela campañas remotas sin una acción independiente. Avisar de que lo ya preparado o en ejecución en el proveedor puede continuar.

### 7.2 Resumen de Newsletter

Totales separados: inventario local, excluidos, pendientes de primera interacción, preparados, enviados según proveedor, confirmados, bajas, sin respuesta y errores. Cuota con fecha de lectura. Estado del ciclo y próximo lote. No presentar cero cuando el dato sea desconocido.

### 7.3 Suscriptores

Tabla paginada y buscable por email, con filtros por origen, estado, grupo, ciclo y sincronización. Ficha con historial, consentimiento y exclusiones. Operaciones de actualización, asignación de grupos, baja y exportación autorizada. Crear contactos nuevos no prueba consentimiento. No reactivar bajas por una edición o una nueva importación.

### 7.4 Importaciones

Carga del Excel limpio o CSV, vista previa, elección explícita de hoja/columna, normalización, deduplicación, exclusiones y resumen antes de guardar. La hoja `Emails` es la lista principal; no importar `Resumen` ni activar `Excluidos`. Mostrar progreso, filas fallidas y posibilidad de reanudar sin duplicar.

Separar «Guardar inventario en Administración» de «Sincronizar lote con Mailrelay». Mostrar en la segunda acción el número exacto, grupo de destino, ocupación prevista y posibles efectos de automatizaciones. Ninguna importación debe enviar correos ni modificar el consentimiento histórico.

### 7.5 Grupos, segmentos y ciclos

Grupos propios con prefijo `WDM`, sin reutilizar `Default` como destino de la lista histórica. Propuesta: `WDM - Reactivacion - C01`, C02, C03, C04 y `WDM - Newsletter - Confirmados`. No crear todos los contactos en todos los grupos. Guardar los IDs remotos reales en la conexión.

Un lote define selección reproducible, tamaño, excluidos, ciclo, estado y relación con un borrador remoto. Distribuir de forma determinista; no asumir más interés por usar un proveedor de correo concreto. No utilizar un orden alfabético como una puntuación de calidad.

### 7.6 Campañas y borradores

Editar asunto, preencabezado, remitente, Reply-To, HTML saneado y alternativa de texto. Plantillas responsive con identidad, enlace de continuación, baja nativa y privacidad. Previsualización local sin correos y vista de destinatarios elegibles.

Crear o actualizar un borrador remoto por API puede estar permitido solo si se verifica que no se envía, programa ni activa ninguna automatización. Evitar inicialmente reconstruir el editor visual completo de Mailrelay: usar una plantilla HTML editable y un enlace al borrador remoto.

**No habrá botones «Enviar», «Enviar prueba», programación de envíos ni activación de automatizaciones en Administración.** La acción será «Abrir en Mailrelay», donde el propietario revisará y enviará manualmente. El panel registra lo observado en el proveedor, nunca marca enviado por abrir ese enlace.

### 7.7 Resultados y bajas

Leer campañas enviadas y resultados con fecha de actualización. Mostrar aceptado/entregado, rebotes, quejas y bajas cuando el proveedor los exponga; «entregado» no prueba lectura ni llegada a bandeja principal. Distinguir clics técnicos en otros enlaces del CTA exacto de continuidad elegido por el propietario; conservar la limitación de escáneres automáticos. Respetar capacidades del plan para aperturas/clics.

Registrar bajas desde el enlace nativo de Mailrelay y desde acciones administrativas autorizadas. Aplicarlas a futuras selecciones aunque una sincronización falle. Suprimir envíos primero y reconciliar después. Exportar resultados sin exponer claves ni tokens públicos.

## 8. Roles y aislamiento

| Acción | ADMIN | EDITOR | VIEWER |
|---|---|---|---|
| Conexión, claves, permisos y límites | Sí | No | No |
| Consultar listas y resultados del sitio | Sí | Sí | Según permisos existentes, con datos personales mínimos |
| Importar o exportar datos personales | Sí | Solo con permiso expreso futuro | No |
| Editar contenido de borradores | Sí | Sí | No |
| Aprobar sincronización de un lote | Sí | No por defecto | No |
| Aplicar baja | Sí | Según política del panel | No |
| Enviar por API | No | No | No |

Todas las tablas, rutas, trabajos y eventos pertenecen a un `Site` y a su conexión. La unicidad local es `(siteId, emailNormalizado)`, no un email global entre clientes. Una cuenta Mailrelay no se compartirá entre sitios independientes en la primera versión: sus contactos, bajas y cuota tienen alcance de cuenta y los grupos no sustituyen al aislamiento.

## 9. Modelo de datos propuesto

Nombres orientativos, pendientes de diseño Prisma y autorización de la migración:

| Entidad | Campos y restricciones principales |
|---|---|
| NewsletterIntegration | siteId único, dominio permitido, credencial cifrada/referencia segura, senderId, modo gestión sin envío, estado y última comprobación |
| NewsletterSubscriber | siteId, email original/normalizado, origen, importId, consentimiento, estado operativo, remoteId, último envío observado y sincronización; índice único por sitio/email |
| NewsletterConsentEvent | contacto, finalidad, versión de texto, acción, origen, fecha, evidencia y revocación; histórico, sin inventar prueba de altas antiguas |
| NewsletterSuppression | contacto o referencia mínima, motivo, origen, alcance y fecha; separada de pertenencia a grupos |
| NewsletterImport | huella del archivo, hoja, columnas, contadores, estado, errores y retención del archivo |
| NewsletterCycle | periodo real de cuenta, cupos, consumo observado, reserva y estado de preparación |
| NewsletterCohortMember | ciclo/contacto único, selección estable, preparado, sincronizado, campaña remota y resultado observado |
| NewsletterCampaign | sitio, versión del contenido, grupo/lote, remoteDraftId, sentCampaignId observado y estado |
| NewsletterSyncJob | tipo, cursor, lote, intentos, lease, próxima ejecución y error saneado |
| NewsletterProviderEvent | conexión, identificador/huella, tipo, fecha de recepción, procesamiento y payload mínimo necesario |

Separar tres dimensiones: consentimiento (`UNKNOWN`, `GRANTED`, `REVOKED`), estado del proveedor y estado del ciclo. Un contacto remoto «activo» no convierte automáticamente `UNKNOWN` en `GRANTED`.

Los históricos empiezan con consentimiento desconocido, no con permiso nuevo. Baja, queja, rebote permanente, exclusión técnica y falta de respuesta son motivos diferentes. La falta de respuesta excluye futuras campañas de esta reactivación; no significa que la persona haya ejercido una baja explícita.

## 10. Flujo del primer contacto y continuación

1. Conservar la declaración del propietario sobre doble opt-in y su autorización de la exención del importador, sin presentarla como recuperación de evidencia individual. El consentimiento futuro no legitima retroactivamente el primer correo. Ver [artículo 21 LSSI](https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758#a21) y [declaraciones de importación de Mailrelay](https://help.mailrelay.com/es/support/solutions/articles/103000156748).
2. Guardar el inventario y confrontar bajas actuales. Excluir las 23 direcciones reservadas.
3. Seleccionar el lote del ciclo según capacidad real y conservar un manifiesto de selección.
4. Verificar que sus grupos no disparan correos automáticos; sincronizar sin notificaciones ni estado de consentimiento inventado.
5. Preparar el borrador, revisar enlaces y realizar pruebas/envío solo desde Mailrelay con autorización. Dos pruebas propias ya realizadas. C01 autorizado después de publicar la pantalla.
6. Importar resultados y empezar el plazo de respuesta de cada contacto desde el envío observado, no desde la carga del archivo.
7. Por decisión expresa del propietario, pulsar «Sí, quiero seguir en contacto» es suficiente: el enlace personalizado de Mailrelay registra el clic y la automatización 1 añade al grupo 3. Sin formulario ni segundo correo.
8. Reconciliar evidencia remota y guardar método `MAILRELAY_CTA_CLICK`, URL exacta, campaña, versión del texto, fecha del evento si existe y fecha de observación. No inventar IP, fecha exacta de clic ni doble opt-in nuevo. La pertenencia aislada a un grupo, sin procedencia verificada, no basta.
9. Tras 14 días propuestos sin confirmación, excluir de nuevas campañas de reactivación y archivar operativamente. No enviar un segundo recordatorio ni una despedida automática.
10. Una baja o queja prevalece sobre eventos retrasados y evita cualquier reactivación por reimportación.

### Páginas públicas

- Continuación vigente: `https://webdelmaestro.com/?wdm_newsletter=continuar_v1`. La URL genérica no contiene email ni identifica al visitante. Mailrelay identifica al contacto mediante su enlace rastreado en el mensaje.
- El GET de la web solo muestra el agradecimiento y no modifica suscriptores. Abrir o copiar directamente esa URL no añade a nadie. El registro depende del clic rastreado por Mailrelay, no de un POST propio. No introducir un formulario o una segunda confirmación en este flujo. Los escáneres pueden producir falsos clics: esta modalidad no permite garantizar acción humana.
- Baja: conservar el mecanismo nativo de Mailrelay, incluido su soporte de baja automática cuando corresponda. Si se añade una baja propia, debe ser sencilla y sincronizarse; no sustituir una baja global por salir solo de un grupo.
- No exigir cuenta de cursos, login ni consentimiento de cookies analíticas para continuar o darse de baja. No incluir analítica de terceros ni recursos que filtren el token en estas páginas; `no-store`, `noindex` y política de referente apropiada.
- Las nuevas altas voluntarias pueden usar formularios nativos con doble opt-in de Mailrelay, después de configurarlos y autorizarlos. No usar la API para enviar su confirmación. Verificar qué mensajes nativos se generan y cómo consumen cuota.

Dar de baja es distinto de eliminar definitivamente. Diseñar la supresión/anonimización y la conservación mínima de exclusiones conforme a una política documentada y a las solicitudes de derechos. No conservar indefinidamente el archivo bruto ni borrar pruebas o exclusiones sin criterio.

## 11. Superficie de API permitida y prohibida

Rutas documentadas del proveedor, no un contrato de parámetros ya probado con la cuenta:

| Área | Uso previsto |
|---|---|
| `GET /ping`, `/stats`, `/package` | Conectividad, consumo y paquete |
| `/subscribers`, `/subscribers/sync`, `/subscribers/bulk_update` | Lectura y gestión controlada sin envíos ni reactivación de bajas |
| `/groups`, `/tags`, `/segments`, `/custom_fields` | Organización y lectura/edición autorizada |
| `/imports` | Importación escalonada si el contrato permite ausencia de efectos de correo y declaraciones veraces |
| `/campaigns` | Lectura y borradores sin programación ni envío |
| `/sent_campaigns` y reportes | Resultados de envíos ejecutados manualmente |
| `/unsubscribe_events` | Lectura y aplicación de bajas según contrato comprobado |
| `/event_subscriptions` | Recepción de eventos de suscripción/baja, cuando se configure |

**Prohibidos en el cliente de esta integración:** `/send_emails`, `/campaigns/{id}/send_all`, `/campaigns/{id}/send_test`, reenvío de confirmaciones de suscriptores, confirmación de remitentes por API y cualquier operación que envíe, programe o reactive mensajes o automatizaciones de envío. La lista positiva debe limitar métodos además de rutas. No introducir un proxy genérico de Mailrelay.

La selección exacta de permisos y los flags de creación/importación se verificarán contra el contrato vigente antes de programar. Si no puede garantizarse que una escritura no envía, esa operación queda fuera y se hace manualmente en Mailrelay.

La API publica límites diferenciados; implementar control por conexión, paginación, cabeceras de cuota y `Retry-After` ante 429. No hacer decenas de miles de peticiones desde una solicitud HTTP de la interfaz. [Referencia de API](https://apidocs.mailrelay.com/).

## 12. Contratos propios a definir en la implementación

Estas rutas son propuestas y no existen por este documento:

- Privadas bajo `/api/admin/newsletter`: conexión, resumen, contactos, importaciones, grupos, ciclos, lotes, borradores y resultados. Verificar usuario, rol y sitio en cada operación.
- Ruta de sincronización de lote: operación explícita, con vista previa y comprobación de cupo. No programar envío remoto.
- Webhook por conexión bajo `/api/integrations/mailrelay/...`: validar autenticidad y resolver el sitio desde la conexión, no desde un `siteId` confiado del cuerpo.
- Contratos públicos para la web bajo `/api/v1/public/{siteKey}/newsletter/...`: configuración pública mínima, continuación y baja si se implementan. Los contratos definitivos deben figurar en `src/lib/client-api-spec.ts`.
- El cliente web usará su patrón de servidor con `SITE_KEY`/`SITE_SECRET` cuando corresponda; nunca recibirá la clave Mailrelay. Un token de acción pública tiene alcance limitado y no sustituye al secreto de sitio.

Respuestas estables: validación, autenticación, permisos, recurso inexistente, conflictos de estado, cuota, indisponibilidad y caducidad. Listados paginados. Acciones reintentadas sin duplicados. Mensajes que no permitan enumerar emails de la lista.

## 13. Sincronización, eventos y fallos

- Reutilizar patrones de trabajos persistentes y lease del panel, sin asumir que una tarea en memoria sobrevivirá a reinicios o a varias réplicas.
- Outbox y cursor por conexión; reanudar importaciones por bloque. Unicidad por contacto/lote y registro del remoteId antes de repetir escrituras cuando sea posible.
- Si una escritura remota termina con timeout, reconciliar antes de repetir; no sobrescribir bajas ni campos ajenos para alcanzar una supuesta consistencia.
- Sincronizar en segundo plano y permitir «Actualizar resultados». Las lecturas no envían ni exportan correos de notificación del proveedor inadvertidamente.
- Mailrelay documenta eventos de suscripción y baja y permite cabeceras personalizadas para webhooks. Usar un secreto exclusivo en cabecera, HTTPS y comparación segura; no inventar una firma HMAC del proveedor que no esté documentada. Validar esquema, tamaño, origen lógico y repetición. [Eventos](https://help.mailrelay.com/es/support/solutions/articles/103000417597-configurar-la-suscripci%C3%B3n-a-eventos).
- No dar por disponibles webhooks de entrega, clics o rebotes de email por analogía con SMS. Consultar reportes y reconciliar lo que no llegue por eventos.
- Procesar eventos repetidos o fuera de orden. Una suscripción antigua no revoca una baja reciente; una restauración requiere una nueva evidencia explícita y una acción separada.
- Guardar «dato no disponible» si falta cuota, permisos o reporte. Una caída de Mailrelay no debe borrar el inventario ni frenar las bajas locales.
- Si una campaña queda pausada por cuota en Mailrelay, no duplicarla para reenviarla: puede continuar en la renovación. Observar su estado y evitar mensajes duplicados.

## 14. Seguridad y requisitos de producto

- Reutilizar cifrado, sesiones, auditoría y UI existentes. No leer ni copiar secretos de producción para redactar o probar esta propuesta.
- Validar el dominio de cuenta y los destinos remotos para prevenir SSRF; HTTPS y sin destinos arbitrarios ni credenciales incrustadas.
- Claves restringidas sin envío y separación entre cuenta de producción y pruebas. Las pruebas automáticas usarán mocks y nunca credenciales reales.
- Ningún proceso de sincronización podrá activar envíos por una opción implícita, un grupo, un estado «activo» o un formulario importado.
- Auditar actor, sitio, acción, lote, antes/después relevante y resultado saneado. No registrar emails completos masivamente, claves, tokens de confirmación ni archivos privados en logs.
- Archivos de importación privados, con límite configurable, retención y eliminación. Lectura por bloques para no cargar el Excel completo repetidamente en memoria del panel.
- Exportaciones y baja/eliminación con permisos, trazabilidad y protección contra fórmulas maliciosas en CSV.
- Interfaz en español, responsive, accesible con teclado, estados de carga/vacío/error, progreso e integración con notificaciones y temas claro/oscuro.
- Activación por sitio según el catálogo de herramientas del panel. Una aplicación inactiva no aparece ni responde por URL directa. Añadir la nueva capacidad a los contratos del ecosistema solo cuando se implemente y publique realmente.

## 15. Criterios de aceptación para el otro chat

1. El módulo está aislado por sitio y los roles se prueban entre dos tenants.
2. El importador reconcilia el total local con el manifiesto sin activar las 23 direcciones excluidas.
3. Reimportar no duplica contactos ni concede consentimiento.
4. Una baja previa no se pierde al actualizar, cambiar grupo, restaurar archivo o repetir un trabajo.
5. Solo se sincronizan los lotes autorizados y que caben en la cuota real; el resto permanece local.
6. La preparación de un ciclo no llama a rutas de envío ni activa automatizaciones de correo. Preserva la automatización 1 de gestión sin emails.
7. El cliente API tiene una lista positiva de operaciones y pruebas que rechazan envío, envío de pruebas y confirmaciones por API.
8. Las escrituras permitidas se prueban sin correos en un entorno controlado, comprobando flags y grupos remotos antes de producción.
9. No aparece «enviado» hasta observar el envío manual en Mailrelay.
10. El contador de destinatarios cuenta la unión de personas del ciclo y contempla campañas fuera de la aplicación.
11. El planificador no promete un reinicio el día 1 ni duplica campañas pausadas.
12. El GET directo no modifica datos; el CTA rastreado se reconcilia una sola vez con su procedencia y método, sin atribuir prueba de acción humana ni un nuevo doble opt-in.
13. El plazo de no respuesta se inicia desde el envío observado y archiva sin mandar despedidas.
14. Una baja puede aplicarse localmente con el proveedor caído y se sincroniza después.
15. Los eventos autenticados se procesan con idempotencia; los falsos o de otra cuenta no cambian permisos.
16. No se filtran claves, tokens ni datos de otros sitios en HTML, logs, errores o respuestas públicas.
17. La web pública tiene implementadas las páginas que enlazan los borradores; no basta con que existan rutas en el panel.
18. Se actualizan DOCUMENTACION, ROADMAP y Swagger en el proyecto correspondiente cuando exista implementación real.
19. Se ejecutan las verificaciones requeridas por AGENTS y las pruebas de comportamiento anteriores, sin envíos reales.
20. No se despliega, importa en producción ni ejecuta una migración por el mero hecho de recibir este documento.

## 16. Fases propuestas

| Fase | Entregable | Condición |
|---|---|---|
| 0 | Esta especificación y prompt | Sin implementación |
| 1 | Gestión local, conexión de lectura y diagnóstico | Autorización de desarrollo y modelo persistente acordado |
| 2 | Gestión de grupos, contactos y borradores sin correo | Permisos mínimos, efectos de escrituras verificados y revisión de importación |
| 3 | Lotes y resultados de campañas manuales | Cuota real, trazabilidad y exclusiones reconciliadas |
| 4 | Reconciliar continuidad por clic y archivo de no respuesta | Preservar el mecanismo existente y la baja nativa |
| Operación | Primer ciclo desde Mailrelay | Autorización expresa de C01 ya recibida; comprobar pantalla pública y resultado real |

## 17. Pendientes que deben quedar visibles

- Las pruebas individuales históricas no se han recuperado; existe la declaración expresa del propietario sobre doble opt-in. Mantener ambas circunstancias diferenciadas en el sistema.
- SPF, DKIM, DMARC y dominio personalizado están comprobados en Mailrelay. Antes de enviar, revisar el diseño y probar recepción y enlaces solo con autorización del propietario.
- Acordar remitente visible, Reply-To, frecuencia, textos y duración de conservación.
- La declaración del primer importador se aceptó tras la confirmación expresa del propietario. Consultar con soporte, si resulta necesario para siguientes lotes, qué estados ocupan almacenamiento.
- Crear después una clave API sin permisos de envío y almacenarla de forma segura; no hace falta para preparar manualmente un lote en Mailrelay.
- Comprobar automatizaciones, grupo de destino, controles de notificación y reglas de importación antes de cualquier carga.
- Calendario de preparación creado (§18); cada ejecución debe comprobar renovación real, almacenamiento y consumo. No autoriza envíos futuros.
- Revisar restricciones de migración del sitio en el proyecto adminpanel antes de modificar Prisma.

## 18. Preparación operativa y calendario

Estado operativo al 31/12/2026, antes del envío masivo. Consultar el resultado final del primer ciclo al pie de este documento y reconciliar siempre con Mailrelay.

| Recurso | Resultado verificado |
|---|---|
| Cuenta | `webdelmaestro1.ipzmarketing.com`; sin claves API creadas ni complementos de pago |
| Primer lote | CSV C01, 19.000 direcciones; importación ID 1 completada a las 13:50:48 |
| Grupo C01 | ID 2, `WDM - Reactivacion - C01`, 19.000 contactos |
| Confirmados | ID 3, `WDM - Newsletter - Confirmados`; contacto propio ID 1 añadido el 31/12/2026 a las 14:14:49 después de pulsar la segunda prueba |
| Automatización | ID 1 activa, `WDM - Continuidad por clic - Sin envios`: clic en URL exacta → añadir solo al grupo 3. Ningún bloque de email, SMS o webhook |
| Boletín | ID 1, asunto «Web del Maestro tiene nueva web. ¿Seguimos en contacto?» |
| CTA | «Sí, quiero seguir en contacto» → `https://webdelmaestro.com/?wdm_newsletter=continuar_v1` |
| Remitente y Reply-To | ID 1, Antonio Ruiz, `webdelmaestro@webdelmaestro.com` |
| Seguimiento | Clics activado, necesario para continuidad; aperturas desactivado |
| Baja | Variable nativa `{{ unsubscribe_url }}`; mantener baja global |
| Pruebas | Dos envíos por interfaz al buzón propio; el propietario recibió la prueba y se verificó la incorporación al grupo 3 |
| Formulario anterior | ID 1, `https://webdelmaestro1.ipzmarketing.com/f/jebuzqel2_4`, conservado pero fuera del CTA actual. No recrearlo ni restaurarlo como paso obligatorio |
| Otros lotes | C02: 19.000; C03: 19.000; C04: 10.293. Las 48.293 direcciones siguen localmente |

### Pantalla pública

La web cliente incorpora un agradecimiento responsive al detectar exactamente `wdm_newsletter=continuar_v1` en la portada. Tiene enlaces a recursos, cursos, privacidad y contacto. No pide formulario, login ni otro correo; no expone email ni consulta pertenencia. Solo Mailrelay registra el clic. La respuesta lleva `private, no-store`, `noindex, nofollow` y meta de referente restrictiva. Esta pantalla omite los scripts de analítica y consentimiento publicitario de la web. La portada normal conserva su comportamiento.

Archivos: `components/NewsletterContinuation.jsx`, `styles/NewsletterContinuation.module.css`, `pages/index.js`, `pages/_app.js`. El otro chat no debe sustituir este flujo por un POST obligatorio ni duplicar el almacén de suscriptores en la web cliente.

### Preparación de siguientes ciclos

Tarea local activa de Codex: `157f91d4-73dd-4f4e-aae6-6efcd8ed2aa5`. Revisiones previstas el **1 de febrero, 1 de marzo y 1 de abril de 2027, a las 10:00, Europe/Madrid**. Requiere que el dispositivo pueda ejecutar la tarea y sesión/acceso vigentes.

Cada ejecución prepara como máximo el siguiente lote pendiente y avisa al propietario antes de enviarlo. No envía pruebas ni campañas, no programa envíos ni utiliza API de envío. Debe reconciliar el ciclo anterior, bajas y confirmados, revisar cupo y almacenamiento reales y evitar duplicar campañas pausadas. Los tamaños pueden reducirse o aplazarse. El primer envío está autorizado por separado; los siguientes requieren la decisión del propietario. Esta tarea local no equivale a un planificador servidor ya implementado en adminpanel.

El plazo de 14 días sin respuesta empieza desde el envío observado, por destinatario si la salida se escalona. Al vencer se excluye de siguientes campañas de reactivación, sin recordatorios ni despedidas. La limpieza/archivo debe revisarse operativamente; no existe todavía un proceso de servidor que lo ejecute. No confundir falta de respuesta con baja explícita, ni borrar permanentemente para hacer sitio sin política y autorización apropiadas. La siguiente preparación mensual debe revisar también esta obligación.

### Archivos privados y reconciliación

Carpeta `C:/Users/Antonio/.codex/visualizations/2026/12/31/01a2cbf7-fc07-7d60-b5b7-0b899591a564/outputs/lista_suscriptores/`: Excel `suscriptores_unicos_corregido.xlsx`, subcarpeta `ciclos_mailrelay/` con cuatro CSV y `manifiesto_ciclos.json`. Partición determinista por SHA256; suma 67.293 y sin duplicados. No añadir contactos ni archivos privados a Git.

Fuente del diseño en la raíz privada de análisis: `email_reactivacion_wdm.html`. La versión vigente elimina la frase sobre formulario y mensaje posterior de confirmación. Las bajas en vista previa son variables sin destinatario y no demuestran la baja personalizada real.

Reconciliar recursos por conexión e IDs, no crearlos de nuevo:
- [Grupo C01](https://webdelmaestro1.ipzmarketing.com/admin/groups/2).
- [Grupo Confirmados](https://webdelmaestro1.ipzmarketing.com/admin/groups/3/subscribers).
- [Boletín 1](https://webdelmaestro1.ipzmarketing.com/admin/campaigns/1).
- [Diseño](https://webdelmaestro1.ipzmarketing.com/admin/campaigns/1/preview).
- [Automatización 1](https://webdelmaestro1.ipzmarketing.com/admin/automations/1).

## 19. Fuentes y evidencia

- [Mailrelay: tarifas y configurador](https://mailrelay.com/es/precios/). Se verificó visualmente Prepago, 100.000 créditos: Standard 120 € y Enterprise 168 €, sin IVA. No se contrató nada.
- [Mailrelay: plan gratuito](https://help.mailrelay.com/es/support/solutions/articles/103000411480).
- [Mailrelay: uso y renovación](https://help.mailrelay.com/es/support/solutions/articles/103000157600).
- [Mailrelay: claves API](https://help.mailrelay.com/es/support/solutions/articles/103000160465).
- [Mailrelay: referencia de API](https://apidocs.mailrelay.com/).
- [Mailrelay: importaciones](https://help.mailrelay.com/es/support/solutions/articles/103000156748).
- [Mailrelay: notificaciones de eventos](https://help.mailrelay.com/es/support/solutions/articles/103000417597-configurar-la-suscripci%C3%B3n-a-eventos).
- [Mailrelay: SPF, dominio personalizado, DKIM y DMARC](https://help.mailrelay.com/es/support/solutions/articles/103000069378-configura-tu-remitente-configurando-el-spf-dominio-personalizado-dkim-y-dmarc).
- [Newsletter: almacenamiento y copias](https://www.thenewsletterplugin.com/documentation/developers/backup-recovery/).
- [BOE: LSSI, artículo 21](https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758#a21).
- Cuenta autenticada revisada en Plan y uso, Grupos, Remitentes, Autenticación de email, Dominios personalizados, Importaciones, Formularios, Boletines y Claves API. Los datos de §3 y §18 reflejan lo observado al cierre; revalidarlos antes de operar después.
- Código y documentación local revisados: `lib/adminpanel.js`, `pages/api/forms.js`; en adminpanel, `AGENTS.md`, `docs/DOCUMENTACION.md` (ecosistema, contratos e integraciones), `docs/ROADMAP.md`, `prisma/schema.prisma`, `src/lib/auth.ts`, `src/lib/mail.ts` y patrón de worker del Taller.
