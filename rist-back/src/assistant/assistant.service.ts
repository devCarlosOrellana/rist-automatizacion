import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AiConfigService, ChatMessage } from '../ai-config/ai-config.service';
import { ProcessMessageDto } from './dto/process-message.dto';

// ─── Interfaces de resultado ────────────────────────────────

export interface MediaAttachment {
  url: string;
  type: string; // "image/jpeg", "audio/ogg", "video/mp4"
  caption?: string;
  filename: string;
}

export interface ParsedTags {
  step?: string;
  status?: string;
  product?: string;
  media?: string;
  appointment?: string;
}

export interface ProcessResult {
  success: boolean;
  response: string;
  provider: string;
  model: string;
  latencyMs: number;
  tokensUsed: number;
  attempts: number;
  error?: string;
  // Nuevos campos
  mediaUrls?: MediaAttachment[];
  tags?: ParsedTags;
  isOutsideHours?: boolean;
  matchedProduct?: string;
}

// Cuántos mensajes de historial enviar a la IA
const HISTORY_LIMIT = 20;

@Injectable()
export class AssistantService {
  private readonly logger = new Logger(AssistantService.name);

  constructor(
    private prisma: PrismaService,
    private aiConfig: AiConfigService,
  ) {}

  // ═══════════════════════════════════════════════════════════
  //  PUNTO DE ENTRADA PRINCIPAL
  // ═══════════════════════════════════════════════════════════

