export function generateModelViewerEmbed(modelUrl: string, posterUrl?: string): string {
  return `<!-- Google Model Viewer -->
<script type="module" src="https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js"></script>

<model-viewer
  src="${modelUrl}"
  ${posterUrl ? `poster="${posterUrl}"` : ""}
  alt="3D Model"
  shadow-intensity="1"
  camera-controls
  touch-action="pan-y"
  auto-rotate
  ar
  style="width: 100%; height: 400px;"
></model-viewer>`;
}

export function generateThreeJsEmbed(modelUrl: string): string {
  return `<!-- Three.js GLB Loader -->
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js"></script>
<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js"></script>

<div id="model-container" style="width: 100%; height: 400px;"></div>

<script>
  const container = document.getElementById('model-container');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf0f0f0);
  
  const camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);
  camera.position.set(0, 1, 3);
  
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);
  
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambientLight);
  
  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
  directionalLight.position.set(5, 10, 7.5);
  scene.add(directionalLight);
  
  const loader = new THREE.GLTFLoader();
  loader.load('${modelUrl}', (gltf) => {
    const model = gltf.scene;
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    model.position.sub(center);
    scene.add(model);
  });
  
  function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  }
  animate();
  
  window.addEventListener('resize', () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  });
</script>`;
}

export function generateReactThreeFiberEmbed(modelUrl: string): string {
  return `// React Three Fiber Component
// npm install @react-three/fiber @react-three/drei

import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stage, useGLTF } from '@react-three/drei';

function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} />;
}

export default function ModelViewer() {
  return (
    <div style={{ width: '100%', height: '400px' }}>
      <Canvas shadows camera={{ position: [0, 1, 3], fov: 50 }}>
        <Stage environment="city" intensity={0.6}>
          <Model url="${modelUrl}" />
        </Stage>
        <OrbitControls autoRotate />
      </Canvas>
    </div>
  );
}`;
}
