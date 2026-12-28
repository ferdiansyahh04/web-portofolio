import { NAMES, pickLinkToCut } from '../network';

export default function Network({ network, dispatch }) {
  const { route, cost, up, note } = network;
  const cut = up.filter((value) => !value).length;
  const reachable = route.length > 0;
  const status = !reachable
    ? 'Proyek tidak terjangkau. Kali ini memang harus ada orang yang datang ke lokasi. Pulihkan kabelnya.'
    : [note, `Total bobot ${cost}.`, cut ? `${cut} kabel putus, layanan tetap jalan.` : 'Semua kabel tersambung.'].filter(Boolean).join(' ');

  return (
    <section id="jaringan">
      <div>
        <h2>Putuskan satu kabel</h2>
        <p>
          Titik merah adalah kunjunganmu, berjalan dari laptop ke rak proyek. Klik kabel mana saja: simulasi ini menghitung ulang jalur
          termurah, seperti OSPF yang saya kelola sehari-hari.
        </p>
        <ol className="path">
          {reachable ? [0, ...route.map((step) => step.to)].map((node) => <li key={node}>{NAMES[node]}</li>) : <li>Tidak ada jalur</li>}
        </ol>
        <p className="status" aria-live="polite">
          {status}
        </p>
        <div className="row">
          <button className="button solid" disabled={!reachable} onClick={() => dispatch({ type: 'toggle', link: pickLinkToCut(network) })}>
            Putuskan jalur ini
          </button>
          <button className="button" disabled={!cut} onClick={() => dispatch({ type: 'restore' })}>
            Pulihkan semua
          </button>
        </div>
      </div>
    </section>
  );
}
