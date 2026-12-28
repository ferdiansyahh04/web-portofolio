import { useEffect, useRef, useState } from 'react';

// three.js is the heaviest part of the site, so it is split from the main bundle.
// The import starts at module load and downloads while the text is already readable.
const sceneImport = import('./createScene');
sceneImport.catch(() => {}); // reported below, when the component awaits it

/** The 3D server room behind the page. `state` is passed on to the scene as is. */
export default function ServerRoom({ state, onToggleLink }) {
  const host = useRef(null);
  const [scene, setScene] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let created;
    sceneImport
      .then(({ createScene }) => {
        controller.signal.throwIfAborted();
        return createScene(host.current, { onToggleLink, signal: controller.signal });
      })
      .then((api) => {
        if (controller.signal.aborted) return api.dispose();
        created = api;
        setScene(api);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error(error);
        setFailed(true);
      });
    return () => {
      controller.abort();
      created?.dispose();
      setScene(null);
    };
  }, [onToggleLink]);

  useEffect(() => {
    scene?.set(state);
  }, [scene, state]);

  return (
    <>
      <div ref={host} className={scene ? 'room ready' : 'room'} aria-hidden="true" />
      {!scene && (
        <p className="room-status" role="status">
          {failed ? 'Ruang 3D tidak bisa ditampilkan di browser ini. Semua isi halaman tetap bisa dibaca.' : 'Menyalakan rak…'}
        </p>
      )}
    </>
  );
}
