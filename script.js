const header = document.querySelector("#siteHeader");
const revealItems = document.querySelectorAll(".reveal");
const wheelNodes = document.querySelectorAll(".wheel-segment");
const detailPanels = document.querySelectorAll(".detail-panel");
const flywheelLayout = document.querySelector(".flywheel-layout");
const flywheelVisual = document.querySelector(".flywheel-visual");
const wheelCanvas = document.querySelector(".wheel-canvas");
let wheelIndex = 0;
let wheel3dApi = null;

const syncHeader = () => {
  header.classList.toggle("scrolled", window.scrollY > 12);
};

window.addEventListener("scroll", syncHeader, { passive: true });
syncHeader();

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);

revealItems.forEach((item) => revealObserver.observe(item));

const setWheelTab = (index) => {
  wheelIndex = (index + wheelNodes.length) % wheelNodes.length;
  const activeNode = wheelNodes[wheelIndex];
  const tab = activeNode.dataset.tab;

  wheelNodes.forEach((item) => item.classList.toggle("active", item === activeNode));
  detailPanels.forEach((panel) => {
    panel.classList.toggle("active", panel.dataset.panel === tab);
  });
  flywheelVisual?.setAttribute("data-active", tab);
  flywheelVisual?.style.setProperty("--wheel-progress", `${(wheelIndex + 1) * 90}deg`);
  wheel3dApi?.setActive(wheelIndex);
};

wheelNodes.forEach((node, index) => {
  node.addEventListener("click", () => {
    setWheelTab(index);
  });

  node.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    node.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
});

if (flywheelLayout) {
  setWheelTab(wheelIndex);
}

