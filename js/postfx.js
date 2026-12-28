import * as THREE from '../vendor/three.module.min.js';

export class PartyPostFX {
  constructor(renderer, width, height) {
    this.renderer = renderer;
    this.orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const opts = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type: THREE.HalfFloatType };
    this.sceneRT = new THREE.WebGLRenderTarget(width, height, opts);
    const bw = Math.max(2, Math.floor(width / 2));
    const bh = Math.max(2, Math.floor(height / 2));
    this.bloomA = new THREE.WebGLRenderTarget(bw, bh, opts);
    this.bloomB = new THREE.WebGLRenderTarget(bw, bh, opts);

    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

    this.brightMat = new THREE.ShaderMaterial({
      uniforms: { tScene: { value: null }, uThresh: { value: 1.0 } },
      vertexShader: vs,
      fragmentShader: `
        uniform sampler2D tScene;
        uniform float uThresh;
        varying vec2 vUv;
        void main() {
          vec3 c = texture2D(tScene, vUv).rgb;
          float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
          gl_FragColor = vec4(c * smoothstep(uThresh, uThresh + 0.4, lum), 1.0);
        }
      `,
    });

    this.blurMat = new THREE.ShaderMaterial({
      uniforms: { tInput: { value: null }, uDir: { value: new THREE.Vector2(1 / bw, 0) } },
      vertexShader: vs,
      fragmentShader: `
        uniform sampler2D tInput;
        uniform vec2 uDir;
        varying vec2 vUv;
        void main() {
          vec3 s = texture2D(tInput, vUv).rgb * 0.227027;
          s += texture2D(tInput, vUv + uDir * 1.3846).rgb * 0.316216;
          s += texture2D(tInput, vUv - uDir * 1.3846).rgb * 0.316216;
          s += texture2D(tInput, vUv + uDir * 3.2307).rgb * 0.070270;
          s += texture2D(tInput, vUv - uDir * 3.2307).rgb * 0.070270;
          gl_FragColor = vec4(s, 1.0);
        }
      `,
    });

    this.compMat = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: null },
        tBloom: { value: null },
        uBloom: { value: 0.55 },
        uGold: { value: 0 },
        uFoam: { value: 0 },
        uTension: { value: 0 },
      },
      vertexShader: vs,
      fragmentShader: `
        uniform sampler2D tScene;
        uniform sampler2D tBloom;
        uniform float uBloom;
        uniform float uGold;
        uniform float uFoam;
        uniform float uTension;
        varying vec2 vUv;
        vec3 aces(vec3 x) {
          float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
          return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
        }
        void main() {
          vec3 col = texture2D(tScene, vUv).rgb + texture2D(tBloom, vUv).rgb * uBloom;
          vec2 d = vUv - 0.5;
          float edge = smoothstep(0.2, 0.75, length(d));
          col += vec3(0.5, 0.36, 0.1) * uGold * (0.3 + edge * 0.7);
          col = mix(col, vec3(1.0, 0.98, 0.92), uFoam * 0.55);
          col = mix(col, col * vec3(1.1, 0.55, 0.45), uTension * edge * 0.55);
          float vig = 1.0 - dot(d * 1.15, d * 1.15) * (0.5 + uTension * 0.5);
          col *= vig;
          col = aces(col * 1.12);
          col = pow(col, vec3(1.0 / 2.2));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.brightMat);
    this.postScene = new THREE.Scene();
    this.postScene.add(this.quad);
  }

  resize(width, height) {
    this.sceneRT.setSize(width, height);
    const bw = Math.max(2, Math.floor(width / 2));
    const bh = Math.max(2, Math.floor(height / 2));
    this.bloomA.setSize(bw, bh);
    this.bloomB.setSize(bw, bh);
  }

  render(scene, camera, fx, reduced) {
    const r = this.renderer;
    r.setRenderTarget(this.sceneRT);
    r.render(scene, camera);
    if (!reduced) {
      this.quad.material = this.brightMat;
      this.brightMat.uniforms.tScene.value = this.sceneRT.texture;
      r.setRenderTarget(this.bloomA);
      r.render(this.postScene, this.orthoCam);
      this.quad.material = this.blurMat;
      for (let pass = 0; pass < 2; pass++) {
        const k = pass === 0 ? 1.0 : 2.2;
        this.blurMat.uniforms.tInput.value = this.bloomA.texture;
        this.blurMat.uniforms.uDir.value.set(k / this.bloomA.width, 0);
        r.setRenderTarget(this.bloomB);
        r.render(this.postScene, this.orthoCam);
        this.blurMat.uniforms.tInput.value = this.bloomB.texture;
        this.blurMat.uniforms.uDir.value.set(0, k / this.bloomA.height);
        r.setRenderTarget(this.bloomA);
        r.render(this.postScene, this.orthoCam);
      }
    }
    this.quad.material = this.compMat;
    const u = this.compMat.uniforms;
    u.tScene.value = this.sceneRT.texture;
    u.tBloom.value = this.bloomA.texture;
    u.uBloom.value = reduced ? 0 : 0.55;
    u.uGold.value = fx.gold;
    u.uFoam.value = fx.foam;
    u.uTension.value = fx.tension;
    r.setRenderTarget(null);
    r.render(this.postScene, this.orthoCam);
  }
}
