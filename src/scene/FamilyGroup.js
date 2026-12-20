import * as THREE from 'three';

const TAU = Math.PI * 2;
const FRONT = -1;
const MIN_USER_ZOOM = 0.55;
const MAX_USER_ZOOM = 1.5;

const smoothstep = (edge0, edge1, value) => {
  const t = THREE.MathUtils.clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

export class FamilyGroup {
  constructor(theme = {}) {
    this.group = new THREE.Group();
    this.group.name = 'FamilyGroup';

    this._geometries = new Set();
    this._materials = new Set();
    this._sparkles = [];
    this._animated = [];
    this._enabled = true;
    this._reveal = 1;
    this.userYaw = 0;
    this.userZoom = 1;
    this._accent = new THREE.Color(theme.accent || '#f8d47b');
    this._reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this._unitSphere = this._geometry(new THREE.SphereGeometry(1, 24, 18));
    this._lowSphere = this._geometry(new THREE.SphereGeometry(1, 16, 12));
    this._unitBox = this._geometry(new THREE.BoxGeometry(1, 1, 1));

    this._initMaterials(theme);
    this._initLights();
    this._initBase();

    this.charactersGroup = new THREE.Group();
    this.charactersGroup.name = 'FamilyCharacters';
    this.group.add(this.charactersGroup);

    this.characters = {
      dad: this._buildDad(),
      mom: this._buildMom(),
      brother: this._buildBrother(),
      sister: this._buildSister(),
    };

    for (const character of Object.values(this.characters)) {
      this.charactersGroup.add(character.root);
    }

    this.group.userData.characterNames = Object.keys(this.characters);
  }

  _geometry(geometry) {
    this._geometries.add(geometry);
    return geometry;
  }

  _material(key, color, options = {}) {
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: options.roughness ?? 0.72,
      metalness: options.metalness ?? 0.02,
      emissive: options.emissive ?? color,
      emissiveIntensity: options.emissiveIntensity ?? 0.045,
      flatShading: options.flatShading ?? false,
      transparent: options.transparent ?? false,
      opacity: options.opacity ?? 1,
      side: options.side ?? THREE.FrontSide,
      depthWrite: options.depthWrite ?? true,
    });
    material.name = `Family-${key}`;
    this._materials.add(material);
    this.materials[key] = material;
    return material;
  }

  _initMaterials(theme) {
    this.materials = {};
    const accent = new THREE.Color(theme.accent || '#f8d47b');

    this._material('skin', 0xf0b895, { roughness: 0.78, emissiveIntensity: 0.055 });
    this._material('skinWarm', 0xe1a07e, { roughness: 0.8, emissiveIntensity: 0.045 });
    this._material('skinShade', 0xc98464, { roughness: 0.82, emissiveIntensity: 0.035 });
    this._material('eye', 0x241817, { roughness: 0.36, emissiveIntensity: 0.02 });
    this._material('eyeWhite', 0xfff9ef, { roughness: 0.3, emissiveIntensity: 0.18 });
    this._material('mouth', 0x9e4d55, { roughness: 0.65, emissiveIntensity: 0.03 });

    this._material('dadHair', 0x2d201c, { roughness: 0.58, emissiveIntensity: 0.025 });
    this._material('dadHairGloss', 0x4a3027, { roughness: 0.48, emissiveIntensity: 0.025 });
    this._material('dadShirt', 0xf1e8d9, { roughness: 0.72, emissiveIntensity: 0.06 });
    this._material('dadShirtShade', 0xd8cbb8, { roughness: 0.76, emissiveIntensity: 0.04 });
    this._material('dadPants', 0x26364d, { roughness: 0.76, emissiveIntensity: 0.04 });
    this._material('dadShoes', 0x68462f, { roughness: 0.58, emissiveIntensity: 0.03 });
    this._material('glasses', 0x252329, { roughness: 0.34, metalness: 0.35, emissiveIntensity: 0.02 });
    this._material('gold', 0xe2b55b, { roughness: 0.38, metalness: 0.35, emissiveIntensity: 0.1 });

    this._material('momHair', 0x4a2c25, { roughness: 0.55, emissiveIntensity: 0.035 });
    this._material('momHairGloss', 0x744437, { roughness: 0.45, emissiveIntensity: 0.035 });
    this._material('momDress', 0xa83f63, { roughness: 0.66, emissiveIntensity: 0.055 });
    this._material('momDressDark', 0x7c2d4d, { roughness: 0.72, emissiveIntensity: 0.04 });
    this._material('momShoes', 0x542d3f, { roughness: 0.5, emissiveIntensity: 0.03 });

    this._material('brotherHair', 0x211b1a, { roughness: 0.56, emissiveIntensity: 0.025 });
    this._material('brotherHairGloss', 0x3b2c28, { roughness: 0.48, emissiveIntensity: 0.025 });
    this._material('brotherJersey', 0x315fb2, { roughness: 0.68, emissiveIntensity: 0.065 });
    this._material('brotherTrim', 0xf3bd4e, { roughness: 0.56, emissiveIntensity: 0.08 });
    this._material('brotherShorts', 0x243e75, { roughness: 0.72, emissiveIntensity: 0.045 });
    this._material('brotherSocks', 0xf7f1e8, { roughness: 0.8, emissiveIntensity: 0.055 });
    this._material('brotherSneakers', 0xe8edf7, { roughness: 0.52, emissiveIntensity: 0.07 });
    this._material('jerseyNumber', 0xfff7e7, { roughness: 0.58, emissiveIntensity: 0.12 });

    this._material('sisterHair', 0x3b2723, { roughness: 0.54, emissiveIntensity: 0.035 });
    this._material('sisterHairGloss', 0x633d33, { roughness: 0.46, emissiveIntensity: 0.035 });
    this._material('sisterDress', 0xe58fc0, { roughness: 0.62, emissiveIntensity: 0.07 });
    this._material('sisterDressLight', 0xf8c9e2, { roughness: 0.66, emissiveIntensity: 0.075 });
    this._material('sisterDressDeep', 0xb85b9a, { roughness: 0.66, emissiveIntensity: 0.055 });
    this._material('sisterShoes', 0xf1c6dc, { roughness: 0.5, emissiveIntensity: 0.06 });

    this._material('base', 0x171126, {
      roughness: 0.55,
      metalness: 0.08,
      emissive: 0x2a1d45,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.82,
    });
    this._material('baseGlow', accent, {
      roughness: 0.28,
      metalness: 0.08,
      emissive: accent,
      emissiveIntensity: 0.82,
      transparent: true,
      opacity: 0.58,
    });
    this._material('sparkle', accent, {
      roughness: 0.2,
      emissive: accent,
      emissiveIntensity: 1.35,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
  }

  _initLights() {
    const key = new THREE.DirectionalLight(0xfff2df, 2.1);
    key.position.set(-3.2, 6.2, -5.8);
    key.target.position.set(0, 1.8, 0);
    this.group.add(key, key.target);

    const fill = new THREE.DirectionalLight(0x9fcfff, 0.88);
    fill.position.set(4.5, 3.2, -3.2);
    fill.target.position.set(0, 1.8, 0);
    this.group.add(fill, fill.target);

    const rim = new THREE.DirectionalLight(0xc9a7ff, 0.86);
    rim.position.set(0.5, 4.5, 5.5);
    rim.target.position.set(0, 1.8, 0);
    this.group.add(rim, rim.target);

    const ambient = new THREE.HemisphereLight(0xfff5e8, 0x1d1730, 0.78);
    this.group.add(ambient);
  }

  _initBase() {
    const base = new THREE.Mesh(
      this._geometry(new THREE.CylinderGeometry(1.86, 2.08, 0.11, 56, 1)),
      this.materials.base
    );
    base.name = 'FamilyBase';
    base.position.y = -0.055;
    base.scale.z = 0.72;
    this.group.add(base);

    const glow = new THREE.Mesh(
      this._geometry(new THREE.TorusGeometry(1.88, 0.022, 8, 72)),
      this.materials.baseGlow
    );
    glow.name = 'FamilyBaseGlow';
    glow.rotation.x = Math.PI / 2;
    glow.position.y = 0.012;
    glow.scale.y = 0.72;
    this.group.add(glow);

    for (let index = 0; index < 16; index += 1) {
      const angle = (index / 16) * TAU + 0.19;
      const radius = 1.63 + (index % 3) * 0.1;
      const mesh = new THREE.Mesh(
        this._geometry(new THREE.OctahedronGeometry(0.052, 0)),
        this.materials.sparkle
      );
      const baseY = 0.055 + (index % 4) * 0.025;
      mesh.position.set(Math.cos(angle) * radius, baseY, Math.sin(angle) * radius * 0.72);
      mesh.scale.setScalar(0.78 + (index % 3) * 0.12);
      mesh.rotation.y = angle;
      this.group.add(mesh);
      this._sparkles.push({ mesh, baseY, phase: index * 0.71 });
    }
  }

  _mesh(parent, geometry, material, position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1], name = '') {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    mesh.scale.set(...scale);
    mesh.name = name;
    parent.add(mesh);
    return mesh;
  }

  _ellipsoid(parent, material, position, scale, rotation = [0, 0, 0], name = '', low = false) {
    return this._mesh(
      parent,
      low ? this._lowSphere : this._unitSphere,
      material,
      position,
      rotation,
      scale,
      name
    );
  }

  _box(parent, material, position, scale, rotation = [0, 0, 0], name = '') {
    return this._mesh(parent, this._unitBox, material, position, rotation, scale, name);
  }

  _capsule(parent, material, position, radius, length, rotation = [0, 0, 0], name = '') {
    const geometry = this._geometry(new THREE.CapsuleGeometry(radius, length, 8, 18));
    return this._mesh(parent, geometry, material, position, rotation, [1, 1, 1], name);
  }

  _cylinder(parent, material, position, radiusTop, radiusBottom, height, rotation = [0, 0, 0], name = '', segments = 24) {
    const geometry = this._geometry(
      new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments, 1, false)
    );
    return this._mesh(parent, geometry, material, position, rotation, [1, 1, 1], name);
  }

  _torus(parent, material, position, radius, tube, rotation = [0, 0, 0], arc = TAU, name = '') {
    const geometry = this._geometry(new THREE.TorusGeometry(radius, tube, 8, 28, arc));
    return this._mesh(parent, geometry, material, position, rotation, [1, 1, 1], name);
  }

  _addFace(parent, centerY, radius, options = {}) {
    const skin = options.skin || this.materials.skin;
    const hair = options.hair || this.materials.dadHair;
    const front = -radius * 0.95;

    this._ellipsoid(
      parent,
      skin,
      [0, centerY, 0],
      [radius, radius * 1.07, radius * 0.94],
      [0, 0, 0],
      'Head'
    );
    this._ellipsoid(parent, skin, [-radius * 0.97, centerY - 0.01, 0.01], [0.075, 0.105, 0.06], [0, 0, 0], 'LeftEar', true);
    this._ellipsoid(parent, skin, [radius * 0.97, centerY - 0.01, 0.01], [0.075, 0.105, 0.06], [0, 0, 0], 'RightEar', true);

    const eyeX = radius * 0.36;
    const eyeY = centerY + radius * 0.07;
    const eyeZ = front - 0.012;
    for (const side of [-1, 1]) {
      this._ellipsoid(
        parent,
        this.materials.eye,
        [side * eyeX, eyeY, eyeZ],
        [radius * 0.095, radius * 0.13, radius * 0.045],
        [0, 0, 0],
        'Eye',
        true
      );
      this._ellipsoid(
        parent,
        this.materials.eyeWhite,
        [side * eyeX - radius * 0.025, eyeY + radius * 0.045, eyeZ - 0.02],
        [radius * 0.026, radius * 0.034, radius * 0.018],
        [0, 0, 0],
        'EyeHighlight',
        true
      );
      this._box(
        parent,
        hair,
        [side * eyeX, centerY + radius * 0.31, eyeZ - 0.005],
        [radius * 0.28, radius * 0.035, 0.018],
        [0, 0, side * -0.07],
        'Eyebrow'
      );
    }

    this._ellipsoid(
      parent,
      options.noseMaterial || this.materials.skinWarm,
      [0, centerY - radius * 0.1, front - radius * 0.07],
      [radius * 0.09, radius * 0.1, radius * 0.12],
      [0, 0, 0],
      'Nose',
      true
    );

    const smileCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-radius * 0.22, centerY - radius * 0.27, front - 0.012),
      new THREE.Vector3(0, centerY - radius * 0.4, front - 0.035),
      new THREE.Vector3(radius * 0.22, centerY - radius * 0.27, front - 0.012)
    );
    const smile = this._mesh(
      parent,
      this._geometry(new THREE.TubeGeometry(smileCurve, 10, radius * 0.027, 6, false)),
      this.materials.mouth,
      [0, 0, 0],
      [0, 0, 0],
      [1, 1, 1],
      'Smile'
    );
    smile.renderOrder = 2;

    if (options.glasses) {
      const lensY = centerY + radius * 0.07;
      const lensZ = front - radius * 0.09;
      const lensRadius = radius * 0.25;
      for (const side of [-1, 1]) {
        this._torus(
          parent,
          this.materials.glasses,
          [side * radius * 0.35, lensY, lensZ],
          lensRadius,
          radius * 0.035,
          [0, 0, 0],
          TAU,
          'GlassesFrame'
        );
        this._box(
          parent,
          this.materials.glasses,
          [side * radius * 0.96, lensY + radius * 0.015, lensZ + radius * 0.19],
          [radius * 0.44, radius * 0.035, radius * 0.035],
          [0, 0, 0],
          'GlassesTemple'
        );
      }
      this._box(
        parent,
        this.materials.glasses,
        [0, lensY + radius * 0.015, lensZ],
        [radius * 0.17, radius * 0.035, radius * 0.035],
        [0, 0, 0],
        'GlassesBridge'
      );
    }
  }

  _addHairCap(parent, centerY, radius, material, thetaLength = Math.PI * 0.43) {
    const geometry = this._geometry(
      new THREE.SphereGeometry(radius * 1.075, 24, 16, 0, TAU, 0, thetaLength)
    );
    const cap = this._mesh(
      parent,
      geometry,
      material,
      [0, centerY + radius * 0.055, 0.015],
      [0, 0, 0],
      [1.02, 1.03, 1.03],
      'HairCap'
    );
    this._ellipsoid(
      parent,
      material,
      [0, centerY + radius * 0.02, radius * 0.34],
      [radius * 1.01, radius * 0.97, radius * 0.62],
      [0, 0, 0],
      'HairBackShell'
    );
    return cap;
  }

  _addShortHair(parent, centerY, radius, style = 'swept') {
    const hair = this.materials.dadHair;
    const gloss = this.materials.dadHairGloss;
    this._addHairCap(parent, centerY, radius, hair, Math.PI * 0.43);

    if (style === 'bangs') {
      this._ellipsoid(
        parent,
        hair,
        [0, centerY + radius * 0.34, -radius * 0.86],
        [radius * 0.74, radius * 0.16, radius * 0.18],
        [0, 0, 0],
        'StraightBangs'
      );
      for (const side of [-1, 1]) {
        this._ellipsoid(
          parent,
          hair,
          [side * radius * 0.76, centerY + radius * 0.05, -radius * 0.37],
          [radius * 0.16, radius * 0.43, radius * 0.25],
          [0, 0, side * 0.08],
          'SideHair'
        );
      }
      this._ellipsoid(
        parent,
        gloss,
        [-radius * 0.2, centerY + radius * 0.55, -radius * 0.34],
        [radius * 0.34, radius * 0.11, radius * 0.16],
        [0.12, 0, -0.22],
        'HairHighlight',
        true
      );
      return;
    }

    this._ellipsoid(
      parent,
      gloss,
      [-radius * 0.16, centerY + radius * 0.57, -radius * 0.23],
      [radius * 0.46, radius * 0.17, radius * 0.26],
      [0.08, 0, -0.22],
      'SweptHair'
    );
    for (const side of [-1, 1]) {
      this._ellipsoid(
        parent,
        hair,
        [side * radius * 0.83, centerY + radius * 0.06, -radius * 0.25],
        [radius * 0.14, radius * 0.34, radius * 0.21],
        [0, 0, side * 0.06],
        'ShortSideHair'
      );
    }
  }

  _addLongHair(parent, centerY, radius, options = {}) {
    const wavy = options.wavy === true;
    const hair = wavy ? this.materials.momHair : this.materials.sisterHair;
    const gloss = wavy ? this.materials.momHairGloss : this.materials.sisterHairGloss;
    this._addHairCap(parent, centerY, radius, hair, Math.PI * 0.44);

    if (!wavy) {
      this._ellipsoid(
        parent,
        hair,
        [0, centerY + radius * 0.31, -radius * 0.88],
        [radius * 0.76, radius * 0.16, radius * 0.17],
        [0, 0, 0],
        'StraightBangs'
      );
      for (const side of [-1, 1]) {
        this._ellipsoid(
          parent,
          hair,
          [side * radius * 0.76, centerY + radius * 0.01, -radius * 0.32],
          [radius * 0.15, radius * 0.42, radius * 0.24],
          [0, 0, side * 0.05],
          'BangsSide'
        );
        this._capsule(
          parent,
          hair,
          [side * radius * 0.84, centerY - radius * 0.84, -radius * 0.42],
          radius * 0.2,
          radius * 1.48,
          [0, 0, side * 0.035],
          'LongSideHair'
        );
        this._ellipsoid(
          parent,
          hair,
          [side * radius * 0.86, centerY - radius * 1.4, -radius * 0.34],
          [radius * 0.23, radius * 0.36, radius * 0.2],
          [0, 0, 0],
          'LongHairTip'
        );
      }
      this._ellipsoid(
        parent,
        hair,
        [0, centerY - radius * 0.66, radius * 0.25],
        [radius * 0.62, radius * 1.08, radius * 0.31],
        [0, 0, 0],
        'BackHair'
      );
      this._ellipsoid(
        parent,
        gloss,
        [-radius * 0.25, centerY + radius * 0.53, -radius * 0.35],
        [radius * 0.36, radius * 0.11, radius * 0.16],
        [0.08, 0, -0.18],
        'HairHighlight',
        true
      );
      return;
    }

    for (const side of [-1, 1]) {
      this._ellipsoid(
        parent,
        gloss,
        [side * radius * 0.28, centerY + radius * 0.55, -radius * 0.37],
        [radius * 0.48, radius * 0.17, radius * 0.2],
        [0, 0, side * 0.28],
        'PartedHair',
        true
      );
    }

    this._ellipsoid(
      parent,
      hair,
      [0, centerY - radius * 0.62, radius * 0.26],
      [radius * 0.72, radius * 1.12, radius * 0.34],
      [0, 0, 0],
      'BackHair'
    );

    for (const side of [-1, 1]) {
      const points = [];
      const highlightPoints = [];
      for (let index = 0; index < 9; index += 1) {
        const y = centerY - radius * 0.08 - index * radius * 0.24;
        const wave = Math.sin(index * 1.58 + (side > 0 ? 0.4 : 0)) * radius * 0.22;
        const z = -radius * 0.42 + Math.sin(index * 1.35 + 0.7) * radius * 0.13;
        const x = side * (radius * 0.84 + wave);
        points.push(new THREE.Vector3(x, y, z));
        highlightPoints.push(new THREE.Vector3(x + side * radius * 0.025, y, z - radius * 0.105));
      }
      const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
      this._mesh(
        parent,
        this._geometry(new THREE.TubeGeometry(curve, 30, radius * 0.18, 8, false)),
        hair,
        [0, 0, 0],
        [0, 0, 0],
        [1, 1, 1],
        'WavyHairCurl'
      );
      const highlightCurve = new THREE.CatmullRomCurve3(highlightPoints, false, 'centripetal');
      this._mesh(
        parent,
        this._geometry(new THREE.TubeGeometry(highlightCurve, 30, radius * 0.055, 6, false)),
        gloss,
        [0, 0, 0],
        [0, 0, 0],
        [1, 1, 1],
        'WavyHairHighlight'
      );
      const tip = points[points.length - 1];
      this._ellipsoid(
        parent,
        hair,
        [tip.x, tip.y - radius * 0.06, tip.z],
        [radius * 0.27, radius * 0.36, radius * 0.25],
        [0.1, 0, side * 0.16],
        'HairCurlTip'
      );
    }
  }

  _addArm(parent, options) {
    const {
      side,
      shoulderX,
      shoulderY,
      sleeveMaterial,
      sleeveRatio = 0.38,
      radius = 0.115,
      upperLength = 0.42,
      lowerLength = 0.45,
      angle = side * 0.14,
      forearmAngle = 0,
      handMaterial = this.materials.skin,
    } = options;

    const pivot = new THREE.Group();
    pivot.name = side < 0 ? 'LeftArm' : 'RightArm';
    pivot.position.set(shoulderX, shoulderY, 0);
    pivot.rotation.z = angle;
    parent.add(pivot);

    const sleeveLength = upperLength * sleeveRatio;
    if (sleeveLength > 0.02) {
      this._capsule(
        pivot,
        sleeveMaterial,
        [0, -sleeveLength * 0.5, 0],
        radius * 1.06,
        Math.max(0.02, sleeveLength - radius * 2),
        [0, 0, 0],
        'Sleeve'
      );
    }
    const upperSkinLength = Math.max(0.08, upperLength - sleeveLength);
    this._capsule(
      pivot,
      this.materials.skin,
      [0, -(sleeveLength + upperSkinLength * 0.5), 0],
      radius * 0.88,
      Math.max(0.02, upperSkinLength - radius * 1.76),
      [0, 0, 0],
      'UpperArm'
    );

    const forearm = new THREE.Group();
    forearm.position.set(0, -upperLength, 0);
    forearm.rotation.z = forearmAngle;
    pivot.add(forearm);

    this._capsule(
      forearm,
      this.materials.skin,
      [0, -lowerLength * 0.5, 0],
      radius * 0.8,
      Math.max(0.02, lowerLength - radius * 1.6),
      [0, 0, 0],
      'Forearm'
    );
    this._ellipsoid(
      forearm,
      handMaterial,
      [0, -lowerLength - radius * 0.1, 0],
      [radius * 0.92, radius * 1.08, radius * 0.8],
      [0, 0, 0],
      'Hand'
    );
    return { pivot, forearm };
  }

  _addPuffSleeve(parent, side, x, y, material, scale = [0.21, 0.22, 0.2]) {
    this._ellipsoid(
      parent,
      material,
      [side * x, y, 0],
      scale,
      [0, 0, side * 0.12],
      'PuffSleeve'
    );
  }

  _addJerseyNumber(parent, centerX, centerY, z) {
    const width = 0.125;
    const height = 0.24;
    const thickness = 0.022;
    const bar = 0.038;
    const material = this.materials.jerseyNumber;
    const add = (screenX, y, w, h) =>
      this._box(
        parent,
        material,
        [centerX - screenX, y, z],
        [w, h, thickness],
        [0, 0, 0],
        'JerseyNumber'
      );

    const twoX = -0.095;
    add(twoX, centerY + height / 2, width, bar);
    add(twoX + width / 2 - bar / 2, centerY + height / 4, bar, height / 2);
    add(twoX, centerY, width, bar);
    add(twoX - width / 2 + bar / 2, centerY - height / 4, bar, height / 2);
    add(twoX, centerY - height / 2, width, bar);

    const threeX = 0.095;
    add(threeX, centerY + height / 2, width, bar);
    add(threeX + width / 2 - bar / 2, centerY + height / 4, bar, height / 2);
    add(threeX, centerY, width, bar);
    add(threeX + width / 2 - bar / 2, centerY - height / 4, bar, height / 2);
    add(threeX, centerY - height / 2, width, bar);
  }

  _buildDad() {
    const root = new THREE.Group();
    root.name = 'Dad';
    root.position.set(-1.24, 0, 0.34);
    root.userData.character = 'dad';

    for (const side of [-1, 1]) {
      this._capsule(
        root,
        this.materials.dadPants,
        [side * 0.19, 0.82, 0],
        0.155,
        0.7,
        [0, 0, side * 0.015],
        'TrouserLeg'
      );
      this._ellipsoid(
        root,
        this.materials.dadShoes,
        [side * 0.2, 0.14, -0.08],
        [0.18, 0.12, 0.3],
        [0, 0, 0],
        'Shoe'
      );
    }
    this._ellipsoid(root, this.materials.dadPants, [0, 1.34, 0], [0.4, 0.28, 0.27], [0, 0, 0], 'Hips');

    const torso = this._capsule(root, this.materials.dadShirt, [0, 1.94, 0], 0.34, 0.5, [0, 0, 0], 'Shirt');
    torso.scale.set(1.04, 1, 0.72);

    this._torus(
      root,
      this.materials.dadShirtShade,
      [0, 2.36, 0.03],
      0.175,
      0.035,
      [Math.PI / 2, 0, 0],
      TAU,
      'Collar'
    );
    this._box(root, this.materials.dadShirtShade, [0, 1.94, -0.25], [0.048, 0.73, 0.024], [0, 0, 0], 'ButtonPlacket');
    for (let index = 0; index < 4; index += 1) {
      this._ellipsoid(
        root,
        this.materials.dadShirtShade,
        [0, 2.2 - index * 0.17, -0.275],
        [0.032, 0.032, 0.018],
        [0, 0, 0],
        'Button',
        true
      );
    }
    this._box(root, this.materials.dadShirtShade, [0.2, 1.91, -0.235], [0.12, 0.12, 0.022], [0, 0, 0], 'ChestPocket');

    const leftArm = this._addArm(root, {
      side: -1,
      shoulderX: -0.43,
      shoulderY: 2.19,
      sleeveMaterial: this.materials.dadShirt,
      sleeveRatio: 0.52,
      radius: 0.125,
      upperLength: 0.44,
      lowerLength: 0.47,
      angle: -0.12,
      forearmAngle: -0.06,
    });
    const rightArm = this._addArm(root, {
      side: 1,
      shoulderX: 0.43,
      shoulderY: 2.19,
      sleeveMaterial: this.materials.dadShirt,
      sleeveRatio: 0.52,
      radius: 0.125,
      upperLength: 0.44,
      lowerLength: 0.47,
      angle: -0.26,
      forearmAngle: 0.1,
    });

    this._cylinder(root, this.materials.skin, [0, 2.45, 0], 0.14, 0.15, 0.18, [0, 0, 0], 'Neck', 18);
    const headY = 2.82;
    const radius = 0.43;
    this._addFace(root, headY, radius, {
      skin: this.materials.skin,
      hair: this.materials.dadHair,
      glasses: true,
    });
    this._addShortHair(root, headY, radius, 'swept');

    this._animated.push({
      root,
      baseY: 0,
      phase: 0.4,
      sway: 0.014,
      bob: 0.012,
      wave: rightArm,
      waveBase: -0.26,
      waveAmplitude: 0.055,
      waveSpeed: 1.25,
    });
    this._animated.push({
      root,
      baseY: 0,
      phase: 1.1,
      sway: -0.008,
      bob: 0.008,
      wave: leftArm,
      waveBase: -0.12,
      waveAmplitude: 0.025,
      waveSpeed: 1.05,
    });
    return { root };
  }

  _buildMom() {
    const root = new THREE.Group();
    root.name = 'Mom';
    root.position.set(1.24, 0, 0.34);
    root.userData.character = 'mom';

    for (const side of [-1, 1]) {
      this._ellipsoid(
        root,
        this.materials.momShoes,
        [side * 0.2, 0.14, -0.11],
        [0.18, 0.12, 0.29],
        [0, 0, 0],
        'Shoe'
      );
    }

    const dressProfile = [
      new THREE.Vector2(0.82, 0),
      new THREE.Vector2(0.88, 0.11),
      new THREE.Vector2(0.76, 0.34),
      new THREE.Vector2(0.61, 0.66),
      new THREE.Vector2(0.47, 0.98),
      new THREE.Vector2(0.35, 1.2),
      new THREE.Vector2(0.31, 1.3),
    ];
    const skirt = this._mesh(
      root,
      this._geometry(new THREE.LatheGeometry(dressProfile, 28)),
      this.materials.momDress,
      [0, 0.16, 0],
      [0, 0, 0],
      [1, 1, 0.82],
      'DressSkirt'
    );
    skirt.material.side = THREE.DoubleSide;

    const bodice = this._capsule(root, this.materials.momDressDark, [0, 1.73, 0], 0.3, 0.31, [0, 0, 0], 'DressBodice');
    bodice.scale.set(1.02, 1, 0.7);

    this._torus(
      root,
      this.materials.gold,
      [0, 1.43, 0],
      0.34,
      0.043,
      [Math.PI / 2, 0, 0],
      TAU,
      'WaistBelt'
    );
    this._torus(
      root,
      this.materials.gold,
      [0, 2.11, -0.02],
      0.17,
      0.022,
      [Math.PI / 2, 0, 0],
      Math.PI * 1.45,
      'Necklace'
    );
    this._ellipsoid(root, this.materials.gold, [0, 2.08, -0.235], [0.045, 0.065, 0.03], [0, 0, 0], 'Pendant', true);

    this._addPuffSleeve(root, -1, 0.37, 2.03, this.materials.momDress);
    this._addPuffSleeve(root, 1, 0.37, 2.03, this.materials.momDress);

    const leftArm = this._addArm(root, {
      side: -1,
      shoulderX: -0.43,
      shoulderY: 2.04,
      sleeveMaterial: this.materials.momDress,
      sleeveRatio: 0.12,
      radius: 0.108,
      upperLength: 0.41,
      lowerLength: 0.45,
      angle: 0.34,
      forearmAngle: 0.06,
    });
    const rightArm = this._addArm(root, {
      side: 1,
      shoulderX: 0.43,
      shoulderY: 2.04,
      sleeveMaterial: this.materials.momDress,
      sleeveRatio: 0.12,
      radius: 0.108,
      upperLength: 0.41,
      lowerLength: 0.45,
      angle: 0.13,
      forearmAngle: -0.04,
    });

    this._cylinder(root, this.materials.skin, [0, 2.19, 0], 0.13, 0.14, 0.17, [0, 0, 0], 'Neck', 18);
    const headY = 2.55;
    const radius = 0.4;
    this._addFace(root, headY, radius, {
      skin: this.materials.skin,
      hair: this.materials.momHair,
      noseMaterial: this.materials.skinWarm,
    });
    this._addLongHair(root, headY, radius, { wavy: true });

    this._animated.push({
      root,
      baseY: 0,
      phase: 1.8,
      sway: -0.012,
      bob: 0.011,
      wave: leftArm,
      waveBase: 0.34,
      waveAmplitude: 0.035,
      waveSpeed: 1.15,
    });
    this._animated.push({
      root,
      baseY: 0,
      phase: 2.4,
      sway: 0.009,
      bob: 0.008,
      wave: rightArm,
      waveBase: 0.13,
      waveAmplitude: 0.025,
      waveSpeed: 1.05,
    });
    return { root };
  }

  _buildBrother() {
    const root = new THREE.Group();
    root.name = 'Brother';
    root.position.set(-0.42, 0, -0.66);
    root.userData.character = 'brother';

    for (const side of [-1, 1]) {
      this._capsule(
        root,
        this.materials.skin,
        [side * 0.16, 0.55, 0],
        0.105,
        0.48,
        [0, 0, side * 0.015],
        'Leg'
      );
      this._cylinder(root, this.materials.brotherSocks, [side * 0.17, 0.26, 0], 0.105, 0.11, 0.18, [0, 0, 0], 'Sock', 16);
      this._ellipsoid(
        root,
        this.materials.brotherSneakers,
        [side * 0.18, 0.12, -0.08],
        [0.17, 0.11, 0.27],
        [0, 0, 0],
        'Sneaker'
      );
      this._box(root, this.materials.brotherJersey, [side * 0.18, 0.145, -0.27], [0.18, 0.045, 0.08], [0.08, 0, 0], 'SneakerAccent');
      this._capsule(
        root,
        this.materials.brotherShorts,
        [side * 0.17, 0.96, 0],
        0.185,
        0.24,
        [0, 0, side * 0.04],
        'ShortsLeg'
      );
    }
    this._ellipsoid(root, this.materials.brotherShorts, [0, 1.12, 0], [0.38, 0.26, 0.27], [0, 0, 0], 'ShortsHip');

    const jersey = this._capsule(root, this.materials.brotherJersey, [0, 1.63, 0], 0.3, 0.39, [0, 0, 0], 'BasketballJersey');
    jersey.scale.set(1.03, 1, 0.67);
    this._torus(
      root,
      this.materials.brotherTrim,
      [0, 1.99, 0.01],
      0.165,
      0.032,
      [Math.PI / 2, 0, 0],
      TAU,
      'JerseyNeckTrim'
    );
    for (const side of [-1, 1]) {
      this._torus(
        root,
        this.materials.brotherTrim,
        [side * 0.32, 1.82, 0],
        0.135,
        0.027,
        [0, Math.PI / 2, 0],
        Math.PI * 1.5,
        'ArmholeTrim'
      );
      this._box(root, this.materials.brotherTrim, [side * 0.34, 1.24, -0.01], [0.035, 0.36, 0.3], [0, 0, side * 0.05], 'ShortsStripe');
    }
    this._addJerseyNumber(root, 0, 1.62, -0.207);

    const leftArm = this._addArm(root, {
      side: -1,
      shoulderX: -0.37,
      shoulderY: 1.84,
      sleeveMaterial: this.materials.brotherJersey,
      sleeveRatio: 0.06,
      radius: 0.105,
      upperLength: 0.38,
      lowerLength: 0.41,
      angle: -0.42,
      forearmAngle: -0.1,
    });
    const rightArm = this._addArm(root, {
      side: 1,
      shoulderX: 0.37,
      shoulderY: 1.84,
      sleeveMaterial: this.materials.brotherJersey,
      sleeveRatio: 0.06,
      radius: 0.105,
      upperLength: 0.38,
      lowerLength: 0.41,
      angle: 0.38,
      forearmAngle: 0.16,
    });

    this._cylinder(root, this.materials.skin, [0, 2.02, 0], 0.12, 0.13, 0.16, [0, 0, 0], 'Neck', 18);
    const headY = 2.33;
    const radius = 0.38;
    this._addFace(root, headY, radius, {
      skin: this.materials.skin,
      hair: this.materials.brotherHair,
    });
    this._addHairCap(root, headY, radius, this.materials.brotherHair, Math.PI * 0.43);
    this._ellipsoid(
      root,
      this.materials.brotherHair,
      [0, headY + radius * 0.33, -radius * 0.86],
      [radius * 0.76, radius * 0.16, radius * 0.18],
      [0, 0, 0],
      'StraightBangs'
    );
    for (const side of [-1, 1]) {
      this._ellipsoid(
        root,
        this.materials.brotherHair,
        [side * radius * 0.76, headY + radius * 0.02, -radius * 0.35],
        [radius * 0.16, radius * 0.42, radius * 0.25],
        [0, 0, side * 0.07],
        'ShortSideHair'
      );
    }
    this._ellipsoid(
      root,
      this.materials.brotherHairGloss,
      [-radius * 0.22, headY + radius * 0.53, -radius * 0.34],
      [radius * 0.34, radius * 0.1, radius * 0.16],
      [0.1, 0, -0.22],
      'HairHighlight',
      true
    );

    this._animated.push({
      root,
      baseY: 0,
      phase: 2.9,
      sway: 0.018,
      bob: 0.016,
      wave: rightArm,
      waveBase: 0.38,
      waveAmplitude: 0.095,
      waveSpeed: 1.65,
    });
    this._animated.push({
      root,
      baseY: 0,
      phase: 3.3,
      sway: -0.01,
      bob: 0.01,
      wave: leftArm,
      waveBase: -0.42,
      waveAmplitude: 0.04,
      waveSpeed: 1.45,
    });
    return { root };
  }

  _buildSister() {
    const root = new THREE.Group();
    root.name = 'Sister';
    root.position.set(0.48, 0, -0.66);
    root.userData.character = 'sister';

    for (const side of [-1, 1]) {
      this._ellipsoid(
        root,
        this.materials.sisterShoes,
        [side * 0.13, 0.12, -0.07],
        [0.135, 0.085, 0.21],
        [0, 0, 0],
        'Shoe'
      );
    }

    this._cylinder(
      root,
      this.materials.sisterDressDeep,
      [0, 0.58, 0],
      0.39,
      0.58,
      0.58,
      [0, 0, 0],
      'PrincessSkirtBottom',
      28
    );
    this._cylinder(
      root,
      this.materials.sisterDressLight,
      [0, 0.93, 0],
      0.31,
      0.5,
      0.5,
      [0, 0, 0],
      'PrincessSkirtMiddle',
      28
    );
    this._cylinder(
      root,
      this.materials.sisterDress,
      [0, 1.23, 0],
      0.255,
      0.405,
      0.42,
      [0, 0, 0],
      'PrincessSkirtTop',
      28
    );

    for (const [radius, y, material] of [
      [0.57, 0.29, this.materials.sisterDressLight],
      [0.49, 0.68, this.materials.sisterDress],
      [0.395, 0.99, this.materials.sisterDressLight],
    ]) {
      this._torus(
        root,
        material,
        [0, y, 0],
        radius,
        0.025,
        [Math.PI / 2, 0, 0],
        TAU,
        'SkirtRuffle'
      );
    }

    const bodice = this._capsule(root, this.materials.sisterDress, [0, 1.55, 0], 0.235, 0.27, [0, 0, 0], 'PrincessBodice');
    bodice.scale.set(1, 1, 0.68);
    this._torus(
      root,
      this.materials.gold,
      [0, 1.3, 0],
      0.255,
      0.028,
      [Math.PI / 2, 0, 0],
      TAU,
      'Sash'
    );
    for (const side of [-1, 1]) {
      this._ellipsoid(
        root,
        this.materials.sisterDressLight,
        [side * 0.09, 1.3, -0.205],
        [0.105, 0.075, 0.045],
        [0, 0, side * 0.3],
        'WaistBow'
      );
    }
    this._ellipsoid(root, this.materials.gold, [0, 1.3, -0.235], [0.05, 0.05, 0.038], [0, 0, 0], 'BowKnot', true);

    this._addPuffSleeve(root, -1, 0.31, 1.74, this.materials.sisterDressLight, [0.145, 0.16, 0.145]);
    this._addPuffSleeve(root, 1, 0.31, 1.74, this.materials.sisterDressLight, [0.145, 0.16, 0.145]);

    const leftArm = this._addArm(root, {
      side: -1,
      shoulderX: -0.33,
      shoulderY: 1.74,
      sleeveMaterial: this.materials.sisterDressLight,
      sleeveRatio: 0.06,
      radius: 0.078,
      upperLength: 0.32,
      lowerLength: 0.34,
      angle: -0.34,
      forearmAngle: -0.08,
    });
    const rightArm = this._addArm(root, {
      side: 1,
      shoulderX: 0.33,
      shoulderY: 1.74,
      sleeveMaterial: this.materials.sisterDressLight,
      sleeveRatio: 0.06,
      radius: 0.078,
      upperLength: 0.32,
      lowerLength: 0.34,
      angle: 0.36,
      forearmAngle: 0.1,
    });

    this._cylinder(root, this.materials.skin, [0, 1.91, 0], 0.085, 0.095, 0.12, [0, 0, 0], 'Neck', 18);
    const headY = 2.15;
    const radius = 0.33;
    this._addFace(root, headY, radius, {
      skin: this.materials.skin,
      hair: this.materials.sisterHair,
      noseMaterial: this.materials.skinWarm,
    });
    this._addLongHair(root, headY, radius, { wavy: false });

    for (const [x, y, scale] of [
      [-0.1, 2.46, 0.04],
      [0, 2.5, 0.052],
      [0.1, 2.46, 0.04],
    ]) {
      this._ellipsoid(root, this.materials.gold, [x, y, -0.02], [scale, scale, scale * 0.8], [0, 0, 0], 'TiaraGem', true);
    }
    this._torus(
      root,
      this.materials.gold,
      [0, 2.43, -0.01],
      0.125,
      0.017,
      [Math.PI / 2, 0, 0],
      Math.PI,
      'TiaraBand'
    );

    this._animated.push({
      root,
      baseY: 0,
      phase: 4.1,
      sway: 0.024,
      bob: 0.018,
      wave: rightArm,
      waveBase: 0.36,
      waveAmplitude: 0.085,
      waveSpeed: 1.75,
    });
    this._animated.push({
      root,
      baseY: 0,
      phase: 4.6,
      sway: -0.016,
      bob: 0.012,
      wave: leftArm,
      waveBase: -0.34,
      waveAmplitude: 0.055,
      waveSpeed: 1.55,
    });
    return { root };
  }

  setAccent(color) {
    this._accent.set(color);
    this.materials.baseGlow.color.copy(this._accent);
    this.materials.baseGlow.emissive.copy(this._accent);
    this.materials.sparkle.color.copy(this._accent);
    this.materials.sparkle.emissive.copy(this._accent);
  }

  setVisible(visible) {
    this._enabled = Boolean(visible);
    this.group.visible = this._enabled && this._reveal > 0.01;
  }

  rotateBy(deltaYaw) {
    if (!Number.isFinite(deltaYaw)) return;
    this.userYaw = THREE.MathUtils.euclideanModulo(
      this.userYaw + deltaYaw + Math.PI,
      TAU
    ) - Math.PI;
  }

  zoomBy(factor) {
    if (!Number.isFinite(factor) || factor <= 0) return;
    this.userZoom = THREE.MathUtils.clamp(this.userZoom * factor, MIN_USER_ZOOM, MAX_USER_ZOOM);
  }

  resetUserTransform() {
    this.userYaw = 0;
    this.userZoom = 1;
  }

  update(elapsed, dt, camera, introProgress = 1) {
    const reveal = smoothstep(0.18, 0.86, introProgress);
    this._reveal = reveal;
    this.group.visible = this._enabled && reveal > 0.01;
    if (!this.group.visible) return;

    const aspect = camera?.aspect || 1;
    const compact = aspect < 0.78;
    const medium = !compact && aspect < 1.16;
    const anchorX = compact ? 2.34 : medium ? 4.95 : 6.45;
    const anchorTowardCamera = compact ? 2.4 : medium ? 1.1 : 0.55;
    const layoutScale = compact ? 0.8 : medium ? 1.08 : 1.28;
    const revealScale = 0.88 + 0.12 * reveal;

    if (camera) {
      camera.updateMatrixWorld();
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      right.y = 0;
      right.normalize();
      const toCamera = new THREE.Vector3(camera.position.x, 0, camera.position.z);
      if (toCamera.lengthSq() < 0.0001) toCamera.set(0, 0, 1);
      toCamera.normalize();

      this.group.position.set(
        right.x * anchorX + toCamera.x * anchorTowardCamera,
        0,
        right.z * anchorX + toCamera.z * anchorTowardCamera
      );
      this.group.rotation.y = Math.atan2(-toCamera.x, -toCamera.z);
    }
    this.charactersGroup.rotation.y = this.userYaw;
    this.group.scale.setScalar(layoutScale * revealScale * this.userZoom);

    const motion = this._reducedMotion ? 0 : 1;
    for (const item of this._animated) {
      const wave = Math.sin(elapsed * item.waveSpeed + item.phase);
      item.root.position.y = item.baseY + wave * item.bob * motion;
      item.root.rotation.z = Math.sin(elapsed * 0.9 + item.phase) * item.sway * motion;
      item.wave.pivot.rotation.z =
        item.waveBase + Math.sin(elapsed * item.waveSpeed + item.phase + 0.7) * item.waveAmplitude * motion;
      item.wave.forearm.rotation.z =
        Math.sin(elapsed * item.waveSpeed * 0.72 + item.phase + 1.2) * 0.035 * motion;
    }

    for (const sparkle of this._sparkles) {
      const pulse = 0.82 + Math.sin(elapsed * 1.8 + sparkle.phase) * 0.18 * motion;
      sparkle.mesh.scale.setScalar(pulse);
      sparkle.mesh.position.y = sparkle.baseY + Math.sin(elapsed * 1.35 + sparkle.phase) * 0.018 * motion;
      sparkle.mesh.rotation.y += dt * 0.38 * motion;
    }
  }

  dispose() {
    for (const geometry of this._geometries) geometry.dispose();
    for (const material of this._materials) material.dispose();
    this._geometries.clear();
    this._materials.clear();
    this._sparkles.length = 0;
    this._animated.length = 0;
  }
}
