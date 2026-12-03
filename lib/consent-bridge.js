// Puente entre el aviso de consentimiento de Google (certificado IAB TCF, necesario para AdSense en Europa)
// y el tracker de AdminPanel.
//
// En Europa el usuario solo ve el aviso de Google. Su decisión se guarda en el formato que lee el tracker de
// AdminPanel (localStorage `adminpanel_consent_<siteKey>`) ANTES de cargar el tracker, así este no muestra su
// propio banner y activa la analítica igual que si el usuario hubiera respondido en él.
//
// Si Google no aplica (visitante fuera de Europa: gdprApplies === false), no responde o está bloqueado, se carga
// el tracker sin tocar nada y AdminPanel muestra su banner como siempre.

export const ADMINPANEL_ORIGIN = "https://adminpanel.antonioruiz.net";
export const ADSENSE_PUBLISHER = "pub-0494029669278178";

// Propósitos IAB TCF que necesita la analítica de AdminPanel: guarda identificadores en el dispositivo (1),
// mide el rendimiento del contenido (8) y obtiene estadísticas de audiencia (9).
const ANALYTICS_PURPOSES = [1, 8, 9];
const TCF_WAIT_MS = 6000;

export function analyticsAllowed(tcData) {
  const consents = tcData?.purpose?.consents || {};
  return ANALYTICS_PURPOSES.every((purpose) => consents[purpose] === true);
}

function waitForTcf(timeout) {
  return new Promise((resolve) => {
    const started = Date.now();
    const check = () => {
      if (typeof window.__tcfapi === "function") return resolve(window.__tcfapi);
      if (Date.now() - started >= timeout) return resolve(null);
      setTimeout(check, 100);
    };
    check();
  });
}

function storeChoice(siteKey, policyVersion, analytics) {
  const key = `adminpanel_consent_${siteKey}`;
  let previous = null;
  try { previous = JSON.parse(localStorage.getItem(key) || "null"); } catch {}
  if (previous && previous.version === policyVersion && previous.analytics === analytics && previous.source === "google-tcf") return false;
  try {
    localStorage.setItem(key, JSON.stringify({ version: policyVersion, analytics, updatedAt: new Date().toISOString(), source: "google-tcf" }));
  } catch { return false; }
  return true;
}

// Llama a onReady() (una sola vez) cuando ya se puede cargar el tracker. Devuelve una función de limpieza.
export function startConsentBridge(siteKey, onReady) {
  let done = false, cancelled = false, listenerId = null, tcfapi = null, trackerLoaded = false;
  const ready = () => {
    if (done || cancelled) return;
    done = true;
    trackerLoaded = true;
    onReady();
  };

  (async () => {
    let config = null;
    try {
      const response = await fetch(`${ADMINPANEL_ORIGIN}/api/v1/public/${encodeURIComponent(siteKey)}/consent`, { credentials: "omit" });
      config = response.ok ? await response.json() : null;
    } catch {}
    if (cancelled) return;
    if (!config?.enabled || !config.policyVersion) return ready();

    tcfapi = await waitForTcf(TCF_WAIT_MS);
    if (cancelled) return;
    if (!tcfapi) return ready();

    tcfapi("addEventListener", 2, (tcData, success) => {
      if (cancelled) return;
      if (!success || !tcData) return ready();
      if (tcData.listenerId !== undefined) listenerId = tcData.listenerId;
      if (tcData.gdprApplies === false) return ready();
      if (tcData.eventStatus !== "tcloaded" && tcData.eventStatus !== "useractioncomplete") return;
      const analytics = analyticsAllowed(tcData);
      const changed = storeChoice(siteKey, config.policyVersion, analytics);
      // Si el usuario cambia su decisión con el tracker ya cargado, se avisa igual que hace AdminPanel.
      // El tracker lee la decisión en cada envío: retirar el permiso corta la analítica al momento;
      // concederlo la activa en la siguiente carga de página.
      if (changed && trackerLoaded) window.dispatchEvent(new CustomEvent("adminpanel:consent-changed", { detail: { necessary: true, analytics } }));
      ready();
    });
  })();

  return () => {
    cancelled = true;
    if (tcfapi && listenerId !== null) try { tcfapi("removeEventListener", 2, () => {}, listenerId); } catch {}
  };
}

// Vuelve a mostrar el aviso de privacidad activo (Google o, si no está, el de AdminPanel).
export function openPrivacySettings() {
  const googlefc = window.googlefc;
  if (googlefc && typeof googlefc.showRevocationMessage === "function") {
    googlefc.callbackQueue = googlefc.callbackQueue || [];
    googlefc.callbackQueue.push(googlefc.showRevocationMessage);
    return true;
  }
  if (window.adminpanelConsent?.open) { window.adminpanelConsent.open(); return true; }
  return false;
}
