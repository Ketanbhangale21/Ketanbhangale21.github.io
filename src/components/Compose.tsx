"use client";

import { useState } from "react";

const topics = ["A project on this site", "The retrieval experiment", "Something I'm building", "Just saying hello"];

/** Writes the visitor's message into their own email app: nothing is sent or stored by this site. */
export function Compose({ email }: { email: string }) {
  const [topic, setTopic] = useState(topics[0]);
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      location.assign(`mailto:${email}`);
    }
  };

  return (
    <div className="compose">
      <fieldset>
        <legend>What is it about?</legend>
        <div className="choices">
          {topics.map((t) => (
            <label key={t} className="control">
              <input type="radio" name="topic" value={t} checked={t === topic} onChange={() => setTopic(t)} />
              {t}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="message">
        Message
        <textarea rows={5} maxLength={1500} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <div className="send">
        <a className="button" href={`mailto:${email}?subject=${encodeURIComponent(topic)}&body=${encodeURIComponent(text)}`}>Open in my email app</a>
        <button type="button" className="control" onClick={copy} aria-live="polite">{copied ? "Copied" : "Copy the address"}</button>
      </div>
    </div>
  );
}
