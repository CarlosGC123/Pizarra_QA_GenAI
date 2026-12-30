import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { QASession, SessionEvent } from '../shared/types';

@Injectable()
export class SessionsService {
  private readonly sessions = new Map<string, QASession>();

  /**
   * Crea una nueva sesión de trabajo para un QA.
   */
  createSession(sutUrl: string): QASession {
    const session: QASession = {
      id: uuidv4(),
      createdAt: new Date(),
      sutUrl,
      history: [],
      status: 'active',
    };
    this.sessions.set(session.id, session);
    return session;
  }

  /**
   * Obtiene una sesión por su ID.
   */
  getSession(sessionId: string): QASession | undefined {
    return this.sessions.get(sessionId);
  }

  /**
   * Registra un evento en el historial de la sesión.
   */
  addEvent(sessionId: string, event: SessionEvent): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.history.push(event);
    }
  }

  /**
   * Retorna todas las sesiones activas.
   */
  getAllSessions(): QASession[] {
    return Array.from(this.sessions.values());
  }

  /**
   * Cierra una sesión.
   */
  closeSession(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.status = 'closed';
    }
  }
}
