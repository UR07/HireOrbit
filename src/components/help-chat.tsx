"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { SupportLink } from "@/components/support-link";
import { replyTo, type Reply } from "@/lib/help";

type Turn = { asked: string; reply: Reply };

const STARTERS = ["How do I post a job?", "How do I make my profile?", "A recruiter asked me for money", "I cannot sign in"];

/** Answers from the FAQ list, inside the browser. Nothing typed here is sent anywhere. */
export function HelpChat() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const latest = useRef<HTMLDivElement>(null);

  useEffect(() => {
    latest.current?.scrollIntoView({ block: "nearest" });
  }, [turns]);

  function ask(asked: string) {
    if (asked.trim()) setTurns((now) => [...now, { asked: asked.trim(), reply: replyTo(asked) }]);
    setText("");
  }

  const close = () => document.getElementById("help-chat")?.hidePopover();

  const topics = <div className="starters">{STARTERS.map((starter) => <button key={starter} type="button" onClick={() => ask(starter)}>{starter}</button>)}</div>;

  return (
    <>
      <button type="button" className="help-button" popoverTarget="help-chat">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" /></svg>
        Help
      </button>
      <section id="help-chat" className="help-chat" popover="auto" aria-label="Help chat">
        <header>
          <div><strong>HireOrbit help</strong><small>Automatic answers. Nothing you type is saved.</small></div>
          <button type="button" popoverTarget="help-chat" popoverTargetAction="hide" aria-label="Close help">×</button>
        </header>
        <div className="talk" role="log" tabIndex={0} aria-label="Conversation">
          <p className="said">Hello! What do you need help with?</p>
          {turns.map(({ asked, reply }, index) => (
            <div key={index} ref={index === turns.length - 1 ? latest : undefined} className="turn">
              <p className="asked">{asked}</p>
              {reply.answers.map(({ question, answer, link }) => (
                <div key={question} className="said">
                  <strong>{question}</strong>
                  <p>{answer}</p>
                  {link && <Link href={link.href} onClick={close}>{link.name}</Link>}
                </div>
              ))}
              {reply.text && (
                <div className="said">
                  <p>{reply.text}</p>
                  {reply.showContact && <SupportLink question={asked}>Email support</SupportLink>}
                </div>
              )}
              {reply.showTopics && index === turns.length - 1 && topics}
            </div>
          ))}
          {turns.length === 0 && topics}
        </div>
        <form onSubmit={(event: FormEvent) => { event.preventDefault(); ask(text); }}>
          <input aria-label="Your question" placeholder="Type your question" autoComplete="off" maxLength={300} value={text} onChange={(event) => setText(event.target.value)} />
          <button type="submit" className="primary">Ask</button>
        </form>
        <p className="person">Need more help? <SupportLink>Email support</SupportLink></p>
      </section>
    </>
  );
}
