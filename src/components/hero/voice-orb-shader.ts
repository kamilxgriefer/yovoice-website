/**
 * The voice orb's shaders (WebGL 1). A full-screen quad; the fragment shader
 * draws a lit sphere whose edge wobbles with value noise, louder as `lv`
 * (the voice level, 0–1) rises, with a cyan/lilac rim, a soft glow and faint
 * rings. Uniforms: `r` canvas size in px, `t` seconds, `m` pointer (-1..1),
 * `lv` level, `sz` radius as a share of the shorter side.
 */
export const ORB_VERTEX = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

export const ORB_FRAGMENT = `precision highp float;
uniform vec2 r;uniform float t;uniform vec2 m;uniform float lv;uniform float sz;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
void main(){
 vec2 p=(gl_FragCoord.xy-.5*r)/min(r.x,r.y);
 float d=length(p);float an=atan(p.y,p.x);
 float wob=fb(vec2(an*1.6+t*.35,t*.5))-.5;
 float wob2=fb(vec2(an*4.+t*1.7,t*1.3))-.5;
 float R=sz*(1.+.025*sin(t*1.1))+wob*(.03+.09*lv)+wob2*(.012+.07*lv);
 vec3 vi=vec3(.48,.18,.97),mg=vec3(.75,.15,1.),li=vec3(.85,.53,1.),cy=vec3(.36,.88,.9);
 vec3 col=vec3(0.);float al=0.;
 if(d<R){
  float z=sqrt(max(0.,1.-pow(d/R,2.)));
  vec3 nr=normalize(vec3(p/R,z));
  vec3 L=normalize(vec3(-.4+m.x*.6,.55+m.y*.5,.75));
  float dif=max(dot(nr,L),0.);
  float sw=fb(p*1.6/sz*.3+vec2(t*.15,-t*.1)+nr.xy*1.5);
  vec3 base=mix(vi*.55,mg,smoothstep(.25,.85,sw));
  base=mix(base,li,pow(dif,3.)*.75);
  float fr=pow(1.-z,2.5);
  col=base*(.35+.85*dif)+fr*mix(li,cy,.55+.45*sin(an*2.+t))*1.1;
  col+=pow(max(dot(reflect(-L,nr),vec3(0,0,1)),0.),24.)*.6;
  al=smoothstep(R,R-.004,d);
 }
 float o=max(d-R,0.);
 vec3 glow=mix(mg,vi,.4)*exp(-o*7.)*(.55+.6*lv)+cy*exp(-o*40.)*.35;
 float rings=(.5+.5*sin(o*70.-t*5.))*exp(-o*5.)*smoothstep(0.,.02,o)*(.05+.35*lv);
 glow+=li*rings;
 col=col*al+glow*(1.-al);
 al=max(al,clamp(length(glow)*1.2,0.,1.));
 gl_FragColor=vec4(col,al);
}`;
