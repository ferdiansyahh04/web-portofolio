import { SKILLS } from '../content';

/** Each skill is a kind of rack unit; the active one slides out of the rack. */
export default function Skills({ skill, onPick, onHover }) {
  return (
    <section id="keahlian">
      <div>
        <h2>Isi raknya</h2>
        <p>
          Jaringan, keamanan, dan pemantauan sudah saya jalani di lingkungan produksi. Pilih satu keahlian untuk menarik unitnya keluar.
        </p>
        <ul className="list">
          {SKILLS.map(({ name, unit, items }) => (
            <li key={unit} className={skill === unit ? 'open' : undefined} onPointerEnter={() => onHover(unit)} onPointerLeave={() => onHover(null)}>
              <button aria-pressed={skill === unit} onClick={() => onPick(skill === unit ? null : unit)}>
                <strong>{name}</strong>
                <span className="full">{items}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
