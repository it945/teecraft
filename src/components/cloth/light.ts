export const VERTEX = "attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0,1);}";

/**
 * The light on the cloth, made to lie over the shirt AND its print with the hard-light blend:
 * a middle gray changes nothing, darker shades, lighter brightens. So ink and fabric share every fold.
 */
export const LIGHT = `precision highp float;
varying vec2 u;
uniform sampler2D shape,folds;
uniform vec3 dye,touch;uniform vec2 lamp,grid,lie;uniform float time;
void main(){
  vec4 s=texture2D(shape,u);
  if(s.r<.004){gl_FragColor=vec4(0);return;}
  vec2 w=vec2(sin(time*.42+u.y*5.),sin(time*.33+u.x*4.))*.0055;
  // Each cut lies in its own way: mirrored or not, and nearer to one set of folds or the other.
  vec2 v=vec2(mix(u.x,1.-u.x,lie.x),u.y);
  vec3 m=mix(texture2D(folds,(v+w)*vec2(1.,.5)).rgb,texture2D(folds,(v-w)*vec2(1.,.5)+vec2(0.,.5)).rgb,clamp(lie.y+.42*sin(time*.27),0.,1.));
  vec2 g=(m.xy-.5)/.03*vec2(1.-2.*lie.x,1.);
  // The pencil, or a finger, presses the cloth in.
  vec2 away=(u-touch.xy)*vec2(1.,1.04);
  g+=away*touch.z*exp(-dot(away,away)*110.);
  vec2 e=vec2(.008,0);
  vec2 r=vec2(texture2D(shape,u+e.xy).g-texture2D(shape,u-e.xy).g,texture2D(shape,u+e.yx).g-texture2D(shape,u-e.yx).g);
  float k=sin(u.x*grid.x+sin(u.y*grid.x*.8)*.9)*sin(u.y*grid.x*.8)*grid.y;
  vec3 N=normalize(vec3(-g*.074+r*2.7+k*.05,1.));
  float d=max(dot(N,normalize(vec3(lamp,.7))),0.);
  float rim=pow(max(dot(N,normalize(vec3(-lamp.x*1.5,-.3,.42))),0.),4.);
  float light=(.36+1.02*d)*(.8+.34*m.z)*(1.-.035*k);
  // Light fabric keeps its detail in the bright parts, and its shade is soft and a little green.
  float pale=smoothstep(.3,.95,dot(dye,vec3(.3,.6,.1)));
  light=mix(light,.995-max(0.,1.1-light)*.43,pale);
  rim*=1.-pale;
  vec3 c=clamp(dye*light*mix(vec3(1.),mix(vec3(.86,.97,.93),vec3(1.),smoothstep(.55,.97,light)),pale)+(vec3(.62,.78,.7)*.5+dye*.5)*rim*.15,0.,1.);
  vec3 dark=.5*c/max(dye,vec3(.004));
  vec3 bright=.5+.5*(c-dye)/max(1.-dye,vec3(.004));
  gl_FragColor=vec4(mix(dark,bright,step(dye,c))*s.r,s.r);
}`;
