import { NextRequest } from "next/server";

export const runtime = "nodejs";

const allowedModels = new Set([
  "openai/gpt-4.1-mini",
  "anthropic/claude-3.7-sonnet",
  "google/gemini-2.5-flash",
  "deepseek/deepseek-chat-v3-0324",
  "qwen/qwen3-235b-a22b"
]);

export async function POST(request: NextRequest) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "Сервер пока не настроен: добавьте OPENROUTER_API_KEY в переменные окружения Vercel." },
      { status: 503 }
    );
  }

  let body: { messages?: Array<{ role: "user" | "assistant" | "system"; content: string }>; model?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Некорректный запрос." }, { status: 400 });
  }

  const messages = body.messages;
  const model = body.model || "openai/gpt-4.1-mini";
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 40) {
    return Response.json({ error: "Проверьте историю сообщений (не более 40 сообщений)." }, { status: 400 });
  }
  if (!allowedModels.has(model)) {
    return Response.json({ error: "Эта модель пока не разрешена." }, { status: 400 });
  }
  if (messages.some((m) => !m || !["user", "assistant"].includes(m.role) || typeof m.content !== "string" || m.content.length > 12000)) {
    return Response.json({ error: "Сообщение имеет неверный формат или слишком длинное." }, { status: 400 });
  }

  const upstream = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL || "https://ai-hub.example",
      "X-Title": "AI HUB"
    },
    body: JSON.stringify({ model, messages, stream: true, temperature: 0.7 }),
    signal: request.signal
  });

  if (!upstream.ok || !upstream.body) {
    const details = await upstream.text().catch(() => "");
    return Response.json(
      { error: upstream.status === 401 ? "OpenRouter отклонил API-ключ." : "Ошибка ответа от провайдера ИИ.", details: details.slice(0, 500) },
      { status: upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502 }
    );
  }

  return new Response(upstream.body, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive"
    }
  });
}
