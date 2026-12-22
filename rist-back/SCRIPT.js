// ==UserScript==
// @name         RIST WhatsApp Bot
// @namespace    https://ristservis.com
// @version      1.0.7
// @description  Asistente IA para WhatsApp Web — conecta con RIST Backend
// @author       RIST Servis
// @match        https://web.whatsapp.com/*
// @icon         https://web.whatsapp.com/favicon.ico
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_xmlhttpRequest
// @connect      localhost
// @connect      *
// @run-at       document-end
// @noframes
// ==/UserScript==

(function () {
  'use strict';

  /* ═══════════════════════════════════════════
     CONFIGURACIÓN Y ESTADO
     ═══════════════════════════════════════════ */

  const DEFAULT_CONFIG = {
    apiUrl: 'http://localhost:3051/api',
    token: '',
    enabled: false,
    mode: 'active', // 'active' = solo chat abierto
    minDelay: 2000,
    maxDelay: 5000,
  };

  let config = { ...DEFAULT_CONFIG };
  let isProcessing = false;
  let logEntries = [];
  const MAX_LOG_ENTRIES = 50;

  // ── Estado POR CONTACTO — clave para evitar duplicados ──
  // Map<contactName, { lastMsgId, lastMsgText, lastResponseTime, messagesCount }>
  const contactState = new Map();

  // Cooldown mínimo entre respuestas al MISMO contacto (ms)
  const CONTACT_COOLDOWN_MS = 15000; // 15 segundos

  // ── Cargar / guardar config ──
  function loadConfig() {
    try {
      const saved = GM_getValue('rist_config', null);
      if (saved) {
        config = { ...DEFAULT_CONFIG, ...JSON.parse(saved) };
      }
    } catch (e) {
      console.warn('[RIST] Error cargando config:', e);
    }
  }

  function saveConfig() {
    try {
      GM_setValue('rist_config', JSON.stringify({
        apiUrl: config.apiUrl,
        token: config.token,
        enabled: config.enabled,
        mode: config.mode,
        minDelay: config.minDelay,
        maxDelay: config.maxDelay,
      }));
    } catch (e) {
      console.warn('[RIST] Error guardando config:', e);
    }
  }

  /* ═══════════════════════════════════════════
     UTILIDADES
     ═══════════════════════════════════════════ */

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function randomDelay(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function log(msg, type = 'info') {
    const timestamp = new Date().toLocaleTimeString();
    const prefix = { info: 'ℹ️', success: '✅', error: '❌', warn: '⚠️', send: '📤', recv: '📩' }[type] || 'ℹ️';
    logEntries.unshift({ timestamp, prefix, msg, type });
    if (logEntries.length > MAX_LOG_ENTRIES) logEntries.pop();
    console.log(`[RIST ${prefix}] ${msg}`);
    updateLogPanel();
  }

  /** Normaliza nombre de contacto para matching consistente en backend */
  function normalizeContactName(name) {
    if (!name) return '';
    // Quitar emojis para que el backend siempre reciba el mismo nombre
    // Mantener letras, números, espacios, tildes y ñ
    return name
      .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}\u{20E3}\u{E0020}-\u{E007F}\u{2700}-\u{27BF}\u{2B50}\u{2B55}\u{231A}-\u{231B}\u{23E9}-\u{23F3}\u{23F8}-\u{23FA}\u{25AA}-\u{25AB}\u{25B6}\u{25C0}\u{25FB}-\u{25FE}\u{2614}-\u{2615}\u{2648}-\u{2653}\u{267F}\u{2693}\u{26A1}\u{26AA}-\u{26AB}\u{26BD}-\u{26BE}\u{26C4}-\u{26C5}\u{26CE}\u{26D4}\u{26EA}\u{26F2}-\u{26F3}\u{26F5}\u{26FA}\u{26FD}\u{2702}\u{2705}\u{2708}-\u{270D}\u{270F}\u{2712}\u{2714}\u{2716}\u{271D}\u{2721}\u{2728}\u{2733}-\u{2734}\u{2744}\u{2747}\u{274C}\u{274E}\u{2753}-\u{2755}\u{2757}\u{2763}-\u{2764}\u{2795}-\u{2797}\u{27A1}\u{27B0}\u{2934}-\u{2935}\u{2B05}-\u{2B07}\u{3030}\u{303D}\u{3297}\u{3299}\u{FE0F}]/gu, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /* ═══════════════════════════════════════════
     SELECTORES DE WHATSAPP WEB (2024-2026)
     ═══════════════════════════════════════════ */

  const SEL = {
    chatHeader: '#main header span[dir="auto"][title], #main header span[title], header span[title], div[data-testid="conversation-info-header"] span[title]',
    messageText: 'span.selectable-text, span[data-testid="msg-text"], span._ao3e, div.copyable-text span',
    inputField: '#main footer div[contenteditable="true"], div[data-testid="conversation-compose-box-input"], footer div[contenteditable="true"], div[role="textbox"][contenteditable="true"]',
    sendButton: '#main footer button[aria-label="Enviar"], #main footer span[data-icon="send"], button[data-testid="send"], span[data-icon="send"]',
  };

  /* ═══════════════════════════════════════════
     DIAGNÓSTICO
     ═══════════════════════════════════════════ */

  function runDiagnostic() {
    log('🔍 Ejecutando diagnóstico...', 'info');

    const mainEl = document.querySelector('#main');
    log(`  #main: ${mainEl ? '✅' : '❌'}`, mainEl ? 'success' : 'error');

    // Header / nombre
    const chatName = getActiveChatName();
    log(`  Chat activo: ${chatName ? `"${chatName}"` : '❌ no detectado'}`, chatName ? 'success' : 'error');
    const normalized = normalizeContactName(chatName);
    if (chatName !== normalized) {
      log(`  Nombre normalizado: "${normalized}"`, 'info');
    }

    // Mensajes
    const allContainers = document.querySelectorAll('#main div[data-testid="msg-container"]');
    let inCount = 0, outCount = 0;
    for (const msg of allContainers) {
      if (isOutgoingMessage(msg)) outCount++;
      else inCount++;
    }
    log(`  Mensajes: ${inCount} entrantes, ${outCount} salientes (total: ${allContainers.length})`, inCount > 0 ? 'success' : 'warn');

    // Último entrante
    const lastIncoming = getLastIncomingMessage();
    if (lastIncoming) {
      log(`  Último entrante: "${lastIncoming.text.substring(0, 50)}" id=${lastIncoming.id.substring(0, 30)}`, 'success');
    } else {
      log('  Último entrante: ❌ null', 'error');
    }

    // Estado por contacto
    if (normalized && contactState.has(normalized)) {
      const st = contactState.get(normalized);
      log(`  Estado contacto: msgs=${st.messagesCount}, lastText="${(st.lastMsgText || '').substring(0, 30)}"`, 'info');
    } else {
      log(`  Estado contacto: sin historial`, 'info');
    }

    // Input
    const input = document.querySelector(SEL.inputField);
    log(`  Input: ${input ? '✅' : '❌'}`, input ? 'success' : 'error');

    log('🔍 Diagnóstico completo', 'info');
  }

  /* ═══════════════════════════════════════════
     EXTRACCIÓN DE DATOS DE WHATSAPP
     ═══════════════════════════════════════════ */

  /** Textos de estado que NO son nombres de contacto */
  const STATUS_TEXTS = [
    'en línea', 'online', 'escribiendo', 'typing', 'grabando audio',
    'recording audio', 'últ. vez', 'last seen', 'offline',
    'click here', 'haz clic aquí', 'toca aquí',
  ];

  function isStatusText(text) {
    const lower = (text || '').toLowerCase().trim();
    return STATUS_TEXTS.some(s => lower === s || lower.startsWith(s));
  }

  /** Obtiene el nombre DISPLAY del contacto del chat activo */
  function getActiveChatName() {
    // 1. data-testid específico (más confiable en 2026)
    const titleEl = document.querySelector('span[data-testid="conversation-info-header-chat-title"]');
    if (titleEl) {
      const name = titleEl.getAttribute('title') || titleEl.textContent.trim();
      if (name && !isStatusText(name)) return name;
    }

    // 2. Recorrer spans del header
    const headerEl = document.querySelector('#main header') || document.querySelector('header');
    if (headerEl) {
      const spans = headerEl.querySelectorAll('span[dir="auto"], span[title]');
      for (const span of spans) {
        const name = span.getAttribute('title') || span.textContent.trim();
        if (name && !isStatusText(name)) return name;
      }
    }

    // 3. Fallback
    const fallbackSels = [
      'div[data-testid="conversation-header"] span[dir="auto"]',
      '#main header span[dir="auto"]',
    ];
    for (const sel of fallbackSels) {
      const els = document.querySelectorAll(sel);
      for (const el of els) {
        const name = el.getAttribute('title') || el.textContent.trim();
        if (name && !isStatusText(name)) return name;
      }
    }
    return null;
  }

  /** Detecta si un msg-container es un mensaje saliente */
  function isOutgoingMessage(msgEl) {
    // 1. Tiene ticks de lectura → saliente
    if (msgEl.querySelector(
      '[data-icon="msg-dblcheck"], [data-icon="msg-check"], ' +
      '[data-testid="msg-dblcheck"], [data-testid="msg-check"], ' +
      '[data-icon="msg-time"]'
    )) return true;

    // 2. data-id empieza con "false_" → saliente
    const dataId = msgEl.getAttribute('data-id') || '';
    if (dataId.startsWith('false_')) return true;

    // 3. Tiene clase message-out → saliente
    if (msgEl.classList.contains('message-out')) return true;

    // Si tiene "true_" o no tiene marcas → entrante
    return false;
  }

  /** Obtiene el último mensaje ENTRANTE del chat activo */
  function getLastIncomingMessage() {
    // 1. Buscar todos los msg-container y filtrar entrantes
    const allMsgs = document.querySelectorAll('#main div[data-testid="msg-container"]');

    // Fallback a selectores clásicos si no hay msg-container
    let containers = allMsgs.length > 0 ? allMsgs : document.querySelectorAll('#main div.message-in');
    if (containers.length === 0) return null;

    // Filtrar solo entrantes (recorrer de atrás hacia adelante para eficiencia)
    let lastIncoming = null;
    for (let i = containers.length - 1; i >= 0; i--) {
      const msg = containers[i];
      // Para msg-container: filtrar por ticks y data-id
      if (allMsgs.length > 0 && isOutgoingMessage(msg)) continue;
      lastIncoming = msg;
      break;
    }

    if (!lastIncoming) return null;

    // Extraer texto
    const textSelectors = [
      'span.selectable-text',
      'span[data-testid="msg-text"]',
      'span._ao3e',
      'div.copyable-text span.selectable-text',
      'span[dir="ltr"]',
      'span[dir="auto"]',
      'div[data-pre-plain-text] span',
    ];
    let text = '';
    for (const sel of textSelectors) {
      const el = lastIncoming.querySelector(sel);
      if (el && el.textContent.trim()) {
        text = el.textContent.trim();
        break;
      }
    }
    if (!text) return null;

    // ID estable: preferir data-id, fallback a texto+hora
    const dataId = lastIncoming.getAttribute('data-id') || '';
    let msgId;
    if (dataId) {
      msgId = dataId;
    } else {
      const timeEl = lastIncoming.querySelector('span[data-testid="msg-time"], span.message-time');
      const time = timeEl ? timeEl.textContent.trim() : '';
      msgId = `stable_${text.substring(0, 80)}_${time}`;
    }

    return { text, id: msgId, element: lastIncoming };
  }

  /** Intenta extraer el teléfono del chat activo */
  function getActiveChatPhone() {
    const title = document.querySelector('#main header span[title]');
    if (title) {
      const text = title.getAttribute('title') || '';
      const phoneMatch = text.match(/[\d\s+()-]{7,}/);
      if (phoneMatch) return phoneMatch[0].replace(/[\s()-]/g, '');
    }
    return '';
  }

  /* ═══════════════════════════════════════════
     ESCRITURA Y ENVÍO DE MENSAJES
     ═══════════════════════════════════════════ */

  async function typeMessage(text) {
    const input = document.querySelector(SEL.inputField);
    if (!input) {
      log('No se encontró el campo de texto', 'error');
      return false;
    }

    input.focus();
    input.click();
    await sleep(300);

    // Delay humano antes de escribir (simula "está escribiendo")
    const typingDelay = Math.min(text.length * 15, 2000);
    await sleep(typingDelay);

    // ── Limpiar el input COMPLETAMENTE antes de cualquier intento ──
    input.innerHTML = '';
    input.textContent = '';
    await sleep(100);

    // Método 1: ClipboardEvent paste
    function tryPaste(inputEl, t) {
      inputEl.innerHTML = '';
      inputEl.textContent = '';
      const dt = new DataTransfer();
      dt.setData('text/plain', t);
      inputEl.dispatchEvent(new ClipboardEvent('paste', {
        clipboardData: dt, bubbles: true, cancelable: true,
      }));
    }

    // Método 2: execCommand
    function tryExecCommand(inputEl, t) {
      inputEl.focus();
      inputEl.innerHTML = '';
      inputEl.textContent = '';
      document.execCommand('selectAll', false, null);
      document.execCommand('insertText', false, t);
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    }

    // Método 3: Escritura directa
    function tryDirect(inputEl, t) {
      inputEl.innerHTML = '';
      inputEl.textContent = t;
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function getInputText(inputEl) {
      return (inputEl.textContent || inputEl.innerText || '').trim();
    }

    function textMatches(inputEl, t) {
      const current = getInputText(inputEl);
      return current.length > 0 && current.includes(t.substring(0, Math.min(20, t.length)));
    }

    // Intento 1: paste
    tryPaste(input, text);
    await sleep(300);

    if (!textMatches(input, text)) {
      log('Paste falló, probando execCommand...', 'warn');
      tryExecCommand(input, text);
      await sleep(300);
    }

    if (!textMatches(input, text)) {
      log('execCommand falló, escritura directa...', 'warn');
      tryDirect(input, text);
      await sleep(300);
    }

    const finalText = getInputText(input);
    if (textMatches(input, text)) {
      log(`Texto escrito OK (${finalText.length} chars)`, 'info');
    } else {
      log(`⚠️ Texto podría estar incompleto: "${finalText.substring(0, 30)}..."`, 'warn');
    }

    return true;
  }

  async function sendMessage() {
    await sleep(500);

    // Buscar botón enviar
    let sendBtn = document.querySelector('span[data-icon="send"]');
    if (sendBtn) {
      sendBtn.closest('button')?.click() || sendBtn.click();
      log('Mensaje enviado (Enter)', 'send');
      return true;
    }

    // Fallback: Enter
    const input = document.querySelector(SEL.inputField);
    if (input) {
      input.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true,
      }));
      log('Mensaje enviado (Enter key)', 'send');
      return true;
    }

    log('No se pudo enviar el mensaje', 'error');
    return false;
  }

  async function typeAndSend(text) {
    const typed = await typeMessage(text);
    if (!typed) return false;
    await sleep(randomDelay(300, 800));
    return await sendMessage();
  }

  /* ═══════════════════════════════════════════
     COMUNICACIÓN CON EL BACKEND
     ═══════════════════════════════════════════ */

  function callBackend(contactName, message, contactPhone, isFollowUp) {
    return new Promise((resolve, reject) => {
      const url = `${config.apiUrl}/assistant/process`;

      log(`Enviando a backend: "${message.substring(0, 40)}..."`, 'send');

      GM_xmlhttpRequest({
        method: 'POST',
        url: url,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.token}`,
        },
        data: JSON.stringify({
          contactName: contactName,
          message: message,
          contactPhone: contactPhone || '',
          isFollowUp: isFollowUp || false,
        }),
        timeout: 60000,
        onload: function (res) {
          try {
            const data = JSON.parse(res.responseText);
            if (res.status >= 200 && res.status < 300) {
              resolve(data);
            } else {
              reject(new Error(`HTTP ${res.status}: ${res.responseText.substring(0, 200)}`));
            }
          } catch (e) {
            reject(new Error(`Error parseando respuesta: ${e.message}`));
          }
        },
        onerror: (err) => reject(new Error(`Error de red: ${err.error || 'conexión fallida'}`)),
        ontimeout: () => reject(new Error('Timeout: el backend no respondió en 60s')),
      });
    });
  }

  /* ═══════════════════════════════════════════
     PROCESAMIENTO DE MENSAJES
     ═══════════════════════════════════════════ */

  async function processIncomingMessage(contactKey, displayName, message, contactPhone, isFollowUp) {
    if (isProcessing) {
      log(`⏳ Ya procesando, ignorando mensaje de ${displayName}`, 'warn');
      return; // NO encolar — se re-detectará en el próximo tick
    }

    isProcessing = true;
    updateStatusIndicator();

    try {
      // 1. Delay humano
      const delay = randomDelay(config.minDelay, config.maxDelay);
      log(`Esperando ${(delay / 1000).toFixed(1)}s antes de responder...`, 'info');
      await sleep(delay);

      // 2. Llamar al backend con nombre NORMALIZADO (sin emojis)
      const result = await callBackend(contactKey, message, contactPhone, isFollowUp);

      if (result.success && result.response) {
        log(`IA respondió (${result.provider}/${result.model}, ${result.latencyMs}ms)`, 'success');

        // 3. Verificar que seguimos en el mismo chat
        const currentChat = getActiveChatName();
        const currentKey = normalizeContactName(currentChat);
        if (currentKey !== contactKey) {
          log(`Chat cambió de "${contactKey}" a "${currentKey}". Respuesta descartada.`, 'warn');
          // Limpiar el estado del contacto para que se re-procese si volvemos al chat
          const st = contactState.get(contactKey);
          if (st) {
            st.lastMsgId = null;
            st.lastMsgText = null;
          }
          return;
        }

        // 4. Escribir y enviar
        const sent = await typeAndSend(result.response);
        if (sent) {
          // 5. Actualizar estado del contacto — MARCAR COMO RESPONDIDO
          const st = contactState.get(contactKey) || {};
          st.lastResponseTime = Date.now();
          st.messagesCount = (st.messagesCount || 0) + 1;
          contactState.set(contactKey, st);

          log(`✅ Respondido a ${displayName}: "${result.response.substring(0, 50)}..."`, 'success');
        }

        if (result.tags && Object.keys(result.tags).length > 0) {
          log(`📌 Tags: ${JSON.stringify(result.tags)}`, 'info');
        }
        if (result.matchedProduct) {
          log(`📦 Producto detectado: ${result.matchedProduct}`, 'info');
        }

      } else if (result.success && !result.response) {
        log(`IA respondió vacío (${result.provider}). Sin envío.`, 'warn');
      } else {
        log(`Error backend: ${result.error || 'desconocido'}`, 'error');
      }
    } catch (err) {
      log(`Error: ${err.message}`, 'error');
    } finally {
      isProcessing = false;
      updateStatusIndicator();
    }
  }

  /* ═══════════════════════════════════════════
     MONITOREO DE MENSAJES — LÓGICA ANTI-DUPLICADOS
     ═══════════════════════════════════════════ */

  let monitorTick = 0;

  function checkForNewMessages() {
    monitorTick++;
    const shouldDebug = (monitorTick % 5 === 1);

    if (!config.enabled || isProcessing) return;

    // ── 1. Detectar chat activo ──
    const displayName = getActiveChatName();
    if (!displayName) return;

    const contactKey = normalizeContactName(displayName);
    if (!contactKey) return;

    // ── 2. Buscar último mensaje entrante ──
    const lastMsg = getLastIncomingMessage();
    if (!lastMsg || !lastMsg.text) return;

    // ── 3. ANTI-DUPLICADOS: Verificar estado del contacto ──
    const state = contactState.get(contactKey) || {
      lastMsgId: null,
      lastMsgText: null,
      lastResponseTime: 0,
      messagesCount: 0,
    };

    // 3a. ¿Es el MISMO mensaje que ya procesamos? (por ID)
    if (state.lastMsgId && state.lastMsgId === lastMsg.id) {
      if (shouldDebug) console.log(`[RIST-DBG] ⏭️ Mismo msg ID para ${contactKey}, saltando`);
      return;
    }

    // 3b. ¿Es el MISMO texto que ya procesamos? (protege contra cambios de ID del DOM)
    if (state.lastMsgText && state.lastMsgText === lastMsg.text) {
      if (shouldDebug) console.log(`[RIST-DBG] ⏭️ Mismo texto para ${contactKey}: "${lastMsg.text.substring(0, 30)}"`);
      return;
    }

    // 3c. ¿Pasó suficiente tiempo desde la última respuesta a este contacto?
    if (state.lastResponseTime > 0) {
      const elapsed = Date.now() - state.lastResponseTime;
      if (elapsed < CONTACT_COOLDOWN_MS) {
        if (shouldDebug) console.log(`[RIST-DBG] ⏳ Cooldown activo para ${contactKey}: ${((CONTACT_COOLDOWN_MS - elapsed) / 1000).toFixed(1)}s restantes`);
        return;
      }
    }

    // ── 4. NUEVO MENSAJE CONFIRMADO — marcar y procesar ──
    const isFollowUp = state.messagesCount > 0;

    // Guardar estado ANTES de procesar (previene re-detección)
    state.lastMsgId = lastMsg.id;
    state.lastMsgText = lastMsg.text;
    contactState.set(contactKey, state);

    if (lastMsg.text.length > 2000) {
      log('Mensaje muy largo (>2000 chars), ignorando', 'warn');
      return;
    }

    const phone = getActiveChatPhone();

    if (isFollowUp) {
      log(`📩 Nuevo mensaje de ${displayName} (seguimiento #${state.messagesCount + 1}): "${lastMsg.text.substring(0, 50)}"`, 'recv');
    } else {
      log(`📩 Primer mensaje de ${displayName}: "${lastMsg.text.substring(0, 50)}"`, 'recv');
    }

    processIncomingMessage(contactKey, displayName, lastMsg.text, phone, isFollowUp);
  }

  // Intervalo de monitoreo
  let monitorInterval = null;

  function startMonitoring() {
    if (monitorInterval) clearInterval(monitorInterval);
    monitorInterval = setInterval(checkForNewMessages, 2000);
    log('Monitoreo iniciado', 'success');
  }

  function stopMonitoring() {
    if (monitorInterval) {
      clearInterval(monitorInterval);
      monitorInterval = null;
    }
    log('Monitoreo detenido', 'warn');
  }

  /* ═══════════════════════════════════════════
     INTERFAZ DE USUARIO (Panel Flotante)
     ═══════════════════════════════════════════ */

  function createPanel() {
    const panel = document.createElement('div');
    panel.id = 'rist-panel';
    panel.innerHTML = `
      <style>
        #rist-panel {
          position: fixed;
          bottom: 20px;
          right: 20px;
          width: 340px;
          background: #1a1a2e;
          border: 1px solid #c9a834;
          border-radius: 12px;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          font-size: 13px;
          color: #e0e0e0;
          z-index: 99999;
          box-shadow: 0 8px 32px rgba(0,0,0,0.4);
          overflow: hidden;
          transition: all 0.3s ease;
        }
        #rist-panel.minimized {
          width: 56px; height: 56px; border-radius: 50%;
          cursor: pointer; display: flex; align-items: center; justify-content: center;
        }
        #rist-panel.minimized .rist-body { display: none; }
        #rist-panel.minimized .rist-header { display: none; }
        #rist-panel.minimized .rist-mini-icon { display: flex; }
        .rist-mini-icon {
          display: none; font-size: 24px; align-items: center;
          justify-content: center; width: 100%; height: 100%;
        }
        .rist-header {
          background: linear-gradient(135deg, #c9a834, #a08528);
          color: #1a1a2e; padding: 10px 14px;
          display: flex; align-items: center; justify-content: space-between;
          font-weight: 700; font-size: 14px; cursor: move;
        }
        .rist-header-left { display: flex; align-items: center; gap: 8px; }
        .rist-header-actions { display: flex; gap: 6px; }
        .rist-header-actions button {
          background: rgba(0,0,0,0.2); border: none; color: #1a1a2e;
          width: 24px; height: 24px; border-radius: 6px; cursor: pointer;
          font-size: 14px; display: flex; align-items: center; justify-content: center;
        }
        .rist-header-actions button:hover { background: rgba(0,0,0,0.3); }
        .rist-body { padding: 12px 14px; }
        .rist-status {
          display: flex; align-items: center; justify-content: space-between;
          padding: 8px 12px; background: rgba(255,255,255,0.05);
          border-radius: 8px; margin-bottom: 10px;
        }
        .rist-status-dot {
          width: 10px; height: 10px; border-radius: 50%;
          background: #666; margin-right: 8px; display: inline-block;
        }
        .rist-status-dot.active { background: #4caf50; animation: pulse 2s infinite; }
        .rist-status-dot.processing { background: #ff9800; animation: pulse 0.5s infinite; }
        .rist-status-dot.off { background: #666; }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
        .rist-toggle { position: relative; width: 44px; height: 24px; }
        .rist-toggle input { opacity: 0; width: 0; height: 0; }
        .rist-toggle-slider {
          position: absolute; inset: 0; background: #444;
          border-radius: 12px; cursor: pointer; transition: 0.3s;
        }
        .rist-toggle-slider::before {
          content: ''; position: absolute; width: 18px; height: 18px;
          left: 3px; bottom: 3px; background: white; border-radius: 50%; transition: 0.3s;
        }
        .rist-toggle input:checked + .rist-toggle-slider { background: #4caf50; }
        .rist-toggle input:checked + .rist-toggle-slider::before { transform: translateX(20px); }
        .rist-section { margin-bottom: 10px; }
        .rist-section-title {
          font-size: 11px; text-transform: uppercase; color: #888;
          margin-bottom: 6px; letter-spacing: 0.5px;
        }
        .rist-input {
          width: 100%; padding: 7px 10px; background: rgba(255,255,255,0.08);
          border: 1px solid rgba(255,255,255,0.1); border-radius: 6px;
          color: #e0e0e0; font-size: 12px; margin-bottom: 6px;
          box-sizing: border-box; outline: none;
        }
        .rist-input:focus { border-color: #c9a834; }
        .rist-input::placeholder { color: #666; }
        .rist-select {
          width: 100%; padding: 7px 10px; background: rgba(255,255,255,0.08);
          border: 1px solid rgba(255,255,255,0.1); border-radius: 6px;
          color: #e0e0e0; font-size: 12px; margin-bottom: 6px;
          box-sizing: border-box; outline: none;
        }
        .rist-btn {
          padding: 7px 14px; border: none; border-radius: 6px;
          cursor: pointer; font-size: 12px; font-weight: 600; transition: 0.2s;
        }
        .rist-btn-primary { background: #c9a834; color: #1a1a2e; }
        .rist-btn-primary:hover { background: #d4b63e; }
        .rist-btn-danger { background: #c0392b; color: white; }
        .rist-btn-danger:hover { background: #e74c3c; }
        .rist-log {
          max-height: 150px; overflow-y: auto;
          background: rgba(0,0,0,0.3); border-radius: 6px; padding: 6px 8px;
          font-family: 'Cascadia Code', 'Fira Code', monospace;
          font-size: 11px; line-height: 1.6;
        }
        .rist-log::-webkit-scrollbar { width: 4px; }
        .rist-log::-webkit-scrollbar-thumb { background: #555; border-radius: 2px; }
        .rist-log-entry { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .rist-log-time { color: #666; }
        .rist-log-entry.error { color: #e74c3c; }
        .rist-log-entry.success { color: #4caf50; }
        .rist-log-entry.warn { color: #ff9800; }
        .rist-log-entry.send { color: #c9a834; }
        .rist-log-entry.recv { color: #3498db; }
        .rist-tabs { display: flex; gap: 2px; margin-bottom: 10px; }
        .rist-tab {
          flex: 1; padding: 6px; text-align: center; font-size: 11px;
          font-weight: 600; cursor: pointer; border-radius: 6px;
          background: rgba(255,255,255,0.05); border: none; color: #888; transition: 0.2s;
        }
        .rist-tab.active { background: rgba(201,168,52,0.2); color: #c9a834; }
        .rist-tab-content { display: none; }
        .rist-tab-content.active { display: block; }
        .rist-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
        .rist-stat {
          background: rgba(255,255,255,0.05); border-radius: 6px; padding: 8px; text-align: center;
        }
        .rist-stat-value { font-size: 18px; font-weight: 700; color: #c9a834; }
        .rist-stat-label { font-size: 10px; color: #888; text-transform: uppercase; }
      </style>

      <div class="rist-mini-icon">🤖</div>

      <div class="rist-header">
        <div class="rist-header-left">🤖 RIST Bot <small style="font-weight:400;opacity:0.7">v1.0.7</small></div>
        <div class="rist-header-actions">
          <button id="rist-minimize" title="Minimizar">−</button>
        </div>
      </div>

      <div class="rist-body">
        <div class="rist-status">
          <div style="display:flex; align-items:center;">
            <span class="rist-status-dot off" id="rist-dot"></span>
            <span id="rist-status-text">Desactivado</span>
          </div>
          <label class="rist-toggle">
            <input type="checkbox" id="rist-enabled">
            <span class="rist-toggle-slider"></span>
          </label>
        </div>

        <div class="rist-tabs">
          <button class="rist-tab active" data-tab="log">📋 Log</button>
          <button class="rist-tab" data-tab="config">⚙️ Config</button>
          <button class="rist-tab" data-tab="stats">📊 Stats</button>
        </div>

        <div class="rist-tab-content active" id="rist-tab-log">
          <div class="rist-log" id="rist-log">
            <div class="rist-log-entry" style="color:#666;">Esperando activación...</div>
          </div>
        </div>

        <div class="rist-tab-content" id="rist-tab-config">
          <div class="rist-section">
            <div class="rist-section-title">API Backend</div>
            <input class="rist-input" id="rist-api-url" placeholder="http://localhost:3051/api" value="">
          </div>
          <div class="rist-section">
            <div class="rist-section-title">JWT Token</div>
            <input class="rist-input" id="rist-token" type="password" placeholder="Pega tu token aquí" value="">
          </div>
          <div class="rist-section">
            <div class="rist-section-title">Modo</div>
            <select class="rist-select" id="rist-mode">
              <option value="active">Solo chat activo</option>
            </select>
          </div>
          <div class="rist-section">
            <div class="rist-section-title">Delay respuesta (seg)</div>
            <div style="display:flex; gap:6px;">
              <input class="rist-input" id="rist-min-delay" type="number" placeholder="Min" style="width:50%">
              <input class="rist-input" id="rist-max-delay" type="number" placeholder="Max" style="width:50%">
            </div>
          </div>
          <div style="display:flex; gap:6px; margin-top:4px;">
            <button class="rist-btn rist-btn-primary" id="rist-save-config" style="flex:1;">💾 Guardar</button>
            <button class="rist-btn rist-btn-danger" id="rist-clear-history" style="flex:1;">🗑️ Reiniciar</button>
          </div>
          <div style="margin-top:6px;">
            <button class="rist-btn" id="rist-diagnose" style="width:100%; background:#2c3e50; color:#ecf0f1;">🔍 Diagnóstico</button>
          </div>
        </div>

        <div class="rist-tab-content" id="rist-tab-stats">
          <div class="rist-stats">
            <div class="rist-stat">
              <div class="rist-stat-value" id="rist-stat-processed">0</div>
              <div class="rist-stat-label">Procesados</div>
            </div>
            <div class="rist-stat">
              <div class="rist-stat-value" id="rist-stat-sent">0</div>
              <div class="rist-stat-label">Enviados</div>
            </div>
            <div class="rist-stat">
              <div class="rist-stat-value" id="rist-stat-errors">0</div>
              <div class="rist-stat-label">Errores</div>
            </div>
            <div class="rist-stat">
              <div class="rist-stat-value" id="rist-stat-contacts">0</div>
              <div class="rist-stat-label">Contactos</div>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(panel);

    // ── Event Listeners ──
    document.getElementById('rist-minimize').addEventListener('click', () => panel.classList.toggle('minimized'));
    panel.addEventListener('click', (e) => { if (panel.classList.contains('minimized')) panel.classList.remove('minimized'); });

    document.getElementById('rist-enabled').addEventListener('change', (e) => {
      config.enabled = e.target.checked;
      saveConfig();
      if (config.enabled) {
        if (!config.token) {
          log('Configura el JWT Token primero', 'error');
          e.target.checked = false;
          config.enabled = false;
          return;
        }
        startMonitoring();
      } else {
        stopMonitoring();
      }
      updateStatusIndicator();
    });

    panel.querySelectorAll('.rist-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        panel.querySelectorAll('.rist-tab').forEach(t => t.classList.remove('active'));
        panel.querySelectorAll('.rist-tab-content').forEach(c => c.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById(`rist-tab-${tab.dataset.tab}`).classList.add('active');
      });
    });

    document.getElementById('rist-save-config').addEventListener('click', () => {
      config.apiUrl = document.getElementById('rist-api-url').value.trim() || DEFAULT_CONFIG.apiUrl;
      config.token = document.getElementById('rist-token').value.trim();
      config.mode = document.getElementById('rist-mode').value;
      config.minDelay = parseInt(document.getElementById('rist-min-delay').value) * 1000 || DEFAULT_CONFIG.minDelay;
      config.maxDelay = parseInt(document.getElementById('rist-max-delay').value) * 1000 || DEFAULT_CONFIG.maxDelay;
      saveConfig();
      log('Configuración guardada', 'success');
    });

    document.getElementById('rist-clear-history').addEventListener('click', () => {
      contactState.clear();
      log('Estado de contactos reiniciado', 'success');
    });

    document.getElementById('rist-diagnose').addEventListener('click', runDiagnostic);

    // Cargar valores
    document.getElementById('rist-api-url').value = config.apiUrl;
    document.getElementById('rist-token').value = config.token;
    document.getElementById('rist-mode').value = config.mode;
    document.getElementById('rist-min-delay').value = config.minDelay / 1000;
    document.getElementById('rist-max-delay').value = config.maxDelay / 1000;
    document.getElementById('rist-enabled').checked = config.enabled;

    makeDraggable(panel);
    return panel;
  }

  function updateStatusIndicator() {
    const dot = document.getElementById('rist-dot');
    const text = document.getElementById('rist-status-text');
    if (!dot || !text) return;

    dot.className = 'rist-status-dot';
    if (isProcessing) {
      dot.classList.add('processing');
      text.textContent = 'Procesando...';
    } else if (config.enabled) {
      dot.classList.add('active');
      text.textContent = 'Activo';
    } else {
      dot.classList.add('off');
      text.textContent = 'Desactivado';
    }

    const processed = logEntries.filter(e => e.type === 'recv').length;
    const sent = logEntries.filter(e => e.type === 'send').length;
    const errors = logEntries.filter(e => e.type === 'error').length;

    const statProc = document.getElementById('rist-stat-processed');
    const statSent = document.getElementById('rist-stat-sent');
    const statErr = document.getElementById('rist-stat-errors');
    const statContacts = document.getElementById('rist-stat-contacts');

    if (statProc) statProc.textContent = processed;
    if (statSent) statSent.textContent = sent;
    if (statErr) statErr.textContent = errors;
    if (statContacts) statContacts.textContent = contactState.size;
  }

  function updateLogPanel() {
    const logEl = document.getElementById('rist-log');
    if (!logEl) return;
    logEl.innerHTML = logEntries.slice(0, 20).map(e =>
      `<div class="rist-log-entry ${e.type}">
        <span class="rist-log-time">${e.timestamp}</span>
        ${e.prefix} ${e.msg}
      </div>`
    ).join('');
    updateStatusIndicator();
  }

  function makeDraggable(el) {
    const header = el.querySelector('.rist-header');
    let isDragging = false, startX, startY, startLeft, startTop;
    header.addEventListener('mousedown', (e) => {
      if (e.target.tagName === 'BUTTON') return;
      isDragging = true;
      startX = e.clientX; startY = e.clientY;
      const rect = el.getBoundingClientRect();
      startLeft = rect.left; startTop = rect.top;
      e.preventDefault();
    });
    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      el.style.left = `${startLeft + e.clientX - startX}px`;
      el.style.top = `${startTop + e.clientY - startY}px`;
      el.style.right = 'auto'; el.style.bottom = 'auto';
    });
    document.addEventListener('mouseup', () => { isDragging = false; });
  }

  /* ═══════════════════════════════════════════
     INICIALIZACIÓN
     ═══════════════════════════════════════════ */

  let panelCreated = false;

  function launchPanel(source) {
    if (panelCreated) return;
    panelCreated = true;
    console.log(`[RIST] ✅ Creando panel (vía: ${source})`);
    loadConfig();
    createPanel();
    if (config.enabled && config.token) startMonitoring();
    log(`RIST Bot v1.0.7 listo (${source})`, 'success');
  }

  function init() {
    console.log('[RIST] 🤖 RIST WhatsApp Bot v1.0.7 inicializando...');

    const waSelectors = [
      '#pane-side', '#app', 'div[data-testid="chat-list"]',
      'div[id="app"]', '#side', 'div[data-testid="default-user"]',
      'header[data-testid="chatlist-header"]',
      'div[aria-label*="Lista de chats"]', 'div[aria-label*="Chat list"]',
    ];

    let attempts = 0;
    const waitForWA = setInterval(() => {
      attempts++;
      for (const sel of waSelectors) {
        if (document.querySelector(sel)) {
          clearInterval(waitForWA);
          launchPanel(sel);
          return;
        }
      }
      if (attempts >= 15 && !panelCreated) {
        clearInterval(waitForWA);
        launchPanel('timeout-fallback');
      }
    }, 2000);

    setTimeout(() => { if (!panelCreated) launchPanel('fallback-10s'); }, 10000);
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(init, 500);
  } else {
    document.addEventListener('DOMContentLoaded', () => setTimeout(init, 500));
    window.addEventListener('load', () => { if (!panelCreated) init(); });
  }
})();
