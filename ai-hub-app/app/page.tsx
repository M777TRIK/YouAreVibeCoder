"use client";

import { FormEvent, useMemo, useState } from "react";

type Message = { role: "user" | "assistant"; content: string };
const models = [
  { id: "openai/gpt-4.1-mini", name: "GPT-4.1 mini", vendor: "OpenAI" },
  { id: "anthropic/claude-3.7-sonnet", name: "Claude 3.7 Sonnet", vendor: "Anthropic" },
  { id: "google/gemini-2.5-flash", name: "Gemini 2.5 Flash", vendor: "Google" },
  { id: "deepseek/deepseek-chat-v3-0324", name: "DeepSeek V3", vendor: "DeepSeek" },
  { id: "qwen/qwen3-235b-a22b", name: "Qwen 3 235B", vendor: "Qwen" }
];

export default function Home() {
  const [model, setModel] = useState(models[0].id);
  const [messages, setMessages] = useState<Message[]>([]);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const activeModel = useMemo(() => models.find((m) => m.id === model)!, [model]);

  async function sendMessage(event?: FormEvent) {
    event?.preventDefault();
    const text = prompt.trim();
    if (!text || busy) return;
    const next: Message[] = [...messages, { role: "user", content: text }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setPrompt("");
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, messages: next })
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Не удалось получить ответ.");
      }
      if (!response.body) throw new Error("Потоковый ответ недоступен.");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let answer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const rows = buffer.split("\n");
        buffer = rows.pop() || "";
        for (const row of rows) {
          if (!row.startsWith("data:")) continue;
          const payload = row.slice(5).trim();
          if (!payload || payload === "[DONE]") continue;
          try {
            const json = JSON.parse(payload);
            answer += json.choices?.[0]?.delta?.content || "";
            setMessages([...next, { role: "assistant", content: answer }]);
          } catch { /* ignore incomplete provider events */ }
        }
      }
      if (!answer) setError("Модель не вернула текст. Попробуйте ещё раз.");
    } catch (e) {
      setMessages(next);
      setError(e instanceof Error ? e.message : "Произошла ошибка.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="shell">
      <aside className="sidebar">
        <a className="brand" href="#"><span className="brandMark">✳</span> AI <b>HUB</b></a>
        <div className="sideLabel">РАБОЧЕЕ ПРОСТРАНСТВО</div>
        <a className="navItem active" href="#chat"><span>◈</span> AI-чат</a>
        <a className="navItem" href="#catalog"><span>▦</span> Каталог нейросетей</a>
        <a className="navItem" href="#tools"><span>✧</span> AI-инструменты</a>
        <a className="navItem" href="#compare"><span>⇄</span> Сравнение моделей</a>
        <div className="sideLabel second">АККАУНТ</div>
        <a className="navItem" href="#plans"><span>◇</span> Тарифы</a>
        <div className="sidebarBottom"><div className="avatar">G</div><div><b>Гость</b><small>Бесплатный доступ</small></div><span className="dots">···</span></div>
      </aside>

      <section className="mainArea" id="chat">
        <header className="topbar"><div className="crumb">Рабочее пространство <span>/</span> <b>Новый чат</b></div><div className="topActions"><span className="statusDot"/> Система готова <button className="loginBtn">Войти</button></div></header>
        <div className="content">
          <div className="eyebrow"><span className="spark">✦</span> ЕДИНОЕ ПРОСТРАНСТВО ИСКУССТВЕННОГО ИНТЕЛЛЕКТА</div>
          <h1>Возможности ИИ.<br/><em>Без границ.</em></h1>
          <p className="subtitle">Все ведущие нейросети и AI-инструменты — в одном удобном пространстве.</p>

          <div className="chatPanel">
            <div className="panelHead"><div><span className="onlineDot"/> <b>AI-чат</b><small>Общайтесь с разными моделями в одном месте</small></div><label className="modelSelectLabel">МОДЕЛЬ<select value={model} onChange={(e) => setModel(e.target.value)} disabled={busy}>{models.map((m) => <option key={m.id} value={m.id}>{m.name} · {m.vendor}</option>)}</select></label></div>
            <div className="conversation">
              {messages.length === 0 ? <div className="welcome"><div className="welcomeIcon">✳</div><h2>С чего начнём?</h2><p>Задайте вопрос, попросите написать текст или помогите себе разобраться в сложной теме.</p><div className="suggestions"><button onClick={() => setPrompt("Объясни сложную тему простыми словами")}>Объяснить тему</button><button onClick={() => setPrompt("Помоги придумать идею для проекта")}>Придумать идею</button><button onClick={() => setPrompt("Напиши и улучши мой код")}>Помощь с кодом</button></div></div> : <div className="messages">{messages.map((m, i) => <div className={`message ${m.role}`} key={i}><div className="messageAvatar">{m.role === "user" ? "Я" : "✳"}</div><div><b>{m.role === "user" ? "Вы" : activeModel.name}</b><p>{m.content || (busy ? "Думаю…" : "")}</p></div></div>)}</div>}
            </div>
            <form className="composer" onSubmit={sendMessage}><textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Напишите сообщение..." rows={2} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void sendMessage(); } }} /><div className="composerFoot"><span>Enter — отправить · Shift + Enter — новая строка</span><button type="submit" disabled={busy || !prompt.trim()}>{busy ? "Отправка…" : "Отправить"} <span>↑</span></button></div></form>
            {error && <div className="errorBox">{error}</div>}
            <div className="panelFoot">Ответы генерируются выбранной моделью через OpenRouter. Стоимость зависит от модели и её тарифов.</div>
          </div>

          <div className="sectionHeading"><div><span className="eyebrow">НАЧНИТЕ РАБОТАТЬ</span><h2>Популярные нейросети</h2></div><a href="#catalog">Весь каталог <span>↗</span></a></div>
          <div className="modelGrid">
            {models.map((m, i) => <div className="modelCard" key={m.id}><div className={`modelIcon icon${i}`}>{["✳","A","✦","D","Q"][i]}</div><div><b>{m.name}</b><small>{m.vendor}</small></div><span className="arrow">↗</span></div>)}
          </div>
          <footer>AI HUB <span>•</span> Одно пространство. Много возможностей.</footer>
        </div>
      </section>
    </main>
  );
}
