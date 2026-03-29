import { Injectable } from '@nestjs/common';
import { SessionsService } from '../sessions/sessions.service';
import { AiEngineService } from '../ai-engine/ai-engine.service';
import { QASession, SessionEvent } from '../shared/types';

export interface SessionReport {
  sessionId: string;
  createdAt: Date;
  sutUrl: string;
  totalActions: number;
  passedAssertions: number;
  failedAssertions: number;
  successRate: number;
  events: ReportEvent[];
  aiSummary?: string;
}

export interface ReportEvent {
  id: string;
  timestamp: Date;
  instruction: string;
  actionType: string;
  description: string;
  success: boolean;
  assertionPassed?: boolean;
  elementText?: string;
  errorMessage?: string;
  executionTimeMs: number;
}

@Injectable()
export class ReportsService {
  constructor(
    private readonly sessions: SessionsService,
    private readonly aiEngine: AiEngineService,
  ) {}

  async generateReport(sessionId: string, withAiSummary = true): Promise<SessionReport | null> {
    const session = this.sessions.getSession(sessionId);
    if (!session) return null;

    const events = this.mapEvents(session.history);
    const assertions = events.filter((e) => e.assertionPassed !== undefined);
    const passedAssertions = assertions.filter((e) => e.assertionPassed).length;
    const failedAssertions = assertions.filter((e) => !e.assertionPassed).length;

    const report: SessionReport = {
      sessionId: session.id,
      createdAt: session.createdAt,
      sutUrl: session.sutUrl,
      totalActions: events.length,
      passedAssertions,
      failedAssertions,
      successRate:
        assertions.length > 0
          ? Math.round((passedAssertions / assertions.length) * 100)
          : 100,
      events,
    };

    if (withAiSummary) {
      const historyText = session.history
        .map(
          (e) =>
            `- Instrucción: "${e.instruction}" | Acción: ${e.parsedAction.type} | ` +
            `Resultado: ${e.result.success ? '✅ Exitoso' : '❌ Fallido'} | ` +
            (e.result.errorMessage ? `Error: ${e.result.errorMessage}` : ''),
        )
        .join('\n');

      report.aiSummary = await this.aiEngine.generateSessionSummary(historyText);
    }

    return report;
  }

  getAllReports(): { sessionId: string; status: string; totalActions: number }[] {
    return this.sessions.getAllSessions().map((s) => ({
      sessionId: s.id,
      status: s.status,
      totalActions: s.history.length,
    }));
  }

  private mapEvents(history: SessionEvent[]): ReportEvent[] {
    return history.map((e) => ({
      id: e.id,
      timestamp: e.timestamp,
      instruction: e.instruction,
      actionType: e.parsedAction.type,
      description: e.parsedAction.description,
      success: e.result.success,
      assertionPassed: e.result.assertionPassed,
      elementText: e.result.elementText,
      errorMessage: e.result.errorMessage,
      executionTimeMs: e.result.executionTimeMs,
    }));
  }
}