  async processMessage(
    tenantId: string,
    dto: ProcessMessageDto,
  ): Promise<ProcessResult> {
    const start = Date.now();

    this.logger.log(`\n${'═'.repeat(60)}`);
    this.logger.log(`📩 MENSAJE ENTRANTE`);
    this.logger.log(`   Tenant: ${tenantId}`);
    this.logger.log(`   Contacto: ${dto.contactName}`);
    this.logger.log(`   Teléfono: ${dto.contactPhone || '(no proporcionado)'}`);
    this.logger.log(`   Mensaje: "${dto.message}"`);
    this.logger.log(`   isFollowUp: ${dto.isFollowUp ? 'SÍ' : 'NO'}`);
    this.logger.log(`${'═'.repeat(60)}`);

    try {
      // ─── PASO 1: Upsert del contacto ───────────────────────
      this.logger.log(`\n👤 [PASO 1] Upsert de contacto...`);
      const contact = await this.upsertContact(tenantId, dto);
      this.logger.log(`   ✅ Contacto: id=${contact.id}, step=${contact.step}, status=${contact.status}, welcomed=${contact.welcomed}`);
      this.logger.log(`   📋 Producto interés: ${contact.product || '(ninguno)'}, Ciudad: ${contact.city || '(no definida)'}`);

      // ─── PASO 2: Recopilar contexto en paralelo ────────────
      this.logger.log(`\n📦 [PASO 2] Recopilando contexto del tenant...`);
      const ctx = await this.gatherContext(tenantId);
      this.logger.log(`   ✅ Reglas: ${ctx.rules.length}`);
      this.logger.log(`   ✅ Templates: ${ctx.templates.length}`);
      this.logger.log(`   ✅ Productos: ${ctx.products.length}`);
      this.logger.log(`   ✅ Promociones: ${ctx.promotions.length}`);
      this.logger.log(`   ✅ Horarios: ${ctx.hours.length}`);
      this.logger.log(`   ✅ Tenant: ${ctx.tenant?.name || 'N/A'}`);

      // ─── PASO 3: Cargar historial de conversación ──────────
      this.logger.log(`\n💬 [PASO 3] Cargando historial de conversación...`);
      const history = await this.loadConversationHistory(tenantId, dto.contactName);
      this.logger.log(`   ✅ Mensajes en historial: ${history.length}`);
      if (history.length > 0) {
        this.logger.log(`   📜 Último mensaje: [${history[history.length - 1].role}] "${history[history.length - 1].content.slice(0, 60)}..."`);
      }

      // ─── PASO 4: Validar horario de atención ───────────────
      this.logger.log(`\n🕐 [PASO 4] Validando horario de atención...`);
      const hoursCheck = this.checkBusinessHours(ctx.hours, ctx.rules);
      this.logger.log(`   📍 Día: ${hoursCheck.dayName}, Hora: ${hoursCheck.currentTime}`);
      this.logger.log(`   🏪 ¿Abierto?: ${hoursCheck.isOpen ? 'SÍ' : 'NO'}`);
      this.logger.log(`   📌 ¿Responder fuera horario?: ${hoursCheck.respondOutsideHours ? 'SÍ' : 'NO'}`);

      if (!hoursCheck.isOpen && !hoursCheck.respondOutsideHours) {
        this.logger.warn(`   ⏰ Fuera de horario — enviando mensaje fuera de horario`);
        const outOfHoursMsg = this.getOutOfHoursMessage(ctx.rules, ctx.hours, dto.contactName);

        // Guardar en historial
        await this.saveConversation(tenantId, dto.contactName, dto.message, outOfHoursMsg, 'system', 'hours-check');

        return {
          success: true,
          response: outOfHoursMsg,
          provider: 'system',
          model: 'hours-check',
          latencyMs: Date.now() - start,
          tokensUsed: 0,
          attempts: 0,
          isOutsideHours: true,
        };
      }

      // ─── PASO 5: Intentar match de producto sin IA ─────────
      this.logger.log(`\n🔍 [PASO 5] Intentando match de producto en el mensaje...`);
      const productMatch = this.matchProduct(dto.message, ctx.products);
      if (productMatch) {
        this.logger.log(`   ✅ Producto detectado: "${productMatch.name}" (slug: ${productMatch.slug})`);

        // Actualizar producto en contacto
        await this.prisma.contact.update({
          where: { id: contact.id },
          data: { product: productMatch.slug, adProduct: productMatch.slug },
        }).catch(() => {});
      } else {
        this.logger.log(`   ℹ️ No se detectó producto en el mensaje`);
      }

      // ─── PASO 6: Armar system prompt ───────────────────────
      this.logger.log(`\n📝 [PASO 6] Armando system prompt...`);
      let systemPrompt = this.buildSystemPrompt({
        tenantName: ctx.tenant?.name || 'Negocio',
        tenantPhone: ctx.tenant?.phone,
        contact: { ...contact, product: productMatch?.slug || contact.product },
        rules: ctx.rules,
        templates: ctx.templates,
        products: ctx.products,
        promotions: ctx.promotions,
        hours: ctx.hours,
      });

      // ── Anti-saludo en seguimientos ──
      if (dto.isFollowUp || history.length > 0) {
        systemPrompt += `\n\n⚠️ IMPORTANTE: Este es un mensaje de SEGUIMIENTO. El cliente ya fue saludado anteriormente en esta conversación. NO vuelvas a saludar con "¡Hola!" ni "👋". Ve directo al tema y responde de manera natural como en una conversación en curso.`;
        this.logger.log(`   🔄 Flag isFollowUp activado — instrucción anti-saludo añadida`);
      }

      this.logger.log(`   ✅ System prompt armado (${systemPrompt.length} chars)`);
      this.logger.log(`   📄 Preview: "${systemPrompt.slice(0, 200)}..."`);

      // ─── PASO 7: Llamar a la IA con historial ─────────────
      this.logger.log(`\n🤖 [PASO 7] Llamando a la cadena de IA...`);
      this.logger.log(`   📤 Enviando: system(${systemPrompt.length}c) + historial(${history.length} msgs) + user("${dto.message.slice(0, 60)}...")`);

      const result = await this.aiConfig.generateWithFallback(
        systemPrompt,
        dto.message,
        history,
      );

      // ─── PASO 8: Manejar respuesta o fallback ─────────────
      if (!result.success) {
        this.logger.warn(`\n⚠️ [PASO 8] IA falló — activando fallback`);
        this.logger.warn(`   Error: ${result.error}`);
        this.logger.warn(`   Intentos: ${result.attempts}`);

        // Intentar respuesta sin IA si hay producto detectado
        if (productMatch) {
          this.logger.log(`   🔄 Generando respuesta sin IA para producto: ${productMatch.name}`);
          const noAiResponse = await this.buildNoAiResponse(
            tenantId, dto.contactName, productMatch, ctx, contact,
          );

          if (noAiResponse.response) {
            await this.saveConversation(tenantId, dto.contactName, dto.message, noAiResponse.response, 'template', 'no-ai');
            return {
              success: true,
              response: noAiResponse.response,
              provider: 'template',
              model: 'no-ai',
              latencyMs: Date.now() - start,
              tokensUsed: 0,
              attempts: result.attempts,
              mediaUrls: noAiResponse.mediaUrls,
              matchedProduct: productMatch.slug,
            };
          }
        }

        // Fallback genérico
        const fallbackMsg = this.getFallbackMessage(ctx.rules, dto.contactName);
        this.logger.warn(`   📨 Usando mensaje fallback: "${fallbackMsg.slice(0, 80)}..."`);

        await this.saveConversation(tenantId, dto.contactName, dto.message, fallbackMsg, 'fallback', 'rule');

        // Registrar métrica de fallback
        await this.prisma.metricEvent.create({
          data: {
            tenantId,
            type: 'ia_fallback',
            contactName: dto.contactName,
            data: { error: result.error, attempts: result.attempts } as any,
          },
        }).catch(() => {});

        return {
          success: true,
          response: fallbackMsg,
          provider: 'fallback',
          model: 'rule',
          latencyMs: Date.now() - start,
          tokensUsed: 0,
          attempts: result.attempts,
        };
      }

      // ─── PASO 9: Parsear etiquetas de la respuesta IA ─────
      this.logger.log(`\n🏷️ [PASO 9] Parseando etiquetas de la respuesta IA...`);
      this.logger.log(`   📥 Respuesta IA cruda: "${result.response.slice(0, 200)}..."`);

      const { cleanResponse, tags } = this.parseTags(result.response);
      this.logger.log(`   🏷️ Tags encontrados: ${JSON.stringify(tags)}`);
      this.logger.log(`   📤 Respuesta limpia: "${cleanResponse.slice(0, 200)}..."`);

      // ─── PASO 10: Aplicar acciones de los tags ─────────────
      this.logger.log(`\n⚡ [PASO 10] Aplicando acciones de los tags...`);
      const mediaUrls = await this.applyTags(tenantId, contact.id, tags, ctx.products);

      if (mediaUrls.length > 0) {
        this.logger.log(`   📎 Media adjunta: ${mediaUrls.length} archivos`);
        mediaUrls.forEach((m) => this.logger.log(`     - ${m.type}: ${m.url} ${m.caption ? `(${m.caption})` : ''}`));
      }

      // ─── PASO 11: Guardar conversación ─────────────────────
      this.logger.log(`\n💾 [PASO 11] Guardando conversación en historial...`);
      await this.saveConversation(
        tenantId, dto.contactName, dto.message, cleanResponse,
        result.provider, result.model, { tags },
      );
      this.logger.log(`   ✅ Historial guardado`);

      // ─── PASO 12: Registrar métrica ────────────────────────
      await this.prisma.metricEvent.create({
        data: {
          tenantId,
          type: 'ia_respuesta',
          contactName: dto.contactName,
          product: tags.product || productMatch?.slug,
          data: {
            provider: result.provider,
            model: result.model,
            latencyMs: result.latencyMs,
            tokensUsed: result.tokensUsed,
            attempts: result.attempts,
            tags: tags as any,
          } as any,
        },
      }).catch(() => {});

      // ─── RESULTADO FINAL ───────────────────────────────────
      const totalMs = Date.now() - start;
      this.logger.log(`\n✅ RESULTADO FINAL`);
      this.logger.log(`   Provider: ${result.provider}/${result.model}`);
      this.logger.log(`   Latencia IA: ${result.latencyMs}ms | Total: ${totalMs}ms`);
      this.logger.log(`   Tokens: ${result.tokensUsed}`);
      this.logger.log(`   Respuesta: "${cleanResponse.slice(0, 100)}..."`);
      this.logger.log(`${'═'.repeat(60)}\n`);

      return {
        success: true,
        response: cleanResponse,
        provider: result.provider,
        model: result.model,
        latencyMs: totalMs,
        tokensUsed: result.tokensUsed,
        attempts: result.attempts,
        mediaUrls: mediaUrls.length > 0 ? mediaUrls : undefined,
        tags: Object.keys(tags).length > 0 ? tags : undefined,
        matchedProduct: tags.product || productMatch?.slug,
      };
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Error interno';
      this.logger.error(`\n❌ ERROR FATAL: ${errMsg}`);
      if (error instanceof Error && error.stack) {
        this.logger.error(error.stack);
      }
      return {
        success: false,
        response: '',
        provider: 'none',
        model: 'none',
        latencyMs: Date.now() - start,
        tokensUsed: 0,
        attempts: 0,
        error: errMsg,
      };
    }
  }

