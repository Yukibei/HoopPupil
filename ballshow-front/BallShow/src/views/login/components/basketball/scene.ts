import {
  ACESFilmicToneMapping, Box3, DirectionalLight, Group, HemisphereLight,
  Mesh, MeshStandardMaterial, OrthographicCamera, Scene, SRGBColorSpace,
  Texture, TextureLoader, Vector3, WebGLRenderer,
} from "three";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";

export interface BasketballScene {
  render: (turn: number, tilt: number) => void;
  dispose: () => void;
}

export async function createBasketballScene(canvas: HTMLCanvasElement): Promise<BasketballScene> {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(480, 480, false);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  const scene = new Scene();
  const camera = new OrthographicCamera(-1.08, 1.08, 1.08, -1.08, 0.1, 20);
  camera.position.z = 5;
  scene.add(new HemisphereLight(0xfff6e8, 0x5b3024, 2.1));
  const key = new DirectionalLight(0xffead2, 3.4);
  key.position.set(-3, 4, 5);
  const rim = new DirectionalLight(0xd5eaff, 2.6);
  rim.position.set(4, 1, -2);
  scene.add(key, rim);
  let texture: Texture | undefined;
  let model: Group | undefined;
  let material: MeshStandardMaterial | undefined;
  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    model?.traverse((object) => {
      if (object instanceof Mesh) object.geometry.dispose();
    });
    material?.dispose();
    texture?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
  try {
    texture = await new TextureLoader().loadAsync("/models/basketball/basketball-color.png");
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    model = await new OBJLoader().loadAsync("/models/basketball/basketball.obj");
    const basketballMaterial = new MeshStandardMaterial({
      map: texture, color: 0xffb36b, roughness: 0.82, metalness: 0,
    });
    material = basketballMaterial;
    model.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      const originals = Array.isArray(object.material) ? object.material : [object.material];
      originals.forEach((original) => original.dispose());
      object.material = basketballMaterial;
      object.geometry.computeVertexNormals();
    });
    const bounds = new Box3().setFromObject(model);
    const center = bounds.getCenter(new Vector3());
    const size = bounds.getSize(new Vector3());
    const scale = 2 / Math.max(size.x, size.y, size.z);
    model.position.copy(center).multiplyScalar(-scale);
    model.scale.setScalar(scale);
    const pivot = new Group();
    pivot.add(model);
    scene.add(pivot);
    return {
      render(turn, tilt) {
        if (disposed) return;
        pivot.rotation.set(0.22 + Math.sin(turn * 0.3) * 0.13, turn, tilt);
        renderer.render(scene, camera);
      },
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
