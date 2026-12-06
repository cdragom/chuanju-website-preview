`three-rail-0.180.0.js` bundles Three.js 0.180.0 (MIT; see `three-rail-LICENSE.txt`). It is loaded only when the 3D footer rail starts animating on the home or shows page. Upstream: https://github.com/mrdoob/three.js/tree/r180

To rebuild, install `three@0.180.0` and `esbuild@0.25.12` in a temporary directory and create an entry in that directory:

```js
export {WebGLRenderer, OrthographicCamera, Scene, TextureLoader, ExtrudeGeometry, MeshBasicMaterial, Mesh, Shape, SRGBColorSpace} from 'three';
```

Bundle the entry with `esbuild --bundle --format=esm --minify --legal-comments=inline --outfile=three-rail-0.180.0.js`.