  // ═══════════════════════════════════════════════════════════
  //  UPSERT CONTACTO
  // ═══════════════════════════════════════════════════════════

  private async upsertContact(tenantId: string, dto: ProcessMessageDto) {
    return this.prisma.contact.upsert({
      where: {
        tenantId_name: { tenantId, name: dto.contactName },
      },
      create: {
        tenantId,
        name: dto.contactName,
        phone: dto.contactPhone,
        status: 'new',
        step: 'recepcion',
        lastIncoming: new Date(),
      },
      update: {
        lastIncoming: new Date(),
        ...(dto.contactPhone ? { phone: dto.contactPhone } : {}),
      },
    });
  }

  // ═══════════════════════════════════════════════════════════
  //  RECOPILAR CONTEXTO
  // ═══════════════════════════════════════════════════════════

  private async gatherContext(tenantId: string) {
    const [rules, templates, products, promotions, hours, tenant] =
      await Promise.all([
        this.prisma.rule.findMany({
          where: { tenantId, active: true },
          orderBy: { createdAt: 'asc' },
          select: { key: true, value: true },
        }),
        this.prisma.template.findMany({
          where: { tenantId, active: true },
          select: { step: true, product: true, content: true },
        }),
        this.prisma.product.findMany({
          where: { tenantId, active: true },
          include: {
            models: { where: { active: true }, orderBy: { order: 'asc' } },
            packages: {
              where: { active: true },
              include: {
                files: { orderBy: { order: 'asc' } },
              },
            },
          },
        }),
        this.prisma.promotion.findMany({
          where: {
            tenantId,
            active: true,
            OR: [{ endsAt: null }, { endsAt: { gte: new Date() } }],
          },
          select: { name: true, content: true },
        }),
        this.prisma.businessHours.findMany({
          where: { tenantId },
          select: { dayOfWeek: true, openTime: true, closeTime: true, location: true },
        }),
        this.prisma.tenant.findUnique({
          where: { id: tenantId },
          select: { name: true, phone: true },
        }),
      ]);

    return { rules, templates, products, promotions, hours, tenant };
  }

