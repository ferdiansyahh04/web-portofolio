import { useEffect, useMemo, useReducer, useState } from 'react';
import { CV, EDUCATION, JOBS, PROJECTS, STATS } from './content';
import { initialNetwork, networkReducer } from './network';
import { WELCOME } from './terminal';
import ServerRoom from './scene/ServerRoom';
import Network from './sections/Network';
import Experience from './sections/Experience';
import Skills from './sections/Skills';
import Contact from './sections/Contact';

const NAV = [
  ['#jaringan', 'Jaringan'],
  ['#pengalaman', 'Pengalaman'],
  ['#keahlian', 'Keahlian'],
  ['#proyek', 'Proyek'],
  ['#tentang', 'Tentang'],
  ['#kontak', 'Kontak'],
];

function Header({ dark, onToggleLamp }) {
  const [open, setOpen] = useState(false);
  return (
    <header>
      <a className="brand" href="#awal">
        Rizky <span>Ferdiansyah</span>
      </a>
      <button className="button menu" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>
        Menu
      </button>
      <nav id="nav" className={open ? 'open' : undefined} onClick={() => setOpen(false)}>
        {NAV.map(([href, text]) => (
          <a key={href} href={href}>
            {text}
          </a>
        ))}
      </nav>
      <button className="button" onClick={onToggleLamp}>
        {dark ? 'Nyalakan' : 'Matikan'} lampu
      </button>
    </header>
  );
}

// The scene has one camera station per <section>, in this order
// (STATIONS in scene/createScene.js). Keep the two in step.
export default function App() {
  const [network, dispatch] = useReducer(networkReducer, initialNetwork);
  const [dark, setDark] = useState(false);
  const [openJob, setOpenJob] = useState(JOBS.length - 1);
  const [hoverJob, setHoverJob] = useState(-1);
  const [skill, setSkill] = useState(null);
  const [hoverSkill, setHoverSkill] = useState(null);
  const [lines, setLines] = useState(WELCOME);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0c0f0a' : '#e2e6dc');
  }, [dark]);

  const sceneState = useMemo(
    () => ({
      up: network.up,
      route: network.route,
      dark,
      openJob,
      job: hoverJob >= 0 ? hoverJob : openJob,
      skill: hoverSkill ?? skill,
      lines,
    }),
    [network, dark, openJob, hoverJob, skill, hoverSkill, lines],
  );
  const [toggleLink] = useState(() => (link) => dispatch({ type: 'toggle', link }));

  return (
    <>
      <Header dark={dark} onToggleLamp={() => setDark(!dark)} />
      <ServerRoom state={sceneState} onToggleLink={toggleLink} />

      <main>
        <section id="awal">
          <div>
            <h1>Rizky Ferdiansyah</h1>
            <p className="role">System &amp; Network Administrator, Full-Stack Web Developer</p>
            <p>
              Saya menjaga server tetap hidup, lalu membangun aplikasi yang berjalan di atasnya. Ini ruang server saya. Silakan masuk, dan
              coba rusak jaringannya.
            </p>
            <div className="row">
              <a className="button solid" href="#jaringan">
                Rusak jaringannya
              </a>
              <a className="button" href="#proyek">
                Lihat proyek
              </a>
              <a className="button" href={CV} download="Rizky-Ferdiansyah-CV.pdf">
                Unduh CV
              </a>
            </div>
          </div>
        </section>

        <Network network={network} dispatch={dispatch} />
        <Experience openJob={openJob} onOpen={setOpenJob} onHover={setHoverJob} />
        <Skills skill={skill} onPick={setSkill} onHover={setHoverSkill} />

        {PROJECTS.map((project, i) => (
          <section key={project.name} id={i === 0 ? 'proyek' : undefined}>
            <div>
              <h2>{project.name}</h2>
              <p>{project.description}</p>
              <p className="meta">
                {project.role}. {project.tech}
              </p>
              <div className="row">
                <a className="button solid" href={project.link} target="_blank" rel="noopener noreferrer">
                  {project.action}
                </a>
              </div>
            </div>
          </section>
        ))}

        <section id="tentang">
          <div>
            <h2>Dari server ke aplikasi</h2>
            <p>
              Berangkat dari dunia infrastruktur jaringan yang kompleks, saya menemukan hasrat baru di ranah full-stack web development.
              Kini saya menggabungkan disiplin keandalan server dengan kreativitas pengembangan web interaktif.
            </p>
            <p>Di sela menangani server produksi, saya membangun aplikasi web seperti black.store69 dan Posiva.</p>
            <dl className="stats">
              {STATS.map(([value, name]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <ul className="list plain">
              {EDUCATION.map(({ degree, school, period }) => (
                <li key={degree}>
                  <strong>{degree}</strong>
                  <span>{period}</span>
                  <span>{school}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <Contact lines={lines} setLines={setLines} />
      </main>
      <footer>© 2026 Rizky Ferdiansyah</footer>
    </>
  );
}
