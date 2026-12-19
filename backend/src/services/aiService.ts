import { env } from '../config/env.js';
import { getOwnerAnalytics } from './analyticsService.js';

export const askAssistant = async (restaurantId: string, question: string) => {
  if (!env.anthropicApiKey) {
    return {
      configured: false,
      answer: 'AI Assistant is not configured. Set ANTHROPIC_API_KEY in backend/.env to enable live insights.',
    };
  }

  const snapshot = await getOwnerAnalytics(restaurantId);
  const compactSnapshot = {
    kpis: snapshot.kpis,
    topItems: snapshot.topItems,
    tables: snapshot.tables.map((t) => ({ label: t.label, status: t.status, seats: t.seats })),
    lowStock: snapshot.lowStock.map((i) => ({ name: i.name, stock: i.stock, unit: i.unit, reorderLevel: i.reorderLevel })),
    todayReservations: snapshot.todayReservations.map((r) => ({
      guestName: r.guestName,
      partySize: r.partySize,
      dateTime: r.dateTime,
      status: r.status,
    })),
  };

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': env.anthropicApiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-3-5-sonnet-latest',
      max_tokens: 450,
      system:
        'You are DineFlow AI, a concise restaurant operations assistant. Answer ONLY using the live JSON snapshot provided. Be practical, direct, and never invent numbers.',
      messages: [
        {
          role: 'user',
          content: `Live restaurant snapshot:\n${JSON.stringify(compactSnapshot)}\n\nQuestion: ${question}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    return {
      configured: true,
      answer: 'Could not reach the AI service right now. Please check your API key and try again.',
    };
  }

  const data = (await response.json()) as { content?: { text?: string }[] };
  return {
    configured: true,
    answer: data.content?.[0]?.text ?? 'No response generated.',
  };
};
