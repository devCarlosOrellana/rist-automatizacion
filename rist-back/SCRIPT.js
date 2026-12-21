// ==UserScript==
// @name         RIST WhatsApp Bridge
// @namespace    https://ristservis.com
// @version      1.0.0
// @description  Puente mínimo entre WhatsApp Web y el backend RIST
// @author       Christian Chumbay - RIST Servis
// @match        https://web.whatsapp.com/*
// @icon         https://web.whatsapp.com/favicon.ico
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @grant        GM_addStyle
// @connect      localhost
// @connect      *
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  /* ═══════════════════════════════════════════════════════════
     CONFIGURACIÓN
     ═══════════════════════════════════════════════════════════ */

  const CFG = {
    apiUrl: GM_getValue('apiUrl', 'http://localhost:3051/api'),
    token: GM_getValue('token', ''),       // JWT token (login con credenciales CLIENT)
    autoReply: GM_getValue('autoReply', true),
    pingInterval: 30000,                   // Ping cada 30s
    observerDebounce: 500,                 // Debounce para observer de mensajes
    maxRetries: 3,
  };

  let sessionId = null;
  let lastProcessedMsg = '';
  let lastProcessedTime = 0;
  let isProcessing = false;
  let pingTimer = null;
  let observer = null;

  /* ═══════════════════════════════════════════════════════════
     PANEL FLOTANTE UI
     ═══════════════════════════════════════════════════════════ */

  GM_addStyle(`
    #rist-panel {
      position: fixed; top: 10px; right: 10px; z-index: 99999;
      background: #1a1a2e; color: #e0e0e0; border-radius: 12px;
      padding: 12px 16px; font-family: system-ui, sans-serif;
      font-size: 13px; min-width: 220px; box-shadow: 0 4px 20px rgba(0,0,0,0.4);
      border: 1px solid #333; transition: all 0.3s;
    }
    #rist-panel.minimized { min-width: auto; padding: 8px 12px; cursor: pointer; }
    #rist-panel.minimized .rist-body { display: none; }
    #rist-panel .rist-header {
      display: flex; align-items: center; gap: 8px; margin-bottom: 8px;
      font-weight: 600; font-size: 14px; cursor: pointer; user-select: none;
    }
    #rist-panel.minimized .rist-header { margin-bottom: 0; }
    #rist-panel .rist-dot {
      width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0;
    }
    #rist-panel .rist-dot.on { background: #00e676; box-shadow: 0 0 6px #00e676; }
    #rist-panel .rist-dot.off { background: #ff5252; }
    #rist-panel .rist-dot.loading { background: #ffab40; animation: rist-pulse 1s infinite; }
    @keyframes rist-pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }
    #rist-panel .rist-body { display: flex; flex-direction: column; gap: 6px; }
    #rist-panel .rist-row { display: flex; justify-content: space-between; align-items: center; }
    #rist-panel .rist-label { color: #999; font-size: 11px; }
    #rist-panel .rist-value { font-size: 12px; }
    #rist-panel .rist-btn {
      background: #333; border: 1px solid #555; color: #e0e0e0;
      border-radius: 6px; padding: 4px 10px; cursor: pointer;
      font-size: 11px; transition: background 0.2s;
    }
    #rist-panel .rist-btn:hover { background: #444; }
    #rist-panel .rist-btn.active { background: #00e676; color: #000; border-color: #00e676; }
    #rist-panel .rist-log {
      max-height: 80px; overflow-y: auto; font-size: 11px;
      color: #888; border-top: 1px solid #333; padding-top: 6px; margin-top: 4px;
    }
    #rist-panel .rist-log div { padding: 1px 0; }
    #rist-panel input[type="text"], #rist-panel input[type="password"] {
      background: #222; border: 1px solid #444; color: #e0e0e0;
      border-radius: 4px; padding: 4px 8px; font-size: 12px; width: 100%;
      box-sizing: border-box;
    }
    #rist-panel .rist-setup { display: flex; flex-direction: column; gap: 6px; }
  `);

  function createPanel() {
    const panel = document.createElement('div');
    panel.id = 'rist-panel';
    panel.innerHTML = `
      <div class="rist-header" onclick="this.parentElement.classList.toggle('minimized')">
        <span class="rist-dot off" id="rist-status-dot"></span>
        <span>RIST Bridge</span>
      </div>
      <div class="rist-body" id="rist-body"></div>
    `;
    document.body.appendChild(panel);
    updatePanel();
  }

  function updatePanel() {
    const body = document.getElementById('rist-body');
    if (!body) return;

    if (!CFG.token) {
      // Pantalla de configuración
      body.innerHTML = `
        <div class="rist-setup">
          <div class="rist-label">URL del servidor</div>
          <input type="text" id="rist-api-url" value="${CFG.apiUrl}" placeholder="http://localhost:3051/api">
          <div class="rist-label">Email</div>
          <input type="text" id="rist-email" placeholder="tu@email.com">
          <div class="rist-label">Contraseña</div>
          <input type="password" id="rist-pass" placeholder="••••••">
          <button class="rist-btn" id="rist-login-btn" onclick="window.__ristLogin()">Conectar</button>
        </div>
      `;
      setDot('off');
    } else {
      // Panel conectado
      body.innerHTML = `
        <div class="rist-row">
          <span class="rist-label">Auto-respuesta</span>
          <button class="rist-btn ${CFG.autoReply ? 'active' : ''}" id="rist-toggle-auto"
            onclick="window.__ristToggleAuto()">
            ${CFG.autoReply ? 'ON' : 'OFF'}
          </button>
        </div>
        <div class="rist-row">
          <span class="rist-label">Sesión</span>
          <span class="rist-value" id="rist-session">${sessionId ? sessionId.slice(0, 8) + '...' : 'Sin sesión'}</span>
        </div>
        <div class="rist-row">
          <span class="rist-label">Estado</span>
          <span class="rist-value" id="rist-conn-status">Conectando...</span>
        </div>
        <div class="rist-row">
          <button class="rist-btn" onclick="window.__ristDisconnect()">Desconectar</button>
        </div>
        <div class="rist-log" id="rist-log"></div>
      `;
    }
  }

  function setDot(state) {
    const dot = document.getElementById('rist-status-dot');
    if (dot) { dot.className = 'rist-dot ' + state; }
  }

  function setStatus(text) {
    const el = document.getElementById('rist-conn-status');
    if (el) el.textContent = text;
  }

  function addLog(msg) {
    const log = document.getElementById('rist-log');
    if (!log) return;
    const d = document.createElement('div');
    const time = new Date().toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' });
    d.textContent = `[${time}] ${msg}`;
    log.prepend(d);
    // Mantener máximo 20 líneas
    while (log.children.length > 20) log.removeChild(log.lastChild);
  }

  /* ═══════════════════════════════════════════════════════════
     AUTENTICACIÓN
     ═══════════════════════════════════════════════════════════ */

  window.__ristLogin = async function () {
    const btn = document.getElementById('rist-login-btn');
    const email = document.getElementById('rist-email')?.value?.trim();
    const pass = document.getElementById('rist-pass')?.value;
    const apiUrl = document.getElementById('rist-api-url')?.value?.trim();

    if (!email || !pass) return;

    if (apiUrl) {
      CFG.apiUrl = apiUrl;
      GM_setValue('apiUrl', apiUrl);
    }

    btn.textContent = 'Conectando...';
    btn.disabled = true;

    try {
      const res = await apiCall('POST', '/auth/login', { email, password: pass });
      CFG.token = res.token;
      GM_setValue('token', res.token);
      addLog(`Login OK: ${res.user.name} (${res.user.role})`);
      updatePanel();
      startBridge();
    } catch (err) {
      btn.textContent = 'Error — Reintentar';
      btn.disabled = false;
      addLog(`Login falló: ${err.message}`);
    }
  };

  window.__ristToggleAuto = function () {
    CFG.autoReply = !CFG.autoReply;
    GM_setValue('autoReply', CFG.autoReply);
    updatePanel();
    addLog(`Auto-respuesta: ${CFG.autoReply ? 'ON' : 'OFF'}`);
  };

  window.__ristDisconnect = function () {
    CFG.token = '';
    GM_setValue('token', '');
    sessionId = null;
    stopBridge();
    updatePanel();
  };

  /* ═══════════════════════════════════════════════════════════
     API HTTP HELPER
     ═══════════════════════════════════════════════════════════ */

  function apiCall(method, path, body) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method,
        url: CFG.apiUrl + path,
        headers: {
          'Content-Type': 'application/json',
          ...(CFG.token ? { Authorization: `Bearer ${CFG.token}` } : {}),
        },
        data: body ? JSON.stringify(body) : undefined,
        timeout: 30000,
        onload(res) {
          try {
            const data = JSON.parse(res.responseText);
            if (res.status >= 400) {
              reject(new Error(data.message || `HTTP ${res.status}`));
            } else {
              resolve(data);
            }
          } catch {
            reject(new Error(`Error parsing: ${res.responseText.slice(0, 100)}`));
          }
        },
        onerror(err) { reject(new Error('Red no disponible')); },
        ontimeout() { reject(new Error('Timeout')); },
      });
    });
  }

  /* ═══════════════════════════════════════════════════════════
     PUENTE PRINCIPAL — OBSERVADOR DE WHATSAPP WEB
     ═══════════════════════════════════════════════════════════ */

  function startBridge() {
    if (!CFG.token) return;

    setDot('loading');
    setStatus('Iniciando...');

    // Crear sesión en el backend
    createSession();

    // Iniciar observador de mensajes
    startMessageObserver();

    // Ping periódico
    pingTimer = setInterval(() => pingSession(), CFG.pingInterval);

    addLog('Bridge iniciado');
  }

  function stopBridge() {
    if (observer) { observer.disconnect(); observer = null; }
    if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
    setDot('off');
    setStatus('Desconectado');
  }

  async function createSession() {
    try {
      const res = await apiCall('POST', '/sessions', {
        type: 'extension',
        status: 'connected',
        userAgent: navigator.userAgent,
      });
      sessionId = res.id;
      setDot('on');
      setStatus('Conectado');
      updatePanel();
      addLog(`Sesión creada: ${sessionId.slice(0, 8)}...`);
    } catch (err) {
      setDot('off');
      setStatus('Error de sesión');
      addLog(`Error sesión: ${err.message}`);
    }
  }

  async function pingSession() {
    if (!sessionId) return;
    try {
      await apiCall('POST', `/sessions/${sessionId}/ping`, {});
    } catch {
      addLog('Ping falló');
    }
  }

  /* ═══════════════════════════════════════════════════════════
     OBSERVADOR DE MENSAJES (MutationObserver)
     ═══════════════════════════════════════════════════════════ */

  function startMessageObserver() {
    // Esperar a que WhatsApp Web cargue completamente
    const waitForApp = setInterval(() => {
      const app = document.querySelector('#app');
      const main = document.querySelector('[data-tab="7"]') // Panel de chat
                || document.querySelector('div[role="application"]');
      if (app && main) {
        clearInterval(waitForApp);
        attachObserver();
      }
    }, 1000);
  }

  function attachObserver() {
    // Observar el contenedor principal de mensajes
    const target = document.querySelector('#app');
    if (!target) return;

    let debounceTimer = null;

    observer = new MutationObserver(() => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => checkForNewMessages(), CFG.observerDebounce);
    });

    observer.observe(target, {
      childList: true,
      subtree: true,
    });

    addLog('Observer de mensajes activo');
    setStatus('Escuchando mensajes');
  }

  function checkForNewMessages() {
    if (!CFG.autoReply || isProcessing) return;

    // Obtener el chat abierto actualmente
    const chatHeader = document.querySelector('header span[title]');
    if (!chatHeader) return;

    const contactName = chatHeader.getAttribute('title');
    if (!contactName || contactName === 'Buscar o empezar un nuevo chat') return;

    // Obtener mensajes del chat visible
    const messageContainer = document.querySelector('[role="application"]')
      || document.querySelector('div.copyable-area');
    if (!messageContainer) return;

    // Buscar el último mensaje entrante (no mío)
    const allMessages = messageContainer.querySelectorAll('[data-pre-plain-text]');
    if (allMessages.length === 0) return;

    const lastMsg = allMessages[allMessages.length - 1];
    const prePlain = lastMsg.getAttribute('data-pre-plain-text') || '';

    // Detectar si es un mensaje entrante (no tiene "Tú:" al inicio)
    // El formato es "[HH:MM, DD/MM/YYYY] Nombre: "
    const isFromMe = prePlain.includes('] Tú:') || prePlain.includes('] You:');
    if (isFromMe) return;

    // Extraer el texto del mensaje
    const textSpan = lastMsg.querySelector('span.selectable-text span');
    if (!textSpan) return;

    const messageText = textSpan.textContent.trim();
    if (!messageText) return;

    // Evitar procesar el mismo mensaje dos veces
    const msgKey = `${contactName}:${messageText}`;
    const now = Date.now();
    if (msgKey === lastProcessedMsg && now - lastProcessedTime < 60000) return;

    lastProcessedMsg = msgKey;
    lastProcessedTime = now;

    addLog(`📩 ${contactName}: ${messageText.slice(0, 40)}...`);

    // Enviar al backend para procesamiento
    processIncomingMessage(contactName, messageText);
  }

  /* ═══════════════════════════════════════════════════════════
     PROCESAMIENTO DE MENSAJES
     ═══════════════════════════════════════════════════════════ */

  async function processIncomingMessage(contactName, message) {
    if (isProcessing) return;
    isProcessing = true;

    setDot('loading');
    setStatus(`Procesando: ${contactName.slice(0, 15)}...`);

    try {
      const result = await apiCall('POST', '/assistant/process', {
        contactName,
        message,
      });

      if (result.success && result.response) {
        addLog(`🤖 ${result.provider}/${result.model} (${result.latencyMs}ms)`);
        addLog(`📤 → ${contactName}: ${result.response.slice(0, 40)}...`);

        // Pegar la respuesta en el campo de texto de WhatsApp
        await typeInWhatsApp(result.response);
      } else {
        addLog(`❌ IA falló: ${result.error || 'Sin respuesta'}`);
      }
    } catch (err) {
      addLog(`❌ Error: ${err.message}`);
    } finally {
      isProcessing = false;
      setDot('on');
      setStatus('Escuchando mensajes');
    }
  }

  /* ═══════════════════════════════════════════════════════════
     ESCRITURA EN WHATSAPP WEB
     ═══════════════════════════════════════════════════════════ */

  /**
   * Pega el texto en el campo de entrada de WhatsApp Web.
   * NO envía automáticamente — el vendedor revisa y decide si enviar.
   * Esto es intencional: el humano siempre tiene la última palabra.
   */
  async function typeInWhatsApp(text) {
    const inputBox = document.querySelector(
      'div[contenteditable="true"][data-tab="10"]'       // Campo de texto principal
    ) || document.querySelector(
      'footer div[contenteditable="true"]'               // Fallback
    );

    if (!inputBox) {
      addLog('⚠️ No se encontró el campo de texto');
      return;
    }

    // Usar el API del portapapeles para pegar (método más confiable en WhatsApp Web)
    inputBox.focus();

    // Simular pegado usando clipboard API
    const clipData = new DataTransfer();
    clipData.setData('text/plain', text);
    const pasteEvent = new ClipboardEvent('paste', {
      bubbles: true,
      cancelable: true,
      clipboardData: clipData,
    });
    inputBox.dispatchEvent(pasteEvent);

    addLog('✅ Respuesta pegada — revisa y envía');
  }

  /* ═══════════════════════════════════════════════════════════
     INICIALIZACIÓN
     ═══════════════════════════════════════════════════════════ */

  function init() {
    // Esperar a que WhatsApp Web cargue
    const waitForWA = setInterval(() => {
      if (document.querySelector('#app')) {
        clearInterval(waitForWA);
        createPanel();
        if (CFG.token) {
          startBridge();
        }
      }
    }, 1000);
  }

  init();
})();
