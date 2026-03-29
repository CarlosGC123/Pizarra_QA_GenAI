import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import { AiEngineService } from '../ai-engine/ai-engine.service';
import { PlaywrightRunnerService } from '../playwright-runner/playwright-runner.service';
import { SessionsService } from '../sessions/sessions.service';
import { WsEventType, SessionEvent } from '../shared/types';

/**
 * QaGateway — WebSocket Gateway principal.
 *
 * Canal de comunicación en tiempo real entre la Pizarra (frontend)
 * y el motor de IA + Playwright Runner (backend).
 *
 * Eventos que recibe del cliente:
 *   - "instruction"  : el QA envía una instrucción en lenguaje natural.
 *   - "start_session": el QA inicia una nueva sesión de prueba.
 *   - "screenshot"   : solicita captura del estado actual del SUT.
 *
 * Eventos que emite al cliente:
 *   - WsEventType.INSTRUCTION_RECEIVED
 *   - WsEventType.ACTION_PARSED
 *   - WsEventType.ACTION_EXECUTING
 *   - WsEventType.ACTION_RESULT
 *   - WsEventType.SESSION_CREATED
 *   - WsEventType.SCREENSHOT
 *   - WsEventType.ERROR
 */
@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
})
export class QaGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(QaGateway.name);

  // Mapa socketId → sessionId
  private readonly socketSessionMap = new Map<string, string>();

  constructor(
    private readonly aiEngine: AiEngineService,
    private readonly playwrightRunner: PlaywrightRunnerService,
    private readonly sessions: SessionsService,
  ) {}

  // ──────────────────────────────────────────────
  // Ciclo de vida de conexiones
  // ──────────────────────────────────────────────

  handleConnection(client: Socket): void {
    this.logger.log(`Cliente conectado: ${client.id}`);
    client.emit(WsEventType.SESSION_CREATED, {
      message: '🟢 Conexión establecida con la Pizarra Interactiva QA',
      clientId: client.id,
    });
  }

  handleDisconnect(client: Socket): void {
    const sessionId = this.socketSessionMap.get(client.id);
    if (sessionId) {
      this.sessions.closeSession(sessionId);
      this.socketSessionMap.delete(client.id);
    }
    this.logger.log(`Cliente desconectado: ${client.id}`);
  }

  // ──────────────────────────────────────────────
  // Inicio de sesión
  // ──────────────────────────────────────────────

  @SubscribeMessage('start_session')
  async handleStartSession(
    @MessageBody() data: { sutUrl?: string },
    @ConnectedSocket() client: Socket,
  ): Promise<void> {
    const sutUrl = data?.sutUrl || (process.env.SUT_URL || 'http://localhost:4000');
    const session = this.sessions.createSession(sutUrl);
    this.socketSessionMap.set(client.id, session.id);

    this.logger.log(`Nueva sesión creada: ${session.id} → SUT: ${sutUrl}`);

    // Navegar al SUT automáticamente al iniciar sesión
    await this.playwrightRunner.executeAction({
      type: 'NAVIGATE' as any,
      url: sutUrl,
      description: `Navegar al SUT: ${sutUrl}`,
    });

    client.emit(WsEventType.SESSION_CREATED, {
      sessionId: session.id,
      sutUrl,
      message: `✅ Sesión iniciada. Navegando a ${sutUrl}`,
    });

    // Tomar screenshot inicial
    const screenshotResult = await this.playwrightRunner.executeAction({
      type: 'SCREENSHOT' as any,
      description: 'Captura inicial del SUT',
    });

    if (screenshotResult.screenshot) {
      client.emit(WsEventType.SCREENSHOT, {
        screenshot: screenshotResult.screenshot,
        message: '📸 Vista inicial del SUT',
      });
    }
  }

  // ──────────────────────────────────────────────
  // Procesamiento de instrucciones del QA
  // ──────────────────────────────────────────────

  @SubscribeMessage('instruction')
  async handleInstruction(
    @MessageBody() data: { instruction: string; sessionId?: string },
    @ConnectedSocket() client: Socket,
  ): Promise<void> {
    const { instruction } = data;

    if (!instruction || instruction.trim() === '') {
      client.emit(WsEventType.ERROR, { message: 'La instrucción no puede estar vacía.' });
      return;
    }

    const sessionId = this.socketSessionMap.get(client.id) || data.sessionId;

    this.logger.log(`[${sessionId}] Instrucción recibida: "${instruction}"`);

    // 1. Confirmar recepción al cliente
    client.emit(WsEventType.INSTRUCTION_RECEIVED, {
      instruction,
      timestamp: new Date().toISOString(),
    });

    try {
      // 2. Motor IA: interpretar la instrucción
      const parsedAction = await this.aiEngine.parseInstruction(instruction);

      client.emit(WsEventType.ACTION_PARSED, {
        parsedAction,
        message: `🤖 Acción interpretada: ${parsedAction.description}`,
      });

      // 3. Informar que se va a ejecutar
      client.emit(WsEventType.ACTION_EXECUTING, {
        message: `⚙️ Ejecutando: ${parsedAction.description}`,
      });

      // 4. Ejecutar con Playwright
      const result = await this.playwrightRunner.executeAction(parsedAction);

      // 5. Emitir resultado
      client.emit(WsEventType.ACTION_RESULT, {
        ...result,
        instruction,
      });

      // 6. Registrar en sesión
      if (sessionId) {
        const event: SessionEvent = {
          id: uuidv4(),
          timestamp: new Date(),
          instruction,
          parsedAction,
          result,
        };
        this.sessions.addEvent(sessionId, event);
      }

      // 7. Emitir screenshot si está disponible
      if (result.screenshot) {
        client.emit(WsEventType.SCREENSHOT, {
          screenshot: result.screenshot,
          message: `📸 Estado del SUT después de: ${parsedAction.description}`,
        });
      }
    } catch (error) {
      this.logger.error(`Error procesando instrucción: ${error.message}`);
      client.emit(WsEventType.ERROR, {
        message: `❌ Error: ${error.message}`,
        instruction,
      });
    }
  }

  // ──────────────────────────────────────────────
  // Screenshot bajo demanda
  // ──────────────────────────────────────────────

  @SubscribeMessage('screenshot')
  async handleScreenshot(@ConnectedSocket() client: Socket): Promise<void> {
    const result = await this.playwrightRunner.executeAction({
      type: 'SCREENSHOT' as any,
      description: 'Captura de pantalla bajo demanda',
    });

    client.emit(WsEventType.SCREENSHOT, {
      screenshot: result.screenshot,
      message: '📸 Captura de pantalla actual del SUT',
    });
  }
}