  // ═══════════════════════════════════════════════════════════
  //  HISTORIAL DE CONVERSACIÓN
  // ═══════════════════════════════════════════════════════════

  private async loadConversationHistory(
    tenantId: string,
    contactName: string,
  ): Promise<ChatMessage[]> {
    const messages = await this.prisma.conversationMessage.findMany({
      where: { tenantId, contactName },
      orderBy: { createdAt: 'desc' },
      take: HISTORY_LIMIT,
      select: { role: true, content: true },
    });

    // Viene en orden desc, invertir para cronológico
    return messages.reverse().map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));
  }

  private async saveConversation(
    tenantId: string,
    contactName: string,
    userMessage: string,
    assistantResponse: string,
    provider: string,
    model: string,
    metadata?: any,
  ) {
    await this.prisma.conversationMessage.createMany({
      data: [
        {
          tenantId,
          contactName,
          role: 'user',
          content: userMessage,
        },
        {
          tenantId,
          contactName,
          role: 'assistant',
          content: assistantResponse,
          provider,
          model,
          metadata: (metadata || undefined) as any,
        },
      ],
    }).catch((err) => {
      this.logger.error(`Error guardando conversación: ${err.message}`);
    });

    // Actualizar lastMessageAt del contacto
    await this.prisma.contact.update({
      where: { tenantId_name: { tenantId, name: contactName } },
      data: { lastMessageAt: new Date() },
    }).catch(() => {});
  }

  // ═══════════════════════════════════════════════════════════
  //  VALIDACIÓN DE HORARIO
  // ═══════════════════════════════════════════════════════════

  private checkBusinessHours(
    hours: { dayOfWeek: number; openTime: string | null; closeTime: string | null; location: string }[],
    rules: { key: string; value: string }[],
  ): { isOpen: boolean; dayName: string; currentTime: string; respondOutsideHours: boolean } {
    // Hora en Ecuador (UTC-5)
    const now = new Date();
    const ecuadorOffset = -5 * 60;
    const utcMs = now.getTime() + (now.getTimezoneOffset() * 60000);
    const ecuadorTime = new Date(utcMs + (ecuadorOffset * 60000));

    const dayOfWeek = ecuadorTime.getDay(); // 0=Dom, 1=Lun...
    const currentHour = ecuadorTime.getHours();
    const currentMinute = ecuadorTime.getMinutes();
    const currentTime = `${String(currentHour).padStart(2, '0')}:${String(currentMinute).padStart(2, '0')}`;

    const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const dayName = dayNames[dayOfWeek];

    // Buscar horario "General" primero, luego cualquiera
    let todayHours = hours.find(
      (h) => h.dayOfWeek === dayOfWeek && h.location.toLowerCase() === 'general',
    );
    if (!todayHours) {
      todayHours = hours.find((h) => h.dayOfWeek === dayOfWeek);
    }

    // Si no hay horarios configurados, asumir siempre abierto
    if (hours.length === 0) {
      return { isOpen: true, dayName, currentTime, respondOutsideHours: true };
    }

    // Si hoy no tiene horario → cerrado
    if (!todayHours || !todayHours.openTime || !todayHours.closeTime) {
      const respondRule = rules.find(
        (r) => r.key.toLowerCase() === 'responder_fuera_horario',
      );
      return {
        isOpen: false,
        dayName,
        currentTime,
        respondOutsideHours: respondRule?.value?.toLowerCase() === 'true',
      };
    }

    // Comparar hora actual vs horario
    const isOpen = currentTime >= todayHours.openTime && currentTime <= todayHours.closeTime;

    const respondRule = rules.find(
      (r) => r.key.toLowerCase() === 'responder_fuera_horario',
    );

    return {
      isOpen,
      dayName,
      currentTime,
      respondOutsideHours: respondRule?.value?.toLowerCase() === 'true',
    };
  }

  private getOutOfHoursMessage(
    rules: { key: string; value: string }[],
    hours: { dayOfWeek: number; openTime: string | null; closeTime: string | null }[],
    contactName: string,
  ): string {
    // Buscar regla personalizada de mensaje fuera de horario
    const customMsg = rules.find(
      (r) => r.key.toLowerCase() === 'mensaje_fuera_horario',
    );
    if (customMsg) {
      return customMsg.value.replace('{nombre}', contactName);
    }

    // Buscar el próximo horario de apertura
    const now = new Date();
    const ecuadorOffset = -5 * 60;
    const utcMs = now.getTime() + (now.getTimezoneOffset() * 60000);
    const ecuadorTime = new Date(utcMs + (ecuadorOffset * 60000));
    const today = ecuadorTime.getDay();

    // Buscar próximo día abierto
    for (let i = 1; i <= 7; i++) {
      const nextDay = (today + i) % 7;
      const nextHours = hours.find((h) => h.dayOfWeek === nextDay && h.openTime);
      if (nextHours) {
        const dayNames = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
        const dayName = i === 1 ? 'mañana' : `el ${dayNames[nextDay]}`;
        return `¡Hola ${contactName}! 👋 Gracias por escribirnos. En este momento estamos fuera de horario de atención. Te responderemos ${dayName} a partir de las ${nextHours.openTime}. ¡Gracias por tu paciencia!`;
      }
    }

    return `¡Hola ${contactName}! 👋 Gracias por escribirnos. En este momento estamos fuera de horario. Te responderemos en cuanto estemos disponibles.`;
  }

  // ═══════════════════════════════════════════════════════════
  //  MATCH DE PRODUCTO (SIN IA)
  // ═══════════════════════════════════════════════════════════

  private matchProduct(
    message: string,
    products: any[],
  ): { name: string; slug: string; product: any } | null {
    const msgLower = message.toLowerCase();

    // 1. Buscar código explícito: [slug] o [B01] etc.
    const codeMatch = msgLower.match(/\[([a-z0-9_-]+)\]/);
    if (codeMatch) {
      const code = codeMatch[1];
      const found = products.find(
        (p) => p.slug.toLowerCase() === code || p.name.toLowerCase() === code,
      );
      if (found) {
        this.logger.log(`   🎯 Match por código [${code}]: ${found.name}`);
        return { name: found.name, slug: found.slug, product: found };
      }
    }

    // 2. Buscar por nombre del producto en el texto
    for (const p of products) {
      const nameWords = p.name.toLowerCase().split(/\s+/);
      // Si tiene más de una palabra, buscar la frase completa
      if (nameWords.length > 1 && msgLower.includes(p.name.toLowerCase())) {
        this.logger.log(`   🎯 Match por nombre completo: "${p.name}"`);
        return { name: p.name, slug: p.slug, product: p };
      }
    }

    // 3. Buscar por palabra clave del producto (mínimo 4 letras para evitar falsos positivos)
    for (const p of products) {
      const keywords = p.name.toLowerCase().split(/\s+/).filter((w: string) => w.length >= 4);
      for (const kw of keywords) {
        if (msgLower.includes(kw)) {
          this.logger.log(`   🎯 Match por keyword "${kw}": ${p.name}`);
          return { name: p.name, slug: p.slug, product: p };
        }
      }
    }

    // 4. Buscar por slug en el mensaje
    for (const p of products) {
      if (msgLower.includes(p.slug.toLowerCase()) && p.slug.length >= 4) {
        this.logger.log(`   🎯 Match por slug "${p.slug}": ${p.name}`);
        return { name: p.name, slug: p.slug, product: p };
      }
    }

    return null;
  }

  // ═══════════════════════════════════════════════════════════
  //  RESPUESTA SIN IA (templates + producto)
  // ═══════════════════════════════════════════════════════════

  private async buildNoAiResponse(
    tenantId: string,
    contactName: string,
    productMatch: { name: string; slug: string; product: any },
    ctx: any,
    contact: any,
  ): Promise<{ response: string; mediaUrls: MediaAttachment[] }> {
    const product = productMatch.product;
    const parts: string[] = [];
    const mediaUrls: MediaAttachment[] = [];

    // 1. Buscar template de saludo si es nuevo
    if (!contact.welcomed || contact.step === 'recepcion') {
      const greetingTemplate = ctx.templates.find(
        (t: any) => t.step === 'greeting' && (!t.product || t.product === productMatch.slug),
      );
      if (greetingTemplate) {
        parts.push(
          greetingTemplate.content
            .replace('{nombre}', contactName)
            .replace('{producto}', productMatch.name),
        );
      } else {
        parts.push(`¡Hola ${contactName}! 👋 Gracias por tu interés en ${productMatch.name}.`);
      }
    }

    // 2. Detalles del producto
    if (product.description) {
      parts.push(`\n📋 *${product.name}*\n${product.description}`);
    }

    // 3. Modelos y precios
    if (product.models?.length > 0) {
      parts.push(`\n💰 *Modelos disponibles:*`);
      for (const m of product.models) {
        let line = `• ${m.name}: $${m.price}`;
        if (m.cashPrice) line += ` (efectivo: $${m.cashPrice})`;
        if (m.creditPrice) line += ` (crédito: $${m.creditPrice})`;
        if (m.stock > 0) line += ` ✅ En stock`;
        else line += ` ⏳ Consultar`;
        parts.push(line);
      }
    }

    // 4. Promociones que apliquen
    if (ctx.promotions.length > 0) {
      parts.push(`\n🎉 *Promociones activas:*`);
      for (const promo of ctx.promotions) {
        parts.push(`• ${promo.name}: ${promo.content}`);
      }
    }

    // 5. Buscar media del producto
    if (product.packages?.length > 0) {
      for (const pkg of product.packages) {
        for (const file of pkg.files || []) {
          mediaUrls.push({
            url: `/api/uploads/${tenantId}/${pkg.type}/${file.filename}`,
            type: file.mimeType,
            caption: file.caption || undefined,
            filename: file.filename,
          });
        }
      }
      if (mediaUrls.length > 0) {
        this.logger.log(`   📎 Media encontrada: ${mediaUrls.length} archivos para ${productMatch.name}`);
      }
    }

    // 6. Mensaje de cierre
    parts.push(`\n¿Te gustaría más información o agendar una visita? 😊`);

    // Actualizar contacto
    await this.prisma.contact.update({
      where: { tenantId_name: { tenantId, name: contactName } },
      data: {
        welcomed: true,
        step: 'investigacion',
        product: productMatch.slug,
      },
    }).catch(() => {});

    return {
      response: parts.join('\n'),
      mediaUrls,
    };
  }

  // ═══════════════════════════════════════════════════════════
  //  PARSEO DE ETIQUETAS IA
  // ═══════════════════════════════════════════════════════════

  /**
   * La IA puede incluir etiquetas en su respuesta:
   *   [STEP:investigacion]   → Cambiar paso del contacto
   *   [STATUS:hot]           → Cambiar estado del contacto
   *   [PRODUCT:triciclo]     → Asociar producto
   *   [MEDIA:triciclo]       → Adjuntar media del producto
   *   [APPOINTMENT:2026-12-15 10:00] → Crear cita
   */
  private parseTags(response: string): { cleanResponse: string; tags: ParsedTags } {
    const tags: ParsedTags = {};

    // Extraer cada tag
    const stepMatch = response.match(/\[STEP:([^\]]+)\]/i);
    if (stepMatch) tags.step = stepMatch[1].trim().toLowerCase();

    const statusMatch = response.match(/\[STATUS:([^\]]+)\]/i);
    if (statusMatch) tags.status = statusMatch[1].trim().toLowerCase();

    const productMatch = response.match(/\[PRODUCT:([^\]]+)\]/i);
    if (productMatch) tags.product = productMatch[1].trim().toLowerCase();

    const mediaMatch = response.match(/\[MEDIA:([^\]]+)\]/i);
    if (mediaMatch) tags.media = mediaMatch[1].trim().toLowerCase();

    const appointmentMatch = response.match(/\[APPOINTMENT:([^\]]+)\]/i);
    if (appointmentMatch) tags.appointment = appointmentMatch[1].trim();

    // Limpiar todos los tags de la respuesta
    const cleanResponse = response
      .replace(/\[STEP:[^\]]+\]/gi, '')
      .replace(/\[STATUS:[^\]]+\]/gi, '')
      .replace(/\[PRODUCT:[^\]]+\]/gi, '')
      .replace(/\[MEDIA:[^\]]+\]/gi, '')
      .replace(/\[APPOINTMENT:[^\]]+\]/gi, '')
      .replace(/\n{3,}/g, '\n\n') // Limpiar saltos de línea extra
      .trim();

    return { cleanResponse, tags };
  }

  // ═══════════════════════════════════════════════════════════
  //  APLICAR ACCIONES DE TAGS
  // ═══════════════════════════════════════════════════════════

  private async applyTags(
    tenantId: string,
    contactId: string,
    tags: ParsedTags,
    products: any[],
  ): Promise<MediaAttachment[]> {
    const mediaUrls: MediaAttachment[] = [];
    const updateData: any = {};

    // Actualizar paso
    if (tags.step) {
      updateData.step = tags.step;
      this.logger.log(`   📌 Actualizando step → ${tags.step}`);
    }

    // Actualizar estado
    if (tags.status) {
      updateData.status = tags.status;
      this.logger.log(`   📌 Actualizando status → ${tags.status}`);

      // Si el estado es "hot" o "pendiente_contactarse", registrar métrica
      if (['hot', 'pendiente_contactarse'].includes(tags.status)) {
        await this.prisma.metricEvent.create({
          data: {
            tenantId,
            type: tags.status === 'hot' ? 'caliente' : 'pendiente',
            contactName: (await this.prisma.contact.findUnique({
              where: { id: contactId },
              select: { name: true },
            }))?.name,
            product: tags.product,
          },
        }).catch(() => {});
      }
    }

    // Actualizar producto
    if (tags.product) {
      updateData.product = tags.product;
      this.logger.log(`   📌 Actualizando product → ${tags.product}`);
    }

    // Aplicar updates al contacto
    if (Object.keys(updateData).length > 0) {
      await this.prisma.contact.update({
        where: { id: contactId },
        data: updateData,
      }).catch((err) => {
        this.logger.error(`   ❌ Error actualizando contacto: ${err.message}`);
      });
    }

    // Buscar media si se pidió
    if (tags.media) {
      const product = products.find(
        (p) => p.slug.toLowerCase() === tags.media || p.name.toLowerCase() === tags.media,
      );

      if (product?.packages?.length > 0) {
        for (const pkg of product.packages) {
          for (const file of pkg.files || []) {
            mediaUrls.push({
              url: `/api/uploads/${tenantId}/${pkg.type}/${file.filename}`,
              type: file.mimeType,
              caption: file.caption || undefined,
              filename: file.filename,
            });
          }
        }
        this.logger.log(`   📎 Media encontrada para [MEDIA:${tags.media}]: ${mediaUrls.length} archivos`);
      } else {
        this.logger.warn(`   ⚠️ No se encontró media para [MEDIA:${tags.media}]`);
      }
    }

    // Crear cita si se pidió
    if (tags.appointment) {
      try {
        const appointmentDate = new Date(tags.appointment);
        if (!isNaN(appointmentDate.getTime())) {
          const contact = await this.prisma.contact.findUnique({
            where: { id: contactId },
            select: { name: true, city: true, product: true },
          });

          await this.prisma.appointment.create({
            data: {
              tenantId,
              contactId,
              contactName: contact?.name || 'Desconocido',
              date: appointmentDate,
              location: contact?.city,
              product: tags.product || contact?.product,
              status: 'scheduled',
            },
          });

          this.logger.log(`   📅 Cita creada: ${tags.appointment} para contacto ${contactId}`);

          // Registrar métrica
          await this.prisma.metricEvent.create({
            data: {
              tenantId,
              type: 'cita',
              contactName: contact?.name,
              product: tags.product || contact?.product,
              data: { date: tags.appointment } as any,
            },
          }).catch(() => {});
        } else {
          this.logger.warn(`   ⚠️ Fecha de cita inválida: ${tags.appointment}`);
        }
      } catch (err) {
        this.logger.error(`   ❌ Error creando cita: ${err}`);
      }
    }

    return mediaUrls;
  }

  // ═══════════════════════════════════════════════════════════
  //  MENSAJE FALLBACK
  // ═══════════════════════════════════════════════════════════

  private getFallbackMessage(
    rules: { key: string; value: string }[],
    contactName: string,
  ): string {
    const fallbackRule = rules.find(
      (r) => r.key.toLowerCase() === 'mensaje_fallback',
    );
    return (
      fallbackRule?.value?.replace('{nombre}', contactName) ||
      `¡Hola ${contactName}! 👋 Gracias por escribirnos. En este momento no podemos procesar tu mensaje automáticamente. Un asesor te responderá pronto.`
    );
  }

  // ═══════════════════════════════════════════════════════════
  //  SYSTEM PROMPT BUILDER
  // ═══════════════════════════════════════════════════════════

  private buildSystemPrompt(ctx: {
    tenantName: string;
    tenantPhone?: string | null;
    contact: any;
    rules: { key: string; value: string }[];
    templates: { step: string; product: string | null; content: string }[];
    products: any[];
    promotions: { name: string; content: string }[];
    hours: { dayOfWeek: number; openTime: string | null; closeTime: string | null }[];
  }): string {
    const parts: string[] = [];

    // ─── Identidad ───
    parts.push(
      `Eres el asistente de ventas de "${ctx.tenantName}". Responde por WhatsApp de manera amable, profesional y concisa.`,
    );

    if (ctx.tenantPhone) {
      parts.push(`Número del negocio: ${ctx.tenantPhone}`);
    }

    // ─── Contexto del contacto ───
    parts.push(`\n--- CONTACTO ACTUAL ---`);
    parts.push(`Nombre: ${ctx.contact.name}`);
    if (ctx.contact.step) parts.push(`Etapa de venta: ${ctx.contact.step}`);
    if (ctx.contact.status) parts.push(`Estado: ${ctx.contact.status}`);
    if (ctx.contact.product)
      parts.push(`Producto de interés: ${ctx.contact.product}`);
    if (ctx.contact.city) parts.push(`Ciudad: ${ctx.contact.city}`);
    if (ctx.contact.phone) parts.push(`Teléfono: ${ctx.contact.phone}`);
    parts.push(`Ya bienvenido: ${ctx.contact.welcomed ? 'Sí' : 'No'}`);

    // ─── Reglas del negocio ───
    if (ctx.rules.length > 0) {
      parts.push(`\n--- REGLAS DEL NEGOCIO ---`);
      for (const r of ctx.rules) {
        parts.push(`• ${r.key}: ${r.value}`);
      }
    }

    // ─── Productos disponibles ───
    if (ctx.products.length > 0) {
      parts.push(`\n--- PRODUCTOS DISPONIBLES ---`);
      for (const p of ctx.products) {
        let line = `• ${p.name} [slug: ${p.slug}]`;
        if (p.description) line += ` — ${p.description}`;
        parts.push(line);
        if (p.models?.length > 0) {
          for (const m of p.models) {
            let modelLine = `  - ${m.name}: $${m.price}`;
            if (m.cashPrice) modelLine += ` (efectivo: $${m.cashPrice})`;
            if (m.creditPrice) modelLine += ` (crédito: $${m.creditPrice})`;
            if (m.stock !== null && m.stock !== undefined)
              modelLine += ` (stock: ${m.stock})`;
            parts.push(modelLine);
          }
        }
      }
    }

    // ─── Promociones activas ───
    if (ctx.promotions.length > 0) {
      parts.push(`\n--- PROMOCIONES ACTIVAS ---`);
      for (const p of ctx.promotions) {
        parts.push(`• ${p.name}: ${p.content}`);
      }
    }

    // ─── Horarios ───
    if (ctx.hours.length > 0) {
      const dayNames = [
        'Domingo', 'Lunes', 'Martes', 'Miércoles',
        'Jueves', 'Viernes', 'Sábado',
      ];
      parts.push(`\n--- HORARIOS DE ATENCIÓN ---`);
      for (const h of ctx.hours) {
        if (h.openTime && h.closeTime) {
          parts.push(`• ${dayNames[h.dayOfWeek]}: ${h.openTime} - ${h.closeTime}`);
        } else {
          parts.push(`• ${dayNames[h.dayOfWeek]}: Cerrado`);
        }
      }
    }

    // ─── Templates disponibles ───
    if (ctx.templates.length > 0) {
      parts.push(`\n--- PLANTILLAS DE RESPUESTA ---`);
      parts.push(
        `Usa estas plantillas como base cuando correspondan, pero adapta el mensaje al contexto:`,
      );
      for (const t of ctx.templates) {
        const label = t.product ? `${t.step}/${t.product}` : t.step;
        parts.push(`[${label}]: ${t.content}`);
      }
    }

    // ─── Instrucciones finales con soporte de tags ───
    parts.push(`\n--- INSTRUCCIONES ---`);
    parts.push(`1. Responde SOLO el mensaje para el cliente, nada más.`);
    parts.push(`2. No uses markdown ni formato especial — es WhatsApp.`);
    parts.push(`3. Sé breve (máximo 3-4 líneas) a menos que necesites explicar algo técnico.`);
    parts.push(`4. Usa emojis moderadamente para ser amigable.`);
    parts.push(`5. NUNCA inventes precios, promociones o stock que no estén en el contexto.`);
    parts.push(`6. Si no tienes la información, dile al cliente que verificarás con el equipo.`);
    parts.push(`7. Sigue el Método RIST: Recepción → Investigación → Solución → Transferencia.`);
    parts.push(`8. Si el contacto ya fue bienvenido (welcomed: Sí), NO lo saludes de nuevo.`);

    parts.push(`\n--- ETIQUETAS OPCIONALES ---`);
    parts.push(`Puedes incluir estas etiquetas ANTES de tu respuesta para automatizar acciones:`);
    parts.push(`• [STEP:recepcion|investigacion|solucion|transferencia] — Cambiar la etapa del contacto`);
    parts.push(`• [STATUS:new|attending|hot|closed|pendiente_contactarse] — Cambiar el estado`);
    parts.push(`• [PRODUCT:slug_del_producto] — Asociar un producto al contacto`);
    parts.push(`• [MEDIA:slug_del_producto] — Adjuntar fotos/videos/audios del producto`);
    parts.push(`• [APPOINTMENT:YYYY-MM-DD HH:mm] — Crear una cita automáticamente`);
    parts.push(`Ejemplo: [STEP:investigacion][PRODUCT:triciclo][MEDIA:triciclo] ¡Hola Juan! Aquí te envío la información del triciclo...`);
    parts.push(`IMPORTANTE: Las etiquetas se eliminarán automáticamente antes de enviar al cliente.`);

    return parts.join('\n');
  }
}
