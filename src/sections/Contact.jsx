import { useEffect, useRef, useState } from 'react';
import { CV, EMAIL, GITHUB, LINKEDIN } from '../content';
import { run } from '../terminal';

/** Contact links, plus a small terminal that is mirrored on the laptop in the room. */
export default function Contact({ lines, setLines }) {
  const [input, setInput] = useState('');
  const log = useRef(null);

  useEffect(() => {
    log.current.scrollTop = log.current.scrollHeight;
  }, [lines]);

  const submit = (event) => {
    event.preventDefault();
    if (!input.trim()) return;
    setLines(run(input, lines));
    setInput('');
  };

  return (
    <section id="kontak">
      <div>
        <h2>Butuh orang yang paham dari kabel sampai kode?</h2>
        <p>
          <a className="mail" href={`mailto:${EMAIL}`}>
            {EMAIL}
          </a>
        </p>
        <div className="row">
          <a className="button solid" href={GITHUB} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          <a className="button solid" href={LINKEDIN} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
          <a className="button" href={CV} download="Rizky-Ferdiansyah-CV.pdf">
            Unduh CV
          </a>
        </div>

        <form className="terminal" onSubmit={submit}>
          <label htmlFor="command">Atau tanya laptopnya. Coba ketik help, about, atau skills.</label>
          <div className="log" role="log" ref={log}>
            {lines.map((line, i) => (
              <div key={i} className={line.type}>
                {line.text}
              </div>
            ))}
          </div>
          <div className="prompt">
            <span aria-hidden="true">root@rizky:~#</span>
            <input
              id="command"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="perintah"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck="false"
              enterKeyHint="go"
            />
            <button>Jalankan</button>
          </div>
        </form>
      </div>
    </section>
  );
}
