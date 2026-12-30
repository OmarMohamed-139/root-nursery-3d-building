// Frame pipeline: HDR scene -> ray-marched volumetric light -> bloom -> color grade.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const vs = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const mat = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, fragmentShader, vertexShader: vs, depthTest: false, depthWrite: false });
const U = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
const v3 = n => Array.from({ length: n }, () => new THREE.Vector3());
export const NS = 4, NP = 5;

export class Pipeline {
  constructor(renderer, sun) {
    this.r = renderer; this.sun = sun;
    const half = { type: THREE.HalfFloatType, depthBuffer: false };
    this.scene = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.scene.depthTexture = new THREE.DepthTexture(4, 4);
    this.volA = new THREE.WebGLRenderTarget(4, 4, half); this.volB = this.volA.clone(); this.mix = new THREE.WebGLRenderTarget(4, 4, half);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .55, .6, 1.0);
    this.quad = new FullScreenQuad();

    this.vol = mat(U({ tDepth: this.scene.depthTexture, tShadow: null, sm: new THREE.Matrix4(), ip: new THREE.Matrix4(), cw: new THREE.Matrix4(), cp: new THREE.Vector3(), sd: new THREE.Vector3(), sc: new THREE.Color(), dens: .02, t: 0, amb: new THREE.Color(), sp: v3(NS), sdir: v3(NS), scol: v3(NS), pp: v3(NP), pcol: v3(NP) }), `
      #include <packing>
      varying vec2 vUv;uniform sampler2D tDepth,tShadow;uniform mat4 sm,ip,cw;uniform vec3 cp,sd,sc,amb;uniform float dens,t;
      uniform vec3 sp[${NS}],sdir[${NS}],scol[${NS}],pp[${NP}],pcol[${NP}];
      float n3(vec3 p){return .5+.25*(sin(p.x*.7+t*.12)*cos(p.z*.6-t*.1)+sin(p.y*1.1+p.x*.4+t*.15));}
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      // light-space cookie: breaks the sun into separate shafts, as gaps in leaves and cloud do
      float gobo(vec2 q){return .12+1.5*smoothstep(.42,.72,n2(q*vec2(34.,30.)+t*.03)*.7+n2(q*vec2(80.,70.))*.3);}
      float lit(vec3 p){vec4 q=sm*vec4(p,1.);q.xyz/=q.w;if(any(lessThan(q.xy,vec2(0.)))||any(greaterThan(q.xy,vec2(1.)))||q.z>1.)return 1.;return step(q.z-.0015,unpackRGBAToDepth(texture2D(tShadow,q.xy)))*gobo(q.xy);}
      void main(){
        float d=texture2D(tDepth,vUv).x;vec4 h=ip*vec4(vec3(vUv,d)*2.-1.,1.);vec3 w=(cw*vec4(h.xyz/h.w,1.)).xyz,rd=w-cp;float L=length(rd);rd/=L;L=min(L,34.);
        float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        float g=.62,c=dot(rd,sd),ph=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.25+.07;
        vec3 a=vec3(0.),su=vec3(0.);float vis=0.,wt=0.,st=L/float(STEPS);
        for(int i=0;i<STEPS;i++){vec3 p=cp+rd*(float(i)+j)*st;float q=dens*exp(-max(p.y,0.)*.09)*(.7+.6*n3(p));
          float li=lit(p);su+=q*st*sc*ph*li;vis+=li*q;wt+=q;a+=q*st*amb;
          for(int k=0;k<${NS};k++){vec3 v=p-sp[k];float l=length(v);float cone=smoothstep(.93,.985,dot(v/l,sdir[k]));a+=q*st*scol[k]*cone/(1.+l*l*.06);}}
        vis/=wt;a+=su*min(vis*vis,1.5);
        for(int k=0;k<${NP};k++){vec3 v=pp[k]-cp;float b=dot(v,rd),e=sqrt(max(dot(v,v)-b*b,.05));a+=dens*pcol[k]*(atan((L-b)/e)+atan(b/e))/e;}
        gl_FragColor=vec4(min(a,vec3(12.)),1.);}`);
    this.vol.defines = { STEPS: 28 };
    this.blur = mat(U({ t0: null, d: new THREE.Vector2() }), `varying vec2 vUv;uniform sampler2D t0;uniform vec2 d;void main(){vec3 c=texture2D(t0,vUv).rgb*.227;
      c+=(texture2D(t0,vUv+d*1.385).rgb+texture2D(t0,vUv-d*1.385).rgb)*.316;c+=(texture2D(t0,vUv+d*3.231).rgb+texture2D(t0,vUv-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}`);
    this.add = mat(U({ t0: null, t1: null, k: 1 }), `varying vec2 vUv;uniform sampler2D t0,t1;uniform float k;void main(){vec3 c=min(texture2D(t0,vUv).rgb,vec3(24.));gl_FragColor=vec4(max(c,0.)+texture2D(t1,vUv).rgb*k,1.);}`);
    this.grade = mat(U({ t0: null, on: 1, expo: 1, slope: new THREE.Vector3(1, 1, 1), offset: new THREE.Vector3(), power: new THREE.Vector3(1, 1, 1), shadow: new THREE.Color(), high: new THREE.Color(), sat: 1, con: 1, vig: .3, t: 0, asp: 1 }), `
      varying vec2 vUv;uniform sampler2D t0;uniform float on,expo,sat,con,vig,t,asp;uniform vec3 slope,offset,power,shadow,high;
      vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
      vec3 srgb(vec3 c){return mix(1.055*pow(c,vec3(1./2.4))-.055,c*12.92,vec3(lessThan(c,vec3(.0031308))));}
      void main(){vec3 c=srgb(aces(texture2D(t0,vUv).rgb*expo));vec3 o=c;
        c=pow(max(c*slope+offset,0.),power);float l=dot(c,vec3(.2126,.7152,.0722));
        c+=shadow*pow(1.-l,3.)+high*l*l;c=mix(vec3(l),c,sat);c=mix(c,c*c*(3.-2.*c),con);
        vec2 q=(vUv-.5)*vec2(min(asp,1.6),1.);c*=1.-vig*smoothstep(.35,1.05,length(q)*1.25);
        c+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5453)-.5)*.018;
        gl_FragColor=vec4(clamp(mix(o,c,on),0.,1.),1.);}`);
    this.on = { bloom: true, vol: true };
  }
  size(w, h) {
    this.w = w; this.h = h; const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2);
    this.scene.setSize(w, h); this.volA.setSize(hw, hh); this.volB.setSize(hw, hh); this.mix.setSize(w, h); this.bloom.setSize(w, h); this.grade.uniforms.asp.value = w / h;
  }
  pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.quad.render(this.r); }
  render(scene, cam, t) {
    const r = this.r, v = this.vol.uniforms, b = this.blur.uniforms;
    r.setRenderTarget(this.scene); r.clear(); r.render(scene, cam);
    if (this.on.vol && this.sun.shadow.map) {
      v.tShadow.value = this.sun.shadow.map.texture; v.sm.value.copy(this.sun.shadow.matrix); v.ip.value.copy(cam.projectionMatrixInverse); v.cw.value.copy(cam.matrixWorld); v.cp.value.copy(cam.position); v.t.value = t;
      this.pass(this.vol, this.volA);
      for (const s of [1, 2]) { b.t0.value = this.volA.texture; b.d.value.set(s * 2 / this.w, 0); this.pass(this.blur, this.volB); b.t0.value = this.volB.texture; b.d.value.set(0, s * 2 / this.h); this.pass(this.blur, this.volA); }
    }
    this.add.uniforms.t0.value = this.scene.texture; this.add.uniforms.t1.value = this.volA.texture; this.add.uniforms.k.value = this.on.vol ? 1 : 0;
    this.pass(this.add, this.mix);
    if (this.on.bloom) this.bloom.render(r, null, this.mix, 0, false);
    this.grade.uniforms.t0.value = this.mix.texture; this.grade.uniforms.t.value = (t * 60) % 1000;
    this.pass(this.grade, null);
  }
}
