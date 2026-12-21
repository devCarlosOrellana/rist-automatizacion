import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service';
import { AssistantService } from './assistant.service';

@WebSocketGateway({
  cors: {
    origin: '*', // En producción restringir a dominios específicos
  },
  namespace: '/assistant',
})
export class AssistantGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(AssistantGateway.name);

  // Mapa de socket.id → tenantId para saber a quién pertenece cada conexión
  private connections = new Map<string, { tenantId: string; sessionId: string }>();

  constructor(
    private prisma: PrismaService,
    private assistant: AssistantService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.token || client.handshake.query?.token;
      if (!token) {
        client.emit('error', { message: 'Token requerido' });
        client.disconnect();
        return;
      }

      // Validar token del tenant
      const tenant = await this.prisma.tenant.findUnique({
        where: { token: token as string },
      });

      if (!tenant || !tenant.active) {
        client.emit('error', { message: 'Token inválido o cuenta suspendida' });
        client.disconnect();
        return;
      }

      if (tenant.expiresAt && tenant.expiresAt < new Date()) {
        client.emit('error', { message: 'Suscripción expirada' });
        client.disconnect();
        return;
      }

      // Crear o actualizar sesión
      const sessionType = (client.handshake.query?.type as string) || 'extension';
      const session = await this.prisma.whatsAppSession.create({
        data: {
          tenantId: tenant.id,
          type: sessionType,
          status: 'connected',
          lastPing: new Date(),
          userAgent: client.handshake.headers['user-agent'] || null,
          ipAddress: client.handshake.address,
        },
      });

      this.connections.set(client.id, {
        tenantId: tenant.id,
        sessionId: session.id,
      });

      // Unir al room del tenant
      client.join(`tenant:${tenant.id}`);

      client.emit('authenticated', {
        tenantId: tenant.id,
        tenantName: tenant.name,
        sessionId: session.id,
      });

      this.logger.log(`🔌 [WS] Conectado: ${tenant.name} (${sessionType}) - ${client.id}`);
    } catch (error) {
      client.emit('error', { message: 'Error de autenticación' });
      client.disconnect();
    }
  }

  async handleDisconnect(client: Socket) {
    const conn = this.connections.get(client.id);
    if (conn) {
      await this.prisma.whatsAppSession.update({
        where: { id: conn.sessionId },
        data: { status: 'disconnected' },
      }).catch(() => {});

      this.connections.delete(client.id);
      this.logger.log(`🔌 [WS] Desconectado: ${client.id}`);
    }
  }

  // ─── Mensajes de la extensión al servidor ──────────

  @SubscribeMessage('ping')
  async handlePing(@ConnectedSocket() client: Socket) {
    const conn = this.connections.get(client.id);
    if (conn) {
      await this.prisma.whatsAppSession.update({
        where: { id: conn.sessionId },
        data: { lastPing: new Date() },
      }).catch(() => {});
    }
    return { event: 'pong', data: { time: new Date().toISOString() } };
  }

  @SubscribeMessage('new-message')
  async handleNewMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { contactName: string; message: string; isFromMe: boolean; contactPhone?: string },
  ) {
    const conn = this.connections.get(client.id);
    if (!conn) return;

    // Solo procesar mensajes entrantes (no los que yo envié)
    if (data.isFromMe) {
      this.logger.debug(`↩️ Mensaje propio ignorado: "${data.message.slice(0, 30)}..."`);
      return;
    }

    // Registrar evento de métrica
    await this.prisma.metricEvent.create({
      data: {
        tenantId: conn.tenantId,
        type: 'nuevo',
        contactName: data.contactName,
      },
    }).catch(() => {});

    this.logger.log(`📨 [${conn.tenantId}] Mensaje de ${data.contactName}: "${data.message.slice(0, 50)}..."`);

    // Procesar con la cadena de IA
    const result = await this.assistant.processMessage(conn.tenantId, {
      contactName: data.contactName,
      message: data.message,
      contactPhone: data.contactPhone,
    });

    if (result.success) {
      // Enviar la respuesta de IA de vuelta a la extensión para que la pegue en WhatsApp
      client.emit('ai-response', {
        contactName: data.contactName,
        response: result.response,
        provider: result.provider,
        model: result.model,
        latencyMs: result.latencyMs,
        // Nuevos campos
        mediaUrls: result.mediaUrls || [],
        tags: result.tags || {},
        matchedProduct: result.matchedProduct,
      });

      // Si hay media adjunta, enviar comandos de media separados
      if (result.mediaUrls && result.mediaUrls.length > 0) {
        this.logger.log(`📎 Enviando ${result.mediaUrls.length} archivos media a la extensión...`);
        for (const media of result.mediaUrls) {
          client.emit('send-media', {
            contactName: data.contactName,
            mediaUrl: media.url,
            mediaType: media.type,
            caption: media.caption,
            filename: media.filename,
          });
        }
      }

      this.logger.log(
        `✅ [${conn.tenantId}] Respuesta → ${data.contactName} (${result.provider}/${result.model}, ${result.latencyMs}ms)`,
      );
    } else {
      client.emit('ai-error', {
        contactName: data.contactName,
        error: result.error || 'Error desconocido en la cadena de IA',
        attempts: result.attempts,
      });

      this.logger.warn(
        `❌ [${conn.tenantId}] Error IA para ${data.contactName}: ${result.error}`,
      );
    }
  }

  @SubscribeMessage('contact-update')
  async handleContactUpdate(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { name: string; step?: string; status?: string; product?: string },
  ) {
    const conn = this.connections.get(client.id);
    if (!conn) return;

    this.logger.log(`👤 [contact-update] ${data.name}: step=${data.step}, status=${data.status}, product=${data.product}`);

    await this.prisma.contact.upsert({
      where: { tenantId_name: { tenantId: conn.tenantId, name: data.name } },
      create: {
        tenantId: conn.tenantId,
        name: data.name,
        step: data.step,
        status: data.status || 'new',
        product: data.product,
        lastIncoming: new Date(),
      },
      update: {
        ...(data.step ? { step: data.step } : {}),
        ...(data.status ? { status: data.status } : {}),
        ...(data.product ? { product: data.product } : {}),
        lastIncoming: new Date(),
      },
    }).catch(() => {});

    client.emit('contact-updated', { name: data.name, ok: true });
  }

  // ─── Enviar comandos del servidor a la extensión ───

  /** Enviar mensaje a un contacto (el brazo ejecuta en WhatsApp Web) */
  sendToExtension(tenantId: string, command: string, payload: any) {
    this.server.to(`tenant:${tenantId}`).emit(command, payload);
  }

  /** Enviar comando de escribir mensaje */
  sendMessage(tenantId: string, contactName: string, message: string) {
    this.sendToExtension(tenantId, 'send-message', { contactName, message });
  }

  /** Enviar comando de enviar media */
  sendMedia(tenantId: string, contactName: string, mediaUrl: string, caption?: string) {
    this.sendToExtension(tenantId, 'send-media', { contactName, mediaUrl, caption });
  }
}
