/**
 * Works out how a tee folds and saves it as src/components/cloth/folds.webp.
 * Run it with "node scripts/bake-folds.mjs" after changing a fold. Needs Chrome.
 *
 * The picture holds two ways a shirt can lie, one above the other. In each: red and green are the
 * slope of the cloth from left to right and from top to bottom, blue is its height.
 */
import { chromium } from "@playwright/test";
import sharp from "sharp";

const SIZE = { width: 512, height: 531 };

// Folds run from the armpits across the chest, round the sleeves, and down from the waist.
// Each line is from, to, width and strength.
const FOLDS = `precision highp float;
varying vec2 u;uniform float seed;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float line(vec2 p,vec2 a,vec2 b,float w,float k){
  vec2 d=b-a;float t=dot(p-a,d)/dot(d,d);float c=clamp(t,0.,1.);
  float wide=w*(.55+.9*c);float far=length(p-a-d*c);
  return k*exp(-far*far/(wide*wide))*(1.-.75*c)*smoothstep(-.25,.12,t);
}
float cloth(vec2 v){
  vec2 p=v*vec2(800.,830.)+vec2(0.,20.);
  p+=(vec2(n(p*.0065+seed),n(p*.0065+seed+9.))-.5)*78.;
  float s=seed*3.;
  float z=0.;
  z+=line(p,vec2(198,268),vec2(350,345),24.,.92)+line(p,vec2(202,296),vec2(330,430),22.,-.66)+line(p,vec2(200,330),vec2(300,520),26.,.62);
  z+=line(p,vec2(602,268),vec2(462,330),22.,.86)+line(p,vec2(600,300),vec2(480,410),24.,-.7)+line(p,vec2(602,344),vec2(520,560),28.,.6);
  z+=line(p,vec2(214,120),vec2(104,250),24.,.7)+line(p,vec2(196,176),vec2(88,300),18.,-.62)+line(p,vec2(190,236),vec2(118,330),20.,.74);
  z+=line(p,vec2(586,120),vec2(700,246),24.,.72)+line(p,vec2(604,170),vec2(716,300),20.,-.6)+line(p,vec2(612,238),vec2(690,334),18.,.7);
  z+=line(p,vec2(236,800),vec2(262.+s,520.),34.,.8)+line(p,vec2(318,830),vec2(300,560),26.,-.6)+line(p,vec2(414,835),vec2(436.-s,600.),34.,.72);
  z+=line(p,vec2(520,830),vec2(500,560),28.,-.58)+line(p,vec2(572,800),vec2(548,470),32.,.82);
  z+=line(p,vec2(330,110),vec2(270,210),26.,.34)+line(p,vec2(474,112),vec2(532,214),26.,.36);
  float drape=n(vec2(p.x*.0105+seed,p.y*.0026))*.62+n(p*vec2(.0052,.0038)+seed+3.)*.8;
  return z*.62+drape+n(p*.03+seed)*.05+n(p*.075)*.012;
}
void main(){
  vec2 e=vec2(.0026,0);
  float f=cloth(u);
  // The chest, where the print sits, lies flatter than the rest.
  float calm=1.-.5*smoothstep(.27,.06,length((u-vec2(.5,.38))*vec2(1.,.85)));
  vec2 g=vec2(cloth(u+e.xy)-cloth(u-e.xy),cloth(u+e.yx)-cloth(u-e.yx))/(2.*e.x)*calm;
  gl_FragColor=vec4(clamp(g*.03+.5,0.,1.),clamp(f*.36+.18,0.,1.),1.);
}`;

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
const pixels = await page.evaluate(
  ({ source, width, height }) => {
    const canvas = Object.assign(document.createElement("canvas"), { width, height });
    const gl = canvas.getContext("webgl", { antialias: false, preserveDrawingBuffer: true });
    const program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, "attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0,1);}"], [gl.FRAGMENT_SHADER, source]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    return [2, 2.45].map((seed) => {
      gl.uniform1f(gl.getUniformLocation(program, "seed"), seed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const out = new Uint8Array(width * height * 4);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, out);
      return Array.from(out);
    });
  },
  { source: FOLDS, ...SIZE },
);
await browser.close();

const file = "src/components/cloth/folds.webp";
const { size } = await sharp(Buffer.from(pixels.flat()), { raw: { ...SIZE, height: SIZE.height * 2, channels: 4 } })
  .removeAlpha()
  .webp({ quality: 94, smartSubsample: true, effort: 6 })
  .toFile(file);
console.log(`${file}, ${Math.round(size / 1024)} KB`);
