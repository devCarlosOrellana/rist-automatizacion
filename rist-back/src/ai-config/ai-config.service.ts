import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import axios from 'axios';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAiConfigDto } from './dto/create-ai-config.dto';
import { UpdateAiConfigDto } from './dto/update-ai-config.dto';

/* ─── Endpoints por proveedor (OpenAI-compatible excepto Gemini) ─── */

const PROVIDER_ENDPOINTS: Record<string, string> = {
  groq: 'https://api.groq.com/openai/v1/chat/completions',
  cerebras: 'https://api.cerebras.ai/v1/chat/completions',
  openrouter: 'https://openrouter.ai/api/v1/chat/completions',
};

/** Formato de mensaje para la API de IA */
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

@Injectable()
export class AiConfigService {
  private readonly logger = new Logger(AiConfigService.name);

  constructor(private prisma: PrismaService) { }

  // ─── Listar configs del admin ─────────────────────────────────
  async findAll(tenantId: string) {
    return this.prisma.aiConfig.findMany({
      where: { tenantId },
      orderBy: { priority: 'asc' },
      select: {
        id: true,
        tenantId: true,
        provider: true,
        model: true,
        priority: true,
        active: true,
        maxTokens: true,
        temperature: true,
        systemPrompt: true,
        // No devolver apiKey en listado
      },
    });
  }

  async findOne(tenantId: string, id: string) {
    const c = await this.prisma.aiConfig.findFirst({ where: { id, tenantId } });
    if (!c) throw new NotFoundException('Config IA no encontrada');
    return c;
  }

  /**
   * Cadena global de IAs activas (para cualquier tenant).
   * Busca TODAS las configs activas del sistema ordenadas por prioridad.
   * No expone apiKey — solo info pública para saber qué IAs hay disponibles.
   */
  async getChain() {
    return this.prisma.aiConfig.findMany({
      where: { active: true },
      orderBy: { priority: 'asc' },
      select: {
        id: true,
        provider: true,
        model: true,
        priority: true,
        active: true,
        maxTokens: true,
        temperature: true,
        // Sin apiKey ni systemPrompt — datos sensibles
      },
    });
  }

  /**
   * Cadena completa con apiKey (uso interno del backend para generar respuestas).
   * NUNCA exponer por API — solo para el motor de IA.
   */
  async getChainWithKeys() {
    return this.prisma.aiConfig.findMany({
      where: { active: true },
      orderBy: { priority: 'asc' },
    });
  }

  async create(tenantId: string, dto: CreateAiConfigDto) {
    return this.prisma.aiConfig.create({ data: { ...dto, tenantId } });
  }

  async update(tenantId: string, id: string, dto: UpdateAiConfigDto) {
    await this.findOne(tenantId, id);
    return this.prisma.aiConfig.update({ where: { id }, data: dto });
  }

  async remove(tenantId: string, id: string) {
    await this.findOne(tenantId, id);
    return this.prisma.aiConfig.delete({ where: { id } });
  }

