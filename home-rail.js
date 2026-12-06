const rail = document.querySelector('.rail-morph');
if (rail) startWhenVisible(rail);

function startWhenVisible(rail) {
  let started = false;
  const watch = new MutationObserver(load);
  watch.observe(rail, {attributes:true, attributeFilter:['class']});
  load();
  async function load() {
    if (started || !rail.classList.contains('is-playing')) return;
    started = true;
    watch.disconnect();
    try {
      const three = await import('./assets/vendor/three-rail-0.180.0.js');
      mount(rail, three);
    } catch {
      // The HTML faces remain visible if the renderer is unavailable.
    }
  }
}

function mount(rail, T) {
  const canvas = document.createElement('canvas');
  canvas.className = 'home-rail-stage';
  const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0, 0);
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 20);
  camera.position.z = 6;
  const scene = new T.Scene();
  const track = rail.querySelector('.home-rail-track');
  const tiles = [...track.querySelectorAll('.home-rail-tile')];
  const loader = new T.TextureLoader();
  const round = [.5,.5,.5,.5];
  // End caps and walls have independent colors. Each pair in the marquee shares a solid and a clock.
  const designs = [
    [round, '#8bb49b', '#31594e', 'y', 2100],
    [round, '#31594e', '#e8a2a2', 'y', 4100],
    [[0,0,.5,.5], '#e8a2a2', '#ac4235', 'x', 3200],
    [[1,0,0,0], '#392d25', '#608580', 'y', 5700],
    [[0,0,0,1], '#cb9246', '#9d4738', 'x', 6400],
    [[.5,.5,0,0], '#608580', '#31594e', 'slide', 4800],
  ];
  const solids = designs.map(([corners, face, wall, axis, wait], i) => {
    const tall = axis === 'slide';
    const geometry = new T.ExtrudeGeometry(outline(T, corners, tall ? 2.7 : 2), {
      depth:2, bevelEnabled:false, curveSegments:24,
    });
    geometry.translate(0, 0, -1);
    const {position, uv} = geometry.attributes;
    // Normalize photo UVs on both caps and keep the back readable after a half turn.
    const caps = geometry.groups[0];
    for (let j = caps.start; j < caps.start + caps.count; j++) {
      uv.setXY(j, .5 + position.getX(j) * Math.sign(position.getZ(j)) / 2, .5 + position.getY(j) / 2);
    }
    const lid = new T.MeshBasicMaterial({color:face});
    const photo = tiles[i].querySelector('img');
    if (photo) loader.load(photo.src, texture => {
      const aspect = texture.image.width / texture.image.height;
      const sx = Math.min(1, 1 / aspect), sy = Math.min(1, aspect);
      texture.colorSpace = T.SRGBColorSpace;
      texture.repeat.set(sx, sy);
      texture.offset.set((1 - sx) * (i === 3 ? .64 : .5), (1 - sy) * (i === 3 ? .52 : .68));
      lid.color.set('#ffffff');
      lid.map = texture;
      lid.needsUpdate = true;
    });
    const mesh = new T.Mesh(geometry, [lid, new T.MeshBasicMaterial({color:wall})]);
    mesh.visible = false;
    scene.add(mesh);
    return {mesh, axis, wait, pose:0, turn:null};
  });
  rail.append(canvas);

  let frame = 0, last = null, elapsed = 0, width = 0, height = 0, contextLost = false;
  const active = () => rail.classList.contains('is-playing') && !contextLost;
  function begin(solid, hover) {
    if (!solid.turn) solid.turn = {at:elapsed, duration:hover ? 800 : solid.axis === 'slide' ? 700 : 1400};
  }
  track.addEventListener('pointerover', e => {
    if (!active() || e.pointerType !== 'mouse') return;
    const tile = e.target.closest('[data-rail-tile]');
    if (tile && !tile.contains(e.relatedTarget)) begin(solids[Number(tile.dataset.railTile)], true);
  });
  function render(now) {
    frame = 0;
    if (!active()) return;
    elapsed += last === null ? 0 : Math.min(64, now - last);
    last = now;
    const bounds = rail.getBoundingClientRect();
    const w = Math.round(bounds.width), h = Math.round(bounds.height);
    if (w !== width || h !== height) renderer.setSize(width = w, height = h, false);
    renderer.clear();
    for (const solid of solids) {
      const {mesh, axis} = solid;
      if (elapsed >= solid.wait) begin(solid, false);
      const turn = solid.turn;
      const p = turn ? Math.min(1, (elapsed - turn.at) / turn.duration) : 0;
      const ease = p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
      const step = solid.pose + ease;
      if (axis === 'slide') {
        mesh.position.y = -.35 + .7 * (solid.pose === 0 ? ease : 1 - ease);
        mesh.rotation.y = Math.sin(Math.PI * ease) * .52 * (solid.pose === 0 ? 1 : -1);
      } else {
        mesh.rotation[axis] = -step * Math.PI;
      }
      if (p === 1) {
        solid.pose = 1 - solid.pose;
        solid.turn = null;
        solid.wait = elapsed + 6000;
      }
    }
    for (const tile of tiles) {
      const {left, right, bottom, width} = tile.getBoundingClientRect();
      if (right <= bounds.left || left >= bounds.right) continue;
      const {mesh} = solids[Number(tile.dataset.railTile)];
      renderer.setViewport(Math.round(left - bounds.left), Math.round(bounds.bottom - bottom), Math.round(width), Math.round(width));
      mesh.visible = true;
      renderer.render(scene, camera);
      mesh.visible = false;
    }
    if (!rail.classList.contains('has-stage')) rail.classList.add('has-stage');
    frame = requestAnimationFrame(render);
  }
  // Draw multiple tiles over one clear; each tile has its own clipped viewport.
  renderer.autoClear = false;
  function sync() {
    if (active()) {
      if (!frame) frame = requestAnimationFrame(render);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      last = null;
      if (rail.classList.contains('has-stage')) rail.classList.remove('has-stage');
      if (!contextLost) renderer.clear();
    }
  }
  new MutationObserver(sync).observe(rail, {attributes:true, attributeFilter:['class']});
  canvas.addEventListener('webglcontextlost', e => {e.preventDefault(); contextLost = true; sync();});
  canvas.addEventListener('webglcontextrestored', () => {contextLost = false; width = height = 0; sync();});
  sync();
}

function outline(T, corners, height) {
  const [tl, tr, br, bl] = corners.map(r => 2 * r);
  const t = height / 2, b = -t;
  const shape = new T.Shape();
  shape.moveTo(-1 + tl, t);
  shape.lineTo(1 - tr, t);
  if (tr) shape.absarc(1 - tr, t - tr, tr, Math.PI / 2, 0, true);
  shape.lineTo(1, b + br);
  if (br) shape.absarc(1 - br, b + br, br, 0, -Math.PI / 2, true);
  shape.lineTo(-1 + bl, b);
  if (bl) shape.absarc(-1 + bl, b + bl, bl, -Math.PI / 2, -Math.PI, true);
  shape.lineTo(-1, t - tl);
  if (tl) shape.absarc(-1 + tl, t - tl, tl, Math.PI, Math.PI / 2, true);
  shape.closePath();
  return shape;
}