const initWheel3d = (THREE) => {
  if (!wheelCanvas || !flywheelVisual || !window.WebGLRenderingContext) return null;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, -0.2, 8.4);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({
    canvas: wheelCanvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  scene.add(new THREE.AmbientLight(0xffffff, 2.8));

  const keyLight = new THREE.DirectionalLight(0xffffff, 3.4);
  keyLight.position.set(-3, -4, 8);
  scene.add(keyLight);

  const coralLight = new THREE.PointLight(0xff7752, 10, 12);
  coralLight.position.set(2.6, -2.2, 3.2);
  scene.add(coralLight);

  const rimLight = new THREE.PointLight(0xffffff, 4.6, 10);
  rimLight.position.set(-3.2, 2.8, 4.5);
  scene.add(rimLight);

  const wheelGroup = new THREE.Group();
  wheelGroup.rotation.x = -0.72;
  wheelGroup.rotation.z = -0.08;
  scene.add(wheelGroup);

  const baseMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffeee9,
    roughness: 0.28,
    metalness: 0.02,
    transmission: 0.18,
    thickness: 0.55,
    transparent: true,
    opacity: 0.2,
    clearcoat: 0.95,
    clearcoatRoughness: 0.2,
    side: THREE.DoubleSide,
  });

  const activeMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xff7752,
    emissive: 0xff5f35,
    emissiveIntensity: 0.08,
    roughness: 0.24,
    metalness: 0.02,
    transmission: 0.04,
    thickness: 0.35,
    transparent: true,
    opacity: 0.28,
    clearcoat: 1,
    clearcoatRoughness: 0.16,
    side: THREE.DoubleSide,
  });

  const sideMaterial = new THREE.MeshStandardMaterial({
    color: 0xf2b09e,
    roughness: 0.46,
    metalness: 0.02,
    transparent: true,
    opacity: 0.08,
  });

  const createSegmentShape = (startAngle, endAngle) => {
    const outer = 2.72;
    const inner = 1.36;
    const arrow = 0.42;
    const steps = 42;
    const shape = new THREE.Shape();
    const points = [];

    for (let i = 0; i <= steps; i += 1) {
      const angle = startAngle + ((endAngle - arrow) - startAngle) * (i / steps);
      points.push(new THREE.Vector2(Math.cos(angle) * outer, Math.sin(angle) * outer));
    }

    const tipAngle = endAngle - arrow * 0.36;
    points.push(new THREE.Vector2(Math.cos(tipAngle) * (outer + 0.52), Math.sin(tipAngle) * (outer + 0.52)));

    for (let i = steps; i >= 0; i -= 1) {
      const angle = startAngle + ((endAngle - arrow * 0.9) - startAngle) * (i / steps);
      points.push(new THREE.Vector2(Math.cos(angle) * inner, Math.sin(angle) * inner));
    }

    points.forEach((point, index) => {
      if (index === 0) {
        shape.moveTo(point.x, point.y);
      } else {
        shape.lineTo(point.x, point.y);
      }
    });
    shape.closePath();
    return shape;
  };

  const segmentMeshes = [];
  const segmentCount = wheelNodes.length;
  const segmentStep = Math.PI * 2 / segmentCount;
  const startOffset = Math.PI / 2;

  for (let i = 0; i < segmentCount; i += 1) {
    const start = startOffset - i * segmentStep - segmentStep + 0.08;
    const end = startOffset - i * segmentStep - 0.03;
    const geometry = new THREE.ExtrudeGeometry(createSegmentShape(start, end), {
      depth: 0.34,
      bevelEnabled: true,
      bevelSize: 0.035,
      bevelThickness: 0.055,
      bevelSegments: 5,
      curveSegments: 28,
    });
    geometry.center();

    const mesh = new THREE.Mesh(geometry, [baseMaterial.clone(), sideMaterial.clone()]);
    mesh.position.z = -0.1;
    mesh.userData.baseZ = -0.1;
    wheelGroup.add(mesh);
    segmentMeshes.push(mesh);
  }

  const torusMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffd8cf,
    roughness: 0.18,
    metalness: 0,
    transmission: 0.32,
    thickness: 0.8,
    transparent: true,
    opacity: 0.34,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
  });

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.92, 0.025, 16, 180), torusMaterial);
  outerRing.position.z = 0.18;
  wheelGroup.add(outerRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.018, 16, 160), torusMaterial.clone());
  innerRing.material.opacity = 0.26;
  innerRing.position.z = 0.28;
  wheelGroup.add(innerRing);

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.83, 48, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.08,
      metalness: 0,
      transmission: 0.54,
      thickness: 1.4,
      transparent: true,
      opacity: 0.78,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    })
  );
  core.scale.z = 0.2;
  core.position.z = 0.38;
  wheelGroup.add(core);

  const glowSprites = [];
  const glowTexture = (() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    const gradient = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    gradient.addColorStop(0, "rgba(255, 119, 82, 0.82)");
    gradient.addColorStop(0.35, "rgba(255, 146, 117, 0.28)");
    gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(canvas);
  })();

  for (let i = 0; i < segmentCount; i += 1) {
    const angle = startOffset - i * segmentStep - segmentStep / 2;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0xff7752,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }));
    sprite.position.set(Math.cos(angle) * 2.95, Math.sin(angle) * 2.95, 0.65);
    sprite.scale.set(0.58, 0.58, 0.58);
    wheelGroup.add(sprite);
    glowSprites.push(sprite);
  }

  const ribbonMaterial = new THREE.MeshBasicMaterial({
    color: 0xff7752,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  });
  const ribbon = new THREE.Mesh(new THREE.TorusGeometry(2.48, 0.018, 10, 220, Math.PI * 1.42), ribbonMaterial);
  ribbon.rotation.z = -0.35;
  ribbon.position.z = 0.72;
  wheelGroup.add(ribbon);

  const mouse = { x: 0, y: 0 };
  flywheelVisual.addEventListener("pointermove", (event) => {
    const rect = flywheelVisual.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    mouse.y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
  });
  flywheelVisual.addEventListener("pointerleave", () => {
    mouse.x = 0;
    mouse.y = 0;
  });

  let activeIndex = wheelIndex;
  const resize = () => {
    const rect = flywheelVisual.getBoundingClientRect();
    const size = Math.max(1, Math.round(rect.width + 28));
    renderer.setSize(size, size, false);
    camera.aspect = 1;
    camera.updateProjectionMatrix();
  };

  const setActive = (index) => {
    activeIndex = index;
    segmentMeshes.forEach((mesh, meshIndex) => {
      mesh.material[0].copy(meshIndex === activeIndex ? activeMaterial : baseMaterial);
    });
  };

  const animate = () => {
    requestAnimationFrame(animate);
    const time = performance.now() * 0.001;
    wheelGroup.rotation.z += 0.0012;
    wheelGroup.rotation.x += ((-0.72 + mouse.y * 0.08) - wheelGroup.rotation.x) * 0.04;
    wheelGroup.rotation.y += ((mouse.x * 0.1) - wheelGroup.rotation.y) * 0.04;
    ribbon.rotation.z = -0.35 + time * 0.28;
    core.material.opacity = 0.72 + Math.sin(time * 1.6) * 0.04;

    segmentMeshes.forEach((mesh, meshIndex) => {
      const targetZ = meshIndex === activeIndex ? 0.18 : -0.1;
      mesh.position.z += (targetZ - mesh.position.z) * 0.08;
      mesh.rotation.z = Math.sin(time * 0.7 + meshIndex) * 0.004;
    });

    glowSprites.forEach((sprite, spriteIndex) => {
      sprite.material.opacity = spriteIndex === activeIndex ? 0.68 : 0.22 + Math.sin(time * 1.8 + spriteIndex) * 0.04;
      const scale = spriteIndex === activeIndex ? 0.8 : 0.5;
      sprite.scale.setScalar(scale + Math.sin(time * 1.5 + spriteIndex) * 0.03);
    });

    renderer.render(scene, camera);
  };

  const observer = new ResizeObserver(resize);
  observer.observe(flywheelVisual);
  resize();
  setActive(activeIndex);
  animate();

  return { setActive };
};

const loadWheel3d = async () => {
  if (!wheelCanvas || !window.WebGLRenderingContext) return;

  try {
    const THREE = await import("https://unpkg.com/three@0.165.0/build/three.module.js");
    wheel3dApi = initWheel3d(THREE);
    wheel3dApi?.setActive(wheelIndex);
  } catch (error) {
    wheelCanvas.remove();
  }
};

loadWheel3d();