  /** Probar la conexión con un proveedor enviando un mensaje de prueba */
  async testConnection(tenantId: string, id: string, message?: string) {
    const config = await this.findOne(tenantId, id);
    const testMessage = message || 'Hola, soy un mensaje de prueba. Responde en una línea corta.';
    const systemPrompt = config.systemPrompt || 'Eres un asistente de ventas amable.';

    try {
      if (config.provider === 'gemini') {
        return await this.callGemini(config, [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: testMessage },
        ]);
      }

      const endpoint = PROVIDER_ENDPOINTS[config.provider];
      if (!endpoint) {
        throw new BadRequestException(`Proveedor "${config.provider}" no soportado para pruebas`);
      }

      return await this.callOpenAICompatible(endpoint, config, [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: testMessage },
      ]);
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      const msg = error instanceof Error ? error.message : 'Error desconocido';
      return {
        success: false,
        provider: config.provider,
        model: config.model,
        error: msg,
        latencyMs: 0,
      };
    }
  }

  /**
   * Generar respuesta con fallback automático por la cadena de IAs.
   * Ahora acepta conversationHistory para mantener fluidez.
   *
   * @param systemPrompt  - System prompt con todo el contexto
   * @param userMessage   - Último mensaje del usuario
   * @param conversationHistory - Historial previo [{role, content}] (opcional)
   */
  async generateWithFallback(
    systemPrompt: string,
    userMessage: string,
    conversationHistory: ChatMessage[] = [],
  ): Promise<{
    success: boolean;
    provider: string;
    model: string;
    response: string;
    tokensUsed: number;
    latencyMs: number;
    attempts: number;
    error?: string;
  }> {
    const chain = await this.getChainWithKeys();

    if (!chain.length) {
      return {
        success: false,
        provider: 'none',
        model: 'none',
        response: '',
        tokensUsed: 0,
        latencyMs: 0,
        attempts: 0,
        error: 'No hay proveedores de IA configurados o activos',
      };
    }

    // Armar el array de mensajes: system + historial + mensaje actual
    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory,
      { role: 'user', content: userMessage },
    ];

    this.logger.log(
      `🤖 [IA] Enviando ${messages.length} mensajes (system:1 + historial:${conversationHistory.length} + user:1) a cadena de ${chain.length} proveedores`,
    );

    let lastError = '';

    for (let i = 0; i < chain.length; i++) {
      const config = chain[i];
      this.logger.log(
        `🤖 [IA] Intento ${i + 1}/${chain.length}: ${config.provider}/${config.model || 'default'}`,
      );

      try {
        let result: any;

        if (config.provider === 'gemini') {
          result = await this.callGemini(config, messages);
        } else {
          const endpoint = PROVIDER_ENDPOINTS[config.provider];
          if (!endpoint) {
            this.logger.warn(`🤖 [IA] Proveedor ${config.provider} sin endpoint, saltando`);
            continue;
          }
          result = await this.callOpenAICompatible(endpoint, config, messages);
        }

        if (result.success) {
          this.logger.log(
            `✅ [IA] Respuesta exitosa de ${config.provider}/${config.model} en ${result.latencyMs}ms (${result.tokensUsed} tokens)`,
          );
          return {
            ...result,
            attempts: i + 1,
          };
        }

        lastError = result.error || 'Respuesta vacía';
        this.logger.warn(`⚠️ [IA] ${config.provider} falló: ${lastError}`);
      } catch (error) {
        lastError = error instanceof Error ? error.message : 'Error desconocido';
        this.logger.error(`❌ [IA] ${config.provider} error: ${lastError}`);
      }
    }

    return {
      success: false,
      provider: chain[chain.length - 1].provider,
      model: chain[chain.length - 1].model || '',
      response: '',
      tokensUsed: 0,
      latencyMs: 0,
      attempts: chain.length,
      error: `Todos los proveedores fallaron. Último error: ${lastError}`,
    };
  }

  /** Llamada a proveedor OpenAI-compatible (Groq, Cerebras, OpenRouter) */
  /** Llamada a proveedor OpenAI-compatible (Groq, Cerebras, OpenRouter) */
  private async callOpenAICompatible(
    endpoint: string,
    config: any,
    messages: ChatMessage[],
  ) {
    const start = Date.now();
    const { data, status } = await axios.post(
      endpoint,
      {
        model: config.model || 'llama-3.3-70b-versatile',
        messages,
        max_tokens: config.maxTokens || 500,
        temperature: config.temperature ?? 0.7,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`,
        },
        timeout: 30000,
        validateStatus: () => true,
      },
    );
    const latencyMs = Date.now() - start;

    if (status >= 400) {
      return {
        success: false,
        provider: config.provider,
        model: config.model,
        error: `HTTP ${status}: ${JSON.stringify(data).slice(0, 300)}`,
        latencyMs,
      };
    }

    // ── Extraer contenido manejando múltiples formatos ──
    const rawMessage = data.choices?.[0]?.message;
    const rawContent = rawMessage?.content;

    this.logger.log(`   📦 [IA] Response keys: ${JSON.stringify(Object.keys(rawMessage || {}))}`);
    this.logger.log(`   📦 [IA] Content type: ${typeof rawContent}`);
    this.logger.log(`   📦 [IA] Content preview: ${JSON.stringify(rawContent)?.substring(0, 300)}`);

    let content = '';

    if (typeof rawContent === 'string' && rawContent.length > 0) {
      // Formato estándar: content es un string
      content = rawContent;
    } else if (Array.isArray(rawContent)) {
      // Algunos modelos devuelven content como array de partes
      content = rawContent
        .map((part: any) => part.text || part.content || (typeof part === 'string' ? part : ''))
        .join('');
    } else if (rawMessage?.reasoning_content) {
      // Modelos de razonamiento ponen el texto aquí
      content = rawMessage.reasoning_content;
    } else if (rawMessage?.refusal) {
      // El modelo rechazó la petición
      content = `[Modelo rechazó]: ${rawMessage.refusal}`;
    } else if (data.choices?.[0]?.text) {
      // Formato legacy de completions
      content = data.choices[0].text;
    }

    if (!content) {
      this.logger.warn(`   ⚠️ [IA] No se pudo extraer contenido. Raw message completo:`);
      this.logger.warn(`   ${JSON.stringify(rawMessage)?.substring(0, 500)}`);
    } else {
      this.logger.log(`   ✅ [IA] Contenido extraído: ${content.length} chars`);
    }

    return {
      success: true,
      provider: config.provider,
      model: config.model,
      response: content,
      tokensUsed: data.usage?.total_tokens || 0,
      latencyMs,
    };
  }

  /** Llamada a Google Gemini (API diferente) — ahora con soporte multi-turn */
  private async callGemini(config: any, messages: ChatMessage[]) {
    const model = config.model || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${config.apiKey}`;
    const start = Date.now();

    // Separar system prompt del resto
    const systemMsg = messages.find((m) => m.role === 'system');
    const chatMessages = messages.filter((m) => m.role !== 'system');

    // Convertir al formato Gemini: role "user" | "model"
    const contents = chatMessages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const body: any = {
      contents,
      generationConfig: {
        maxOutputTokens: config.maxTokens || 500,
        temperature: config.temperature ?? 0.7,
      },
    };

    if (systemMsg) {
      body.systemInstruction = { parts: [{ text: systemMsg.content }] };
    }

    const { data, status } = await axios.post(url, body, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 30000,
      validateStatus: () => true,
    });
    const latencyMs = Date.now() - start;

    if (status >= 400) {
      return {
        success: false,
        provider: 'gemini',
        model,
        error: `HTTP ${status}: ${JSON.stringify(data).slice(0, 300)}`,
        latencyMs,
      };
    }

    return {
      success: true,
      provider: 'gemini',
      model,
      response: data.candidates?.[0]?.content?.parts?.[0]?.text || '',
      tokensUsed: data.usageMetadata?.totalTokenCount || 0,
      latencyMs,
    };
  }
}
