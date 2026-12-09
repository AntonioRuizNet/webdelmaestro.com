# Force Redeploy

- 2

## AdminPanel

Configura `SITE_KEY` en el entorno de ejecución. Las consultas de artículos se realizan desde el servidor; la clave pública también se entrega al navegador para inicializar el tracker de AdminPanel, que gestiona el consentimiento. Opcionalmente, `ADMINPANEL_URL` cambia el origen de la API para pruebas. El despliegue debe poder resolver y acceder a AdminPanel.
