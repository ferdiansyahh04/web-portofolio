import { JOBS } from '../content';

const newestFirst = JOBS.map((job, index) => ({ ...job, index })).reverse();

/** The open or hovered job lifts its rack; on phones the camera also moves in on it. */
export default function Experience({ openJob, onOpen, onHover }) {
  return (
    <section id="pengalaman">
      <div>
        <h2>Setiap rak, satu tempat kerja</h2>
        <ol className="list">
          {newestFirst.map(({ index, role, company, period, description, tech }) => {
            const open = openJob === index;
            return (
              <li key={index} className={open ? 'open' : undefined} onPointerEnter={() => onHover(index)} onPointerLeave={() => onHover(-1)}>
                <button aria-expanded={open} aria-controls={`job-${index}`} onClick={() => onOpen(open ? -1 : index)}>
                  <strong>{role}</strong>
                  <span>{period}</span>
                  <span>{company}</span>
                </button>
                <div className="fold" id={`job-${index}`} inert={!open}>
                  <div>
                    <p>{description}</p>
                    <p className="meta">{tech.join(', ')}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
