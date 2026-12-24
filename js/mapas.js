// Mapas: um interativo por página e miniaturas para comércios sem foto.
(() => {
  const ESTILO = 'https://tiles.openfreemap.org/styles/bright';
  const semMapa = () => !window.maplibregl;
  let vivo = null;
  F.fecharMapa = () => { vivo?.remove(); vivo = null; };
  F.abrirMapa = (caixa, pontos, { aoClicar, circulo } = {}) => {
    F.fecharMapa();
    if (!caixa || semMapa()) return;
    try {
      const m = vivo = new maplibregl.Map({ container: caixa, style: ESTILO, center: [pontos[0].lon, pontos[0].lat], zoom: 16, attributionControl: { compact: true }, cooperativeGestures: matchMedia('(pointer:coarse)').matches,
        locale: { 'CooperativeGesturesHandler.MobileHelpText': 'Use dois dedos para mover o mapa', 'NavigationControl.ZoomIn': 'Aproximar', 'NavigationControl.ZoomOut': 'Afastar' } });
      m.addControl(new maplibregl.NavigationControl({ showCompass: false }));
      if (pontos.length > 1) {
        const b = new maplibregl.LngLatBounds(); pontos.forEach(p => b.extend([p.lon, p.lat]));
        m.fitBounds(b, { padding: 40, maxZoom: 16, animate: false });
      }
      if (!aoClicar) { new maplibregl.Marker({ color: '#1d4fb8' }).setLngLat([pontos[0].lon, pontos[0].lat]).addTo(m); return; }
      m.on('load', () => {
        m.addSource('c', { type: 'geojson', data: { type: 'FeatureCollection', features: pontos.map(p => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [p.lon, p.lat] }, properties: { id: p.id, nome: p.nome } })) } });
        m.addLayer({ id: 'c', type: 'circle', source: 'c', paint: { 'circle-radius': 7, 'circle-color': '#1d4fb8', 'circle-stroke-width': 2, 'circle-stroke-color': '#fff' } });
        const dica = new maplibregl.Popup({ closeButton: false, offset: 10 });
        m.on('mousemove', 'c', e => { m.getCanvas().style.cursor = 'pointer'; dica.setLngLat(e.features[0].geometry.coordinates).setText(e.features[0].properties.nome).addTo(m); });
        m.on('mouseleave', 'c', () => { m.getCanvas().style.cursor = ''; dica.remove(); });
        m.on('click', 'c', e => aoClicar(e.features[0].properties.id));
      });
    } catch { caixa.textContent = 'O mapa não abriu neste navegador.'; }
  };

  // Miniaturas: um mapa escondido fotografa um endereço por vez.
  const prontas = new Map(), fila = []; let fundo = null, ocupado = false, falhou = false;
  const proxima = async () => {
    if (ocupado || !fila.length || falhou) return;
    ocupado = true;
    const { c, feito } = fila.shift();
    try {
      if (!fundo) {
        const d = document.createElement('div'); d.className = 'fundo-mapa'; d.setAttribute('aria-hidden', 'true'); d.inert = true; document.body.append(d);
        fundo = new maplibregl.Map({ container: d, style: ESTILO, center: [c.lon, c.lat], zoom: 16, interactive: false, attributionControl: false, preserveDrawingBuffer: true, fadeDuration: 0, pixelRatio: 1.5 });
      }
      await new Promise((ok, erro) => {
        const t = setTimeout(() => erro(new Error('tempo')), 12000);
        fundo.once('idle', () => { clearTimeout(t); ok(); });
        fundo.jumpTo({ center: [c.lon, c.lat], zoom: 16 }); fundo.triggerRepaint();
      });
      if (!fundo.isStyleLoaded()) throw new Error('estilo');
      const u = fundo.getCanvas().toDataURL('image/jpeg', 0.8);
      prontas.set(c.id, u); feito(u);
    } catch { falhou = !prontas.size; }
    ocupado = false; proxima();
  };
  const olho = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    olho.unobserve(e.target);
    const c = F.achar(e.target.dataset.mini); if (!c) return;
    const por = u => { const i = new Image(); i.src = u; i.alt = ''; e.target.prepend(i); e.target.classList.add('com-mapa'); };
    if (prontas.has(c.id)) por(prontas.get(c.id)); else if (!semMapa()) { fila.push({ c, feito: por }); proxima(); }
  }), { rootMargin: '200px' });
  F.miniaturas = raiz => raiz.querySelectorAll('[data-mini]').forEach(n => olho.observe(n));
})();
