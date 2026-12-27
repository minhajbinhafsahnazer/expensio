import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUp, RotateCcw, Sparkles, X, Check, Copy } from "lucide-react";
import { cn } from "@wazn/ui";
import { AiApi, type ChatMessage } from "../core/api/ai";

/** Minimal markdown → JSX renderer. Handles the subset K2 typically emits. */
function renderMarkdown(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const lines = text.split("\n");
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      nodes.push(
        <pre
          key={i}
          className="my-2 rounded-lg bg-slate-800 text-slate-100 text-xs p-3 overflow-x-auto font-mono leading-relaxed"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      nodes.push(<hr key={i} className="my-3 border-slate-200" />);
      i++;
      continue;
    }

    // Heading
    const headingMatch = line.match(/^(#{1,3})\s+(.+)/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const cls =
        level === 1
          ? "text-base font-bold text-slate-900 mt-3 mb-1"
          : level === 2
          ? "text-sm font-semibold text-slate-800 mt-2.5 mb-1"
          : "text-sm font-medium text-slate-700 mt-2 mb-0.5";
      nodes.push(
        <p key={i} className={cls}>
          {inlineMarkdown(headingMatch[2])}
        </p>
      );
      i++;
      continue;
    }

    // Unordered list item
    if (/^[\-\*\+]\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[\-\*\+]\s/.test(lines[i])) {
        items.push(lines[i].replace(/^[\-\*\+]\s/, ""));
        i++;
      }
      nodes.push(
        <ul key={i} className="my-1.5 pl-4 space-y-1 list-none">
          {items.map((item, j) => (
            <li key={j} className="flex gap-2 text-sm leading-relaxed">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
              <span>{inlineMarkdown(item)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list item
    if (/^\d+\.\s/.test(line)) {
      const items: { num: string; text: string }[] = [];
      while (i < lines.length && /^\d+\.\s/.test(lines[i])) {
        const m = lines[i].match(/^(\d+)\.\s(.*)/)!;
        items.push({ num: m[1], text: m[2] });
        i++;
      }
      nodes.push(
        <ol key={i} className="my-1.5 pl-1 space-y-1 list-none">
          {items.map((item, j) => (
            <li key={j} className="flex gap-2 text-sm leading-relaxed">
              <span className="font-semibold text-slate-500 w-5 shrink-0 text-right">
                {item.num}.
              </span>
              <span>{inlineMarkdown(item.text)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Blank line
    if (line.trim() === "") {
      nodes.push(<div key={i} className="h-2" />);
      i++;
      continue;
    }

    // Normal paragraph
    nodes.push(
      <p key={i} className="text-sm leading-relaxed">
        {inlineMarkdown(line)}
      </p>
    );
    i++;
  }

  return nodes;
}

/** Render inline markdown: **bold**, *italic*, `code` */
function inlineMarkdown(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const re = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|__[^_]+__|_[^_]+_)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;

  while ((m = re.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const token = m[0];
    if (token.startsWith("`")) {
      parts.push(
        <code
          key={key++}
          className="bg-slate-200/70 text-slate-800 rounded px-1 py-0.5 font-mono text-xs"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**") || token.startsWith("__")) {
      parts.push(
        <strong key={key++} className="font-semibold text-slate-900">
          {token.slice(2, -2)}
        </strong>
      );
    } else {
      parts.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    }
    last = m.index + token.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function ChatBubble({ msg }: { msg: { role: string; content: string } }) {
  const isUser = msg.role === "user";
  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[88%] px-4 py-3 rounded-2xl",
          isUser
            ? "bg-slate-900 text-white rounded-br-sm text-sm leading-relaxed"
            : "bg-slate-100 text-slate-800 rounded-bl-sm"
        )}
      >
        {isUser ? (
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
        ) : (
          <div className="space-y-0.5">{renderMarkdown(msg.content)}</div>
        )}
      </div>
    </div>
  );
}

function CopyChatButton({ messages }: { messages: { role: string; content: string }[] }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const text = messages
      .map((m) => `${m.role === "user" ? "You" : "Wazn AI"}: ${m.content}`)
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: silent fail
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 transition-colors"
      title="Copy chat"
    >
      {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
    </button>
  );
}

const LOADING_PHRASES = [
  "Evaluating...",
  "Analyzing your data...",
  "Checking numbers...",
  "Preparing response...",
];

function TypingStatusIndicator() {
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [charCount, setCharCount] = useState(0);

  const currentPhrase = LOADING_PHRASES[phraseIndex];

  useEffect(() => {
    if (charCount < currentPhrase.length) {
      const t = setTimeout(() => setCharCount((c) => c + 1), 32);
      return () => clearTimeout(t);
    }
    const pause = setTimeout(() => {
      setCharCount(0);
      setPhraseIndex((idx) => (idx + 1) % LOADING_PHRASES.length);
    }, 950);
    return () => clearTimeout(pause);
  }, [charCount, currentPhrase]);

  return (
    <div className="flex justify-start">
      <div className="bg-slate-100 px-4 py-2.5 rounded-2xl rounded-bl-sm flex items-center gap-2 text-xs font-medium text-slate-600">
        <Sparkles size={13} className="text-violet-500 animate-pulse shrink-0" />
        <span className="tabular-nums">
          {currentPhrase.slice(0, charCount)}
          <span className="inline-block w-[2px] h-3.5 ml-0.5 align-middle bg-violet-500 animate-pulse" />
        </span>
      </div>
    </div>
  );
}

export function AiChatSidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const handleChatSend = async (textToSend?: string) => {
    const text = (textToSend ?? chatInput).trim();
    if (!text || isChatLoading) return;

    setChatInput("");
    setChatError(null);

    const userMsg: ChatMessage = { role: "user", content: text };
    const nextMessages = [...chatMessages, userMsg];
    setChatMessages(nextMessages);
    setIsChatLoading(true);

    setTimeout(() => {
      chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 30);

    try {
      const reply = await AiApi.chat(nextMessages);
      const assistantMsg: ChatMessage = { role: "assistant", content: reply };
      setChatMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setChatError("Something went wrong. Please try again.");
    } finally {
      setIsChatLoading(false);
      setTimeout(() => {
        chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 50);
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <>
      {/* Viewport-fixed Wazn AI Floating Button */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Open Wazn AI"
        title="Open Wazn AI"
        className="hidden md:flex fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-slate-900 shadow-xl items-center justify-center cursor-pointer hover:scale-105 transition-transform border border-slate-700"
      >
        <img
          src="/wazn-logo-white.svg"
          alt="Wazn AI"
          className="w-full h-full object-contain p-2.5"
        />
      </button>

      {/* Wazn AI Sidebar Drawer */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-50"
            />
            <motion.div
              initial={{ x: "100%", opacity: 0.5 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: "100%", opacity: 0.5 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 right-0 z-50 h-[100dvh] max-h-[100dvh] w-full sm:w-[420px] bg-white shadow-2xl flex flex-col overflow-hidden border-l border-slate-200"
            >
              {/* Chat Header */}
              <div className="shrink-0 p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/40">
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles size={14} className="text-slate-500" />
                    <h2 className="text-sm font-semibold text-slate-900 tracking-tight">
                      Wazn AI
                    </h2>
                    <span className="text-[10px] font-semibold text-slate-400 px-1.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 uppercase tracking-wide">
                      Beta
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {chatMessages.length > 0 && (
                    <>
                      <CopyChatButton messages={chatMessages} />
                      <button
                        type="button"
                        onClick={() => {
                          setChatMessages([]);
                          setChatError(null);
                        }}
                        className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 transition-colors"
                        title="New Session"
                      >
                        <RotateCcw size={14} />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 transition-colors"
                    title="Close AI"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Message Thread */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain select-text p-5 sm:p-6 space-y-4">
                {chatMessages.length === 0 && !isChatLoading ? (
                  <div className="py-6 text-center flex flex-col items-center gap-2">
                    <p className="text-xs text-slate-400 font-medium max-w-xs leading-relaxed">
                      Ask about budgeting, savings rates, debt management, or any finance topic.
                    </p>
                    <div className="mt-2 flex flex-wrap justify-center gap-2">
                      {[
                        "How do I build an emergency fund?",
                        "What is the 50/30/20 rule?",
                        "How should I prioritise debt repayment?",
                      ].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => handleChatSend(s)}
                          className="text-xs font-medium text-slate-700 hover:text-slate-950 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50/80 hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {chatMessages.map((msg, idx) => (
                      <ChatBubble key={idx} msg={msg} />
                    ))}

                    {isChatLoading && <TypingStatusIndicator />}

                    {chatError && (
                      <div className="flex justify-start">
                        <div className="bg-rose-50 border border-rose-200/80 text-rose-700 px-4 py-2.5 rounded-2xl rounded-bl-sm text-xs font-medium">
                          {chatError}
                        </div>
                      </div>
                    )}

                    <div ref={chatBottomRef} />
                  </div>
                )}
              </div>

              {/* Chat Input */}
              <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/50 shrink-0">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleChatSend();
                  }}
                  className="relative flex items-center"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask Wazn anything…"
                    disabled={isChatLoading}
                    className="w-full bg-white border border-slate-200 rounded-xl pl-4 pr-12 py-3 text-sm font-normal text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-300 transition-all shadow-2xs disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={!chatInput.trim() || isChatLoading}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed text-white flex items-center justify-center transition-all cursor-pointer shadow-2xs"
                    title="Send (Enter)"
                  >
                    <ArrowUp size={15} strokeWidth={2.2} />
                  </button>
                </form>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>,
    document.body
  );
}
