// WebGL2: тени, рассеянное затенение, процедурные материалы, объёмная пыль
let GRASSN = COARSE ? 52 : 104;
let gl,
  R_ = {},
  canvas,
  SUN = [0, 1, 0];
// время суток
// небо — фотопанорамы Poly Haven (CC0): sh — рассеянный свет, посчитанный из них же
const ENVS = [
  {
    name: 'День',
    sky: 'day',
    rot: 0.1932,
    skyT: [1, 1, 1],
    dir: [-0.62, 0.66, 0.44],
    sun: [4.9, 4.25, 3.4],
    zen: [0.473, 0.517, 0.669],
    hor: [0.435, 0.467, 0.567],
    amb: [1, 1, 1],
    night: 0,
    cl: 0.5,
    fog: 0.00095,
    sh: [
      [0.892, 0.974, 1.2819],
      [0.2179, 0.3062, 0.5439],
      [0.0994, 0.1283, 0.1901],
      [-0.1313, -0.1649, -0.2347],
      [-0.0501, -0.0619, -0.0893],
      [0.0372, 0.0482, 0.0732],
      [-0.0241, -0.0241, -0.0278],
      [-0.0226, -0.0296, -0.0456],
      [-0.005, -0.0032, -0.0033],
    ],
  },
  {
    name: 'Закат',
    sky: 'sunset',
    rot: 0.181,
    skyT: [1, 1, 1],
    dir: [-0.84, 0.27, 0.47],
    sun: [5.2, 3.0, 1.45],
    zen: [0.099, 0.192, 0.286],
    hor: [0.588, 0.517, 0.356],
    amb: [0.9, 0.82, 0.76],
    night: 0.4,
    cl: 0.48,
    fog: 0.0016,
    sh: [
      [0.8205, 0.9312, 0.9499],
      [0.1082, 0.2525, 0.3487],
      [0.0967, 0.0928, 0.0603],
      [-0.2236, -0.1741, -0.0622],
      [-0.0532, -0.0426, -0.0171],
      [0.0154, 0.0182, 0.0161],
      [0.0055, 0.008, 0.0063],
      [-0.0602, -0.0539, -0.0302],
      [0.086, 0.0738, 0.0349],
    ],
  },
  {
    name: 'Ночь',
    sky: 'day',
    rot: 0.1932,
    skyT: [0.045, 0.062, 0.105],
    dir: [-0.55, 0.6, 0.55],
    sun: [0.26, 0.36, 0.6],
    zen: [0.018, 0.03, 0.066],
    hor: [0.02, 0.029, 0.06],
    amb: [0.075, 0.1, 0.17],
    night: 1,
    cl: 0.5,
    fog: 0.0016,
    sh: [
      [0.892, 0.974, 1.2819],
      [0.2179, 0.3062, 0.5439],
      [0.0994, 0.1283, 0.1901],
      [-0.1313, -0.1649, -0.2347],
      [-0.0501, -0.0619, -0.0893],
      [0.0372, 0.0482, 0.0732],
      [-0.0241, -0.0241, -0.0278],
      [-0.0226, -0.0296, -0.0456],
      [-0.005, -0.0032, -0.0033],
    ],
  },
  {
    name: 'Дождь',
    sky: 'rain',
    rot: 0.2404,
    skyT: [1.35, 1.35, 1.35],
    dir: [-0.4, 0.84, 0.36],
    sun: [0.55, 0.56, 0.57],
    zen: [0.457, 0.484, 0.521],
    hor: [0.485, 0.514, 0.553],
    amb: [0.95, 0.98, 1.02],
    night: 0.2,
    cl: 0.2,
    fog: 0.003,
    rain: 1,
    sh: [
      [1.0975, 1.1112, 1.134],
      [0.3145, 0.3626, 0.4259],
      [0.0016, 0.0017, 0.0019],
      [-0.0114, -0.012, -0.013],
      [-0.0084, -0.0089, -0.0096],
      [0.0015, 0.0016, 0.0017],
      [0.0054, 0.0057, 0.0061],
      [-0.0022, -0.0024, -0.0025],
      [0.0071, 0.0075, 0.008],
    ],
  },
];
let envI = 0,
  ENV = ENVS[0];
function setEnv(i) {
  envI = i;
  ENV = ENVS[i];
  if (!ENV.shF) {
    const k = ENV.skyT;
    ENV.shF = new Float32Array(ENV.sh.flatMap((v) => v.map((x, c) => x * k[c])));
  }
  const l = Math.hypot(...ENV.dir);
  SUN = ENV.dir.map((x) => x / l);
}
setEnv(0);
const COMMON = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;
uniform vec3 SUN,SUNC,uZen,uHor,uAmb;uniform float uNight,uFog,uCl,uSnow,uWet;uniform vec3 uRiv;
uniform sampler2D uEnv;uniform float uSkyR;uniform vec3 uSkyT,uSH[9];
vec3 skyl(vec3 d,float l){float e=asin(clamp(d.y,0.,1.))*.63662;vec3 c=textureLod(uEnv,vec2(atan(d.z,d.x)*.159155+uSkyR,min(1.-e,1.-.0012*exp2(l))),l).rgb;return c*c*4.*uSkyT;}
vec3 skyr(vec3 d,float ro){vec3 g=vec3(.165,.16,.15)*(uAmb+SUNC*.12);return mix(g,skyl(d,ro*6.5),smoothstep(-ro*.7-.02,ro*.7+.02,d.y));}
vec3 skyc(vec3 d){return skyr(d,.03);}
vec3 amb3(vec3 n){return max(uSH[0]*.282095+uSH[1]*.488603*n.y+uSH[2]*.488603*n.z+uSH[3]*.488603*n.x+uSH[4]*1.092548*n.x*n.y+uSH[5]*1.092548*n.y*n.z+uSH[6]*.315392*(3.*n.z*n.z-1.)+uSH[7]*1.092548*n.x*n.z+uSH[8]*.546274*(n.x*n.x-n.y*n.y),vec3(0.));}
vec3 fogit(vec3 c,vec3 p,vec3 e){vec3 v=p-e;float d=length(v);v/=d;float f=1.-exp(-max(d-25.,0.)*uFog);f*=mix(1.,.62,clamp(p.y/60.,0.,1.));vec3 h=skyl(normalize(vec3(v.x,max(v.y,.035),v.z)),4.5);h+=SUNC*pow(max(dot(v,SUN),0.),8.)*.05;return mix(c,h,f);}
`;
const VS_OBJ = (shadow) =>
  COMMON +
  `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in uint aT;layout(location=3)in uint aS;
uniform sampler2D uX;uniform mat4 uVP;${shadow ? '' : `out vec3 vR,vW,vN,vRN;flat out int vT;flat out vec4 vC,vQ;flat out vec2 vI;`}
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){int s=int(aS);ivec2 b=ivec2((s&255)*4,s>>8);vec4 p=texelFetch(uX,b,0),q=texelFetch(uX,b+ivec2(1,0),0);
if(dot(aN,aN)<.01){gl_Position=vec4(2.,2.,2.,1.);return;}
vec3 w=p.xyz+rot(q,aP);gl_Position=uVP*vec4(w,1.);
${shadow ? '' : `vec4 r=texelFetch(uX,b+ivec2(2,0),0);vR=r.xyz+aP;vW=w;vRN=aN;vN=rot(q,aN);vT=int(aT);vC=texelFetch(uX,b+ivec2(3,0),0);vQ=q;vI=vec2(p.w,r.w);`}}`;
const LIGHT = `uniform sampler2D uN0,uN1;uniform sampler2DShadow uSh,uSh2;uniform mat4 uSM,uSM2;uniform vec3 uE;uniform float uTime;
float pcf(sampler2DShadow S,vec3 p,float t,mat2 m){float s=texture(S,vec3(p.xy+m*vec2(.3,.1)*t,p.z))+texture(S,vec3(p.xy+m*vec2(-.7,.5)*t,p.z))+texture(S,vec3(p.xy+m*vec2(.2,-.9)*t,p.z))+texture(S,vec3(p.xy+m*vec2(1.,.6)*t,p.z))+texture(S,vec3(p.xy+m*vec2(-.9,-.8)*t,p.z));return s*.2;}
float shade(vec3 w,vec3 n){float g=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283;mat2 m=mat2(cos(g),sin(g),-sin(g),cos(g));vec3 q=(uSM2*vec4(w+n*.035+SUN*.015,1.)).xyz*.5+.5;vec2 e=abs(q.xy-.5);if(max(e.x,e.y)<.485&&q.z<.999&&q.z>.001)return pcf(uSh2,q-vec3(0.,0.,.0003),1.6/2048.,m);vec3 p=(uSM*vec4(w+n*.13+SUN*.05,1.)).xyz*.5+.5;if(any(lessThan(p,vec3(.001)))||any(greaterThan(p,vec3(.999))))return 1.;return pcf(uSh,p-vec3(0.,0.,.0005),1.3/2048.,m);}
uniform vec4 uL[8];uniform int uLn;
vec3 lit(vec3 alb,vec3 n,vec3 gn,vec3 w,float ro,float me,float amb){vec3 v=normalize(uE-w),h=normalize(v+SUN);float nl=max(dot(n,SUN),0.),nv=max(dot(n,v),.03),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.),a=ro*ro,a2=a*a;
float sh=nl>0.&&dot(gn,SUN)>0.?shade(w,gn)*mix(.55,1.,smoothstep(.34,.5,texture(uN0,w.xz*.0036+uTime*.0011).r)):0.;float d=nh*nh*(a2-1.)+1.;vec3 f0=mix(vec3(.04),alb,me),F=f0+(1.-f0)*pow(1.-vh,5.);float k=(ro+1.)*(ro+1.)/8.;vec3 sp=F*(a2/(3.1416*d*d+1e-5))/(4.*(nl*(1.-k)+k)*(nv*(1.-k)+k));
vec3 c=(alb*(1.-me)*.95+sp*3.14*.32)*SUNC*nl*sh;vec3 up=amb3(n)*1.12+SUNC*vec3(.045,.040,.032)*max(dot(n,normalize(vec3(-SUN.x,.1,-SUN.z))),0.)+uSnow*.05*uAmb;c+=alb*(1.-me)*up*amb;for(int i=0;i<uLn;i++){vec3 l=uL[i].xyz-w;float d2=dot(l,l);if(d2<520.){float q=1.-d2/520.;c+=alb*vec3(1.,.66,.34)*max(dot(n,l)/sqrt(d2),0.)*q*q*110./(d2+14.)*uL[i].w*smoothstep(-.2,.6,l.y/sqrt(d2));}}
vec3 r=reflect(-v,n);vec3 Fe=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-nv,5.);c+=skyr(r,ro)*Fe*(1.-ro*.35)*amb;return c;}
`;
// фотоматериалы ambientCG (CC0): слой и размер образца в метрах
const LAY = {
    pan: [3, 3],
    rub: [2.2, 2.2],
    cast: [3.2, 3.2],
    brr: [2.4, 1.2],
    bry: [2.4, 1.2],
    stu: [3.4, 3.4],
    peel: [3.2, 3.2],
    pav: [2, 2],
    cob: [1.05, 2.1],
    asp: [2.6, 2.6],
    grs: [2.4, 2.4],
    rft: [3.6, 3.6],
    stl: [2.5, 2.5],
    plk: [1.9, 0.95],
    sid: [2.2, 1.1],
    rock: [2.8, 2.8],
    fan: [2.7, 1.35],
    pla: [2.8, 2.8],
    bro: [2.2, 1.1],
    tile: [1.6, 1.6],
    fac: [18, 18],
    off: [26.6, 26.6],
  },
  LN = Object.keys(LAY);
const PHOTO =
  LN.map((n, i) => `const int L_${n}=${i};`).join('') +
  `const vec2 SZ[${LN.length}]=vec2[${LN.length}](${LN.map((n) => `vec2(${LAY[n].map((x) => x.toFixed(3))})`)});
uniform mediump sampler2DArray uTA,uTN;vec2 pn;float pr;
vec3 ph(int L,vec2 u){u/=SZ[L];u.y=-u.y;vec3 q=vec3(u,float(L)),n=texture(uTN,q).rgb;pn=n.xy*2.-1.;pr=n.z;return texture(uTA,q).rgb;}
// два сдвинутых образца по шумовой маске, чтобы повтор не читался
vec3 ph2(int L,vec2 u,float k){vec3 a=ph(L,u);vec2 n=pn;float r=pr;vec3 b=ph(L,mat2(-.6,.8,-.8,-.6)*u*.93+vec2(1.7,.9));float w=smoothstep(.46,.56,k);pn=mix(n,mat2(-.6,-.8,.8,-.6)*pn,w);pr=mix(r,pr,w);return mix(a,b,w);}
`;
const FS_OBJ =
  COMMON +
  LIGHT +
  `in vec3 vR,vW,vN,vRN;flat in int vT;flat in vec4 vC,vQ;flat in vec2 vI;out vec4 o;
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
float h2(vec2 p){return fract(sin(dot(p,vec2(12.989,78.233)))*43758.545);}
` +
  PHOTO +
  `
vec3 bricks(vec2 u,out float m,out float id){vec2 q=u/vec2(.52,.17);float r=floor(q.y);q.x+=.5*mod(r,2.);vec2 f=fract(q),c=floor(q);id=h2(c);vec2 e=min(f,1.-f)*vec2(.52,.17);float aa=max(fwidth(u.x),fwidth(u.y));m=smoothstep(.008,.02+aa,min(e.x,e.y));m=mix(m,.86,smoothstep(.05,.22,aa));return vec3(c,0.);}
void main(){vec3 rn=normalize(vRN),an=abs(rn),T,B;vec2 u;if(an.x>an.y&&an.x>an.z){u=vR.zy;T=vec3(0,0,1);B=vec3(0,1,0);}else if(an.y>an.z){u=vR.xz;T=vec3(1,0,0);B=vec3(0,0,1);}else{u=vR.xy;T=vec3(1,0,0);B=vec3(0,1,0);}
vec4 t1=texture(uN0,u*.42),t2=texture(uN0,u*.061+.37),t3=texture(uN0,u*1.7);vec4 n1=texture(uN1,u*.42)*2.-1.,n3=texture(uN1,u*1.3)*2.-1.;
float big=t2.r,mid=t1.r,ro=.92,me=0.,amb=1.,ns=.35;vec3 a=vec3(.5),em=vec3(0.);vec2 nn=n1.xy*.4+n3.zw*.6;int t=vT;float ti=vI.x;
if(t==0||t==24||t==25||t==14){ // бетон: панели фасада, гладкий, балконы, забор
 float seam=1.,pu=0.,pv=0.;
 if(t==0){a=ti<.5?vec3(.40,.39,.37):ti<1.5?vec3(.49,.435,.335):ti<2.5?vec3(.37,.425,.46):ti<4.5?vec3(.47,.35,.305):vec3(.44,.45,.43);pu=fract(u.x/3.2)*3.2;pv=fract(vR.y/2.8)*2.8;float e=min(min(pu,3.2-pu),min(pv,2.8-pv))+(t3.r-.5)*.02;float aa=fwidth(u.x)+fwidth(u.y);seam=smoothstep(.006,.022+aa*.5,e);
  if(ti>4.5&&pu>.75&&pu<2.45)a=vec3(.20,.30,.29);a*=ph2(L_pan,u,mid)/.35;nn=pn;ns=.9;ro=.5+.45*pr;
  float patchy=smoothstep(.09,.05,e)*smoothstep(.50,.58,big);a=mix(a,vec3(.33,.33,.32)*mix(.8,1.1,mid),patchy*.75);
  if(ti>1.5&&ti<2.5||ti>4.5){vec2 q=u*16.;vec2 f=fract(q);float g=smoothstep(.0,.13,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));float fa=smoothstep(.55,.12,fwidth(q.x)+fwidth(q.y));a*=mix(.93,mix(.70,1.,g)*(.86+.24*h2(floor(q))),fa);ro=mix(ro,.35,fa*g);}
  a*=mix(.80,1.10,big);float win=step(.8,pu)*step(pu,2.4)*smoothstep(.0,.85,.85-pv)*step(pv,.85);float st=texture(uN0,vec2(u.x*.55,vR.y*.035)).r;a*=1.-.45*smoothstep(.42,.75,st)*(.45+.55*win);a*=mix(.55,1.,smoothstep(0.,1.3,vR.y+big));a*=mix(.28,1.,seam);}
 else if(t==25){a=ti<2.?vec3(.40,.43,.40):ti<3.?vec3(.23,.33,.39):vec3(.38,.25,.20);a*=ph2(L_stl,u,mid)/.35;ro=.35+.4*pr;nn=pn*.5;ns=.5;float rib=abs(fract(u.x*7.)-.5);nn.x+=(step(.38,rib)-.5)*.6;a=mix(a,vec3(.22,.11,.06),smoothstep(.60,.74,texture(uN0,vec2(u.x*.5,vR.y*.12)).r)*.7);a*=mix(.75,1.05,big);}
 else if(t==14){a=ph2(L_cast,u,big)*1.05;nn=pn*.8;ns=1.;ro=.9;vec2 q=fract(vec2((vR.x+50.)/2.6,vR.y/2.3)*vec2(5.,4.))-.5;if(an.z>.5){float dm=abs(q.x)+abs(q.y)-.46;if(dm<0.)nn+=sign(q)*.75;}a*=mix(.55,1.1,smoothstep(-.1,1.,vR.y+big-.4));a*=1.-.35*smoothstep(.5,.8,texture(uN0,vec2(u.x*.8,vR.y*.08)).r);}
 else{a=ph2(L_cast,u,big);a=mix(a,vec3(dot(a,vec3(.333))),.45)*1.12*mix(.78,1.08,mid);nn=pn;ns=.9;ro=.55+.4*pr;}
}else if(t==2){ // свежий скол: каменная крошка в цементе
 vec3 k=ph(L_rock,u*1.35);vec2 rn2=pn;float st=smoothstep(.35,.6,t1.g);vec3 stone=mix(vec3(.24,.225,.21),vec3(.52,.47,.42),t1.a);if(t1.a>.86)stone=vec3(.40,.27,.22);a=mix(k*1.35,stone,st*.55)*mix(.75,1.15,mid);nn=rn2*1.6+n1.xy*.9;ns=1.1;ro=.95;
}else if(t==23){a=ph(L_asp,u)*mix(.35,.75,smoothstep(.2,.7,t1.g));nn=pn+n1.xy;ns=1.;
}else if(t==1){ // обои поверх штукатурки
 vec3 q=vR+rn*.4;float r=h2(floor(vec2(q.x/6.4,q.y/2.8))+floor(q.z/4.8)*7.);vec3 pl=ph2(L_pla,u,mid)/.35;vec2 pw=pn;vec3 c1=r<.25?vec3(.56,.44,.32):r<.5?vec3(.35,.46,.37):r<.7?vec3(.57,.52,.42):r<.85?vec3(.34,.42,.55):vec3(.55,.36,.34);float s=smoothstep(.35,.45,abs(fract(u.x*9.)-.5));vec2 f=fract(u*vec2(5.2,4.6)+vec2(0.,.5*mod(floor(u.x*5.2),2.)))-.5;float fl=smoothstep(.24,.18,length(f)+.07*sin(atan(f.y,f.x)*6.));a=c1*pl*(.93+.07*s)*(1.-.18*fl*smoothstep(.4,.05,fwidth(u.x)*5.));float pe=smoothstep(.62,.66,t2.r*.7+t1.r*.4);a=mix(a,ph(L_peel,u)*.8,pe);if(fract(vR.y/2.8)*2.8<.09)a=vec3(.33,.26,.20)*(.8+.4*t3.r);nn=pw*.4;ns=.6;amb=.55;ro=.9;
}else if(t==3){vec3 q=vR;float r=h2(floor(q.xz/vec2(6.4,4.8))+floor(q.y/2.8));if(r<.6){a=ph(L_plk,u)/.35*mix(vec3(.24,.14,.075),vec3(.37,.24,.14),h2(floor(q.xz/vec2(6.4,4.8))+3.));nn=pn;ro=.35+.4*pr;}else{a=ph(L_tile,u)*(r<.8?vec3(.62,.58,.50):vec3(.42,.50,.52));nn=pn;ro=.25+.4*pr;}a*=mix(.8,1.05,mid);ns=.6;amb=.55;
}else if(t==7){a=ph2(L_pla,u,mid)/.35*vec3(.60,.585,.55);nn=pn;ns=.5;amb=.6;
}else if(t==4){a=mix(vec3(.30,.13,.06),vec3(.16,.11,.09),t3.r);ro=.75;me=.35;ns=.3;
}else if(t==5){a=ph2(L_asp,u,big)*mix(.42,.80,big);nn=pn*.8;float s=min(fract(u.x),1.-fract(u.x));a*=mix(.45,1.,smoothstep(.0,.025,s));a=mix(a,vec3(.20,.19,.175),smoothstep(.58,.72,t2.r+t1.r*.1)*.6);float pu2=smoothstep(.66,.70,texture(uN0,u*.05+.3).r);ro=mix(.9,.35,pu2);a*=1.-.35*pu2;ns=.7;
}else if(t==6||t==32){ // окна: за стеклом настоящая глубина комнаты
 bool cw=t==32;float fh=cw?3.4:2.8;float pu=fract(u.x/3.2)*3.2,pv=cw?(ti>.9?vR.y-2.7:fract(vR.y/fh)*fh):fract(vR.y/fh)*fh;vec2 c=floor(vec2(u.x/3.2,vR.y/fh));float r=h2(c+floor(vR.zx/9.));vec2 w=vec2(pu-.8,pv-.85);bool frame;
 if(cw){float e=min(min(pu,3.2-pu),abs(pu-1.6));e=min(e,min(pv-.02,abs(pv-1.)));if(ti>.9)e=min(min(abs(fract(pu*1.25)-.5)*.8,abs(fract(pv*.9)-.5)),1.);frame=ti>.9?e>.46||abs(fract(pu*1.25+.5)-.5)<.05||abs(fract(pv*.9+.5)-.5)<.04:e<.05;}
 else{float f=min(min(w.x,1.6-w.x),min(w.y,1.5-w.y));f=min(f,abs(w.x-1.02));frame=f<.07;}
 if(frame){a=cw?vec3(.16,.17,.18):r<.7?vec3(.70,.69,.66):vec3(.36,.24,.15);a*=.75+.3*mid;ro=.45;ns=.1;}
 else{vec3 dw=normalize(vW-uE),dr=rot(vec4(-vQ.xyz,vQ.w),dw);vec3 d=vec3(dot(dr,T),dr.y,max(-dot(dr,rn),.02));float W=cw?6.4:3.2,x0=cw?fract(u.x/6.4)*6.4:pu;float dep=cw?7.:4.2;float tx=(d.x>0.?W-x0:-x0)/d.x,ty=(d.y>0.?fh-.24-pv:-pv)/d.y,tz=dep/d.z;tx=abs(tx);ty=abs(ty);float tm=min(tx,min(ty,tz));vec3 h=vec3(x0,pv,0.)+d*tm;vec3 wc=mix(vec3(.55,.47,.36),vec3(.38,.48,.45),fract(r*5.3));if(fract(r*3.1)>.7)wc=vec3(.60,.50,.50);if(cw)wc=vec3(.55,.56,.57);vec3 q=wc;
  if(tm==ty){q=d.y>0.?vec3(.72):vec3(.30,.20,.13);if(cw&&d.y>0.)q+=step(.38,abs(fract(h.x*.625)-.5))*step(.3,abs(fract(h.z*.5)-.5))*2.*step(.25,r);}else if(tm==tz){float bx=fract(r*17.)*W*.6;if(h.x>bx&&h.x<bx+1.3&&h.y<1.+fract(r*9.)*1.1)q=vec3(.24,.14,.08);else if(abs(h.x-bx-W*.45)<.35&&abs(h.y-1.6)<.25)q=vec3(.3,.4,.5)*fract(r*31.);}else if(h.y<.9&&h.z>1.&&h.z<3.)q=mix(vec3(.35,.12,.1),vec3(.15,.2,.3),fract(r*7.));
  float on=step(mix(.95,cw?.40:.46,uNight),fract(r*13.));vec3 li=(uZen*1.0+uHor*1.1+SUNC*.05)*exp(-h.z*.34)+mix(vec3(1.,.70,.40),vec3(.85,.92,1.),cw?.8:step(.8,fract(r*23.)))*on*mix(.5,.95,uNight);
  float cu=cw?0.:smoothstep(.44,.60,abs(w.x-.8))*step(.3,r);vec3 cc=mix(vec3(.5,.45,.38),vec3(.45,.27,.22),fract(r*7.))*(.65+.25*sin(w.x*42.));em=mix(q*li,cc*(li*.8+.22*uAmb+SUNC*.05),cu*.92);vec3 v=-dw;vec3 nw=normalize(vN+rot(vQ,T)*(n1.z*.02+sin(c.x*5.)*.006)+vec3(0.,n1.w*.02+cos(c.y*7.+c.x)*.006,0.));vec3 rf=reflect(-v,nw);float fr=.15+.85*pow(1.-max(dot(nw,v),0.),5.);if(cw)fr=mix(fr,1.,.24);vec3 sk=skyr(rf,.02);vec3 gt=ti<.05?vec3(.60,.76,.84):ti<.15?vec3(.86,.66,.44):ti<.25?vec3(.52,.80,.66):vec3(.50,.53,.58);em=em*(1.-fr)*(cw?gt*.95:vec3(.86,.9,.9))+sk*fr*(cw?mix(gt,vec3(1.),.45):vec3(1.));em+=SUNC*pow(max(dot(rf,SUN),0.),900.)*2.;a=vec3(0.);ro=1.;ns=0.;amb=0.;}
}else if(t==8||t==9){vec3 b;if(ti>4.5)b=ph(L_bry,u);else if(ti>3.5){b=ph(L_bro,u);b=vec3(dot(b,vec3(.333)))*vec3(2.35,2.28,2.15);}else if(ti>2.9&&ti<3.1&&mod(floor(vR.x/60.),2.)<.5)b=ph(L_brr,u)*1.25;else {b=ph(L_bro,u)*1.25;b=mix(vec3(dot(b,vec3(.3,.6,.1))),b,.74);}nn=pn;ro=.6+.38*pr;ns=1.;b*=mix(.68,1.18,big)*mix(.9,1.08,mid);
 if(t==9){vec2 q=pn;vec3 k=ph(L_rock,u*1.8);a=mix(b*vec3(1.1,.85,.75),k*vec3(1.2,.85,.7),.45);nn=pn*1.3+q;ns=1.2;}else{a=b;float str=texture(uN0,vec2(u.x*.5,vR.y*.05)).r;a*=1.-.32*smoothstep(.45,.75,str);a*=mix(.55,1.,smoothstep(0.,1.5,vR.y+big*.5));a=mix(a,vec3(.42,.40,.37),smoothstep(.66,.74,t2.r+t1.r*.06)*.35);}
}else if(t==10){float r=fract(ti*5.37);a=r<.13?vec3(.30,.03,.025):r<.27?vec3(.52,.52,.50):r<.40?vec3(.045,.09,.20):r<.52?vec3(.03):r<.64?vec3(.24,.26,.27):r<.75?vec3(.10,.19,.12):r<.86?vec3(.46,.38,.24):vec3(.10,.25,.34);a*=mix(.85,1.05,big);a=mix(a,vec3(.22,.18,.14),smoothstep(.65,.05,vW.y+mid*.3)*.55);ro=mix(.2,.4,t3.r);ns=.012;me=.05;
 {vec3 v=normalize(uE-vW),nw=normalize(vN);float fr=.045+.95*pow(1.-max(dot(nw,v),0.),5.);em=skyc(reflect(-v,nw))*fr*.75;}
}else if(t==11){a=vec3(.035)*mix(.7,1.6,mid);ro=.8;
}else if(t==12){vec2 q=vec2(atan(vR.z,vR.x)*.35+vR.x,vR.y*.45);a=ph(L_rock,q.yx*1.6)*vec3(.62,.50,.40);nn=pn.yx*1.3;ns=1.;
}else if(t==13){a=mix(vec3(.22,.12,.08),vec3(.30,.20,.15),t1.r);me=.4;ro=.7;
}else if(t==15){vec4 g=texture(uN0,u*1.5);a=mix(vec3(.20,.185,.17),vec3(.42,.385,.35),g.a)*mix(.28,1.1,smoothstep(.08,.6,g.g));a*=mix(.75,1.1,big);nn=(texture(uN1,u*1.5).xy*2.-1.)*2.2;ns=1.;
}else if(t==16||t==50){float kn=smoothstep(.45,.0,length(vR.xz-vec2(.50,.27)))*step(abs(vR.y),.7),tip=smoothstep(.5,.1,length(vR.xz-vec2(.1,-.5)));float vein=texture(uN0,vR.xy*.31+vR.z*.2).r;a=mix(vec3(.62,.385,.285),vec3(.66,.33,.245),clamp(kn*.7+tip*.6+(vein-.5)*.8,0.,1.));vec2 su=u*2.6;vec4 po=texture(uN0,su);a*=mix(.86,1.06,smoothstep(.05,.45,po.g));a*=mix(.92,1.05,texture(uN0,u*.9).r);float fw=smoothstep(.16,.0,abs(fract(atan(vR.z,vR.x)*3.2)-.5)*2.)*kn;a*=1.-.18*fw;ro=mix(.42,.58,po.r);ns=.34;nn=texture(uN1,su).xy*2.-1.;nn+=(texture(uN1,u*.8).zw*2.-1.)*.5;if(t==50){a=vec3(.72,.50,.42);ro=.22;ns=.04;}
 float nl2=dot(normalize(vN),SUN);em=vec3(.30,.075,.032)*(smoothstep(-.35,.15,nl2)-smoothstep(.1,.7,nl2))*SUNC*.045;
}else if(t==17){float an2=atan(vR.z,vR.x)/6.2832;float w1=sin((an2*90.+vR.y*16.)*3.1416),w2=sin((an2*90.-vR.y*16.)*3.1416);float fo=texture(uN0,vec2(an2,vR.y*.09)).r;float aa=smoothstep(.05,.25,fwidth(vR.y));a=vec3(.055,.095,.15)*mix(1.+.22*w1*w2,1.,aa)*mix(.55,1.4,fo);if(vR.y<.62)a*=.72;ro=1.;ns=.5;nn=n1.zw*1.2;
}else if(t==18){a=vec3(.56,.57,.58)*mix(.72,1.05,t1.r);float sc=smoothstep(.60,.72,texture(uN0,vec2(u.x*.9,u.y*.12)).r);float pit=smoothstep(.75,.9,t3.r)*.5;a=mix(a,vec3(.24,.16,.11),smoothstep(.62,.8,big)*.5);a*=1.-.35*pit;ro=mix(.24,.46,t3.r)+sc*.15;me=.92;ns=.10;
}else if(t==19){float an3=atan(vR.z,vR.x);float g=texture(uN0,vec2(an3*.11,vR.y*.03)).r,g2=texture(uN0,vec2(an3*.62,vR.y*.045)).r,g3=texture(uN0,vec2(an3*1.9,vR.y*.09)).r;a=mix(vec3(.23,.12,.055),vec3(.52,.33,.17),g*.5+g2*.35+g3*.25);a*=mix(.72,1.05,t1.r)*mix(.55,1.,smoothstep(-.9,.8,abs(vR.y)));ro=mix(.38,.6,g3);ns=.05;
}else if(t==20){a=ph(L_plk,u*.8)/.35*mix(vec3(.12,.065,.035),vec3(.34,.23,.14),ti);nn=pn*.5;ro=.35+.3*pr;ns=.4;amb=.65;
}else if(t==27){a=ph(L_plk,u.yx*1.5)/.35*vec3(.46,.33,.20);nn=pn;ns=1.;
}else if(t==21){a=vec3(.016,.02,.023);ro=.05;ns=.0;{vec3 v=normalize(uE-vW),nw=normalize(vN);float fr=.06+.94*pow(1.-max(dot(nw,v),0.),4.);em=skyc(reflect(-v,nw))*fr*.9+vec3(.012,.014,.016)*uAmb;}
}else if(t==22){float st=ti;vec3 q=st<.5?vec3(.49,.48,.455):st<1.5?vec3(.56,.49,.375):st<2.5?vec3(.42,.49,.53):st<3.5?vec3(.35,.20,.145):st<4.5?vec3(.33,.40,.45):st<5.5?vec3(.42,.40,.37):st<6.5?vec3(.26,.30,.33):st<7.5?vec3(.62,.50,.30):st<8.5?vec3(.60,.42,.36):vec3(.55,.56,.50);a=q*mix(.78,1.12,big);
 if(an.y<.5){vec2 w=vec2(fract(u.x/3.2)*3.2,fract(vR.y/2.8)*2.8),c=floor(vec2(u.x/3.2,vR.y/2.8));float aa=fwidth(u.x)*1.1+.008,r=h2(c+floor(vR.zx/40.));bool gl=st>3.5&&st<6.5;float x0=gl?.12:.8,x1=gl?3.08:2.4,y0=gl?.35:.85,y1=gl?2.65:2.35;float k=smoothstep(x0-aa,x0+aa,w.x)*smoothstep(x1+aa,x1-aa,w.x)*smoothstep(y0-aa,y0+aa,w.y)*smoothstep(y1+aa,y1-aa,w.y);
  float sm=min(min(w.x,3.2-w.x),min(w.y,2.8-w.y));if(!gl){a*=mix(1.,.62,(1.-smoothstep(.02,.05+aa,sm))*smoothstep(.5,.05,aa));a*=1.-.3*smoothstep(.45,.75,texture(uN0,vec2(u.x*.5,vR.y*.03)).r);if(st<3.5&&mod(c.x,3.)==1.&&vR.y>2.8){float b=smoothstep(1.1+aa,1.1-aa,w.y)*smoothstep(.1,.2,w.x);a=mix(a,vec3(.40,.43,.42)*mix(.8,1.05,mid),b);a*=1.-.5*smoothstep(1.1,1.25,w.y)*smoothstep(1.7,1.2,w.y);k*=1.-b;}}
  vec3 v=normalize(vW-uE);vec3 rf=reflect(v,normalize(vN));float fr=(gl?.32:.10)+.6*pow(1.-max(dot(-v,normalize(vN)),0.),4.);vec3 in_=mix(vec3(.035,.04,.045),vec3(.22,.19,.15),step(.6,r)*.8)*uAmb;vec3 g=mix(in_,skyc(rf),fr);float fm=gl?0.:smoothstep(.09+aa,.09-aa,min(min(w.x-x0,x1-w.x),min(w.y-y0,y1-w.y)));g=mix(g,vec3(.55)*uAmb*.8,fm*step(.3,fract(r*7.)));a*=1.-k;em=g*k+mix(vec3(1.,.62,.28),vec3(.8,.9,1.),step(.8,fract(r*9.)))*k*step(mix(.97,.55,uNight),fract(r*13.))*mix(.35,.7,uNight);ns=.05;if(st>2.5&&st<3.5){a=ph(L_fac,vec2(u.x,vR.y+1.2));nn=pn;ro=pr;ns=.6;em=vec3(1.,.62,.28)*step(.93-.4*uNight,r)*k*uNight*.6;}else if(st>5.5&&st<6.5){a=ph(L_off,vec2(u.x,vR.y));nn=pn;ro=pr*.7;ns=.4;em=vec3(.8,.9,1.)*step(.55,r)*k*uNight*.5;}}else a=ph2(L_asp,u,big)*.7;
}else if(t==26){a=mix(vec3(.30,.10,.07),vec3(.16,.22,.17),step(.5,ti));a=mix(a,vec3(.22,.12,.07),smoothstep(.5,.72,t1.r)*.8)*mix(.75,1.1,big);ro=.6;ns=.12;}
else if(t==28){float r=fract(ti*7.7),k=h2(floor(vR.xz*3.)+floor(vR.y*3.));vec3 A=r<.4?vec3(.52,.33,.05):r<.62?vec3(.50,.17,.045):r<.82?vec3(.20,.24,.06):vec3(.42,.36,.09);a=mix(A,A*vec3(1.25,1.1,.7),k)*mix(.5,1.15,t3.r);ro=.8;ns=.0;float b=max(dot(normalize(uE-vW),-SUN),0.);em=a*SUNC*.10*(.4+b)*shade(vW,normalize(vN));}
else if(t==34){a=mix(vec3(.035,.075,.04),vec3(.10,.16,.07),t3.r)*mix(.6,1.2,mid);ro=.85;ns=.6;}
else if(t==33){float s2=smoothstep(.60,.68,texture(uN0,vec2(atan(vR.z,vR.x)*.05+vR.x,vR.y*.55)).r);a=mix(vec3(.62,.61,.58),vec3(.07,.065,.06),s2);ns=.3;}
else if(t==29){a=vec3(.52,.53,.54)*mix(.8,1.,t1.r);ro=.34;me=.8;ns=.04;}
else if(t==30){a=vec3(.62,.63,.64);ro=.1;em=vec3(1.,.93,.78)*(.12+uNight*2.2);ns=0.;}
else if(t==31){a=vec3(.34,.015,.012);ro=.15;em=vec3(.7,.02,.01)*(.12+uNight*.9);ns=0.;}
else if(t==35){a=vec3(.62,.38,.035)*mix(.7,1.05,mid);a=mix(a,vec3(.22,.12,.07),smoothstep(.60,.74,texture(uN0,u*.23+vR.xz*.017).r*.62+t1.r*.38)*.7);a*=mix(.7,1.05,t2.r);ro=.5;ns=.05;}
else if(t==36){vec3 k=ph(L_rft,u);float y=dot(k,vec3(.333));a=ti<.2?k*1.25:ti<.5?y*vec3(1.05,1.30,1.05):y*vec3(1.15,1.12,1.12);a*=mix(.62,1.2,big)*mix(.85,1.1,mid);a=mix(a,vec3(.16,.17,.09),smoothstep(.60,.75,t2.r+t1.r*.12)*.45);nn=pn;ns=1.1;ro=.55+.4*pr;}
else if(t==37){float r=fract(ti*.37);vec3 A=r<.3?vec3(.46,.38,.21):r<.6?vec3(.19,.29,.25):r<.8?vec3(.22,.31,.40):vec3(.40,.20,.145);a=ph(L_sid,u)/.35*A;nn=pn;ns=1.;ro=.5+.4*pr;a*=mix(.75,1.1,big);a=mix(a,vec3(.33,.29,.245),smoothstep(.62,.78,t1.r*.7+t2.r*.4)*.6);a*=mix(.6,1.,smoothstep(0.,.8,vR.y));}
else if(t==38){a=vec3(.045,.045,.05)*mix(.7,1.4,t3.r);ro=mix(.35,.55,t1.r);me=.6;ns=.12;}
else if(t==39){float r=fract(ti*4.3);vec3 A=r<.3?vec3(.62,.08,.05):r<.6?vec3(.04,.22,.45):r<.8?vec3(.66,.42,.04):vec3(.05,.33,.19);vec2 q=vR.xy;float b1=step(.5,fract(q.y*.9+.2)),l=smoothstep(.45,.5,texture(uN0,vec2(q.x*.23,floor(q.y*1.8)*.37)).r)*step(.35,fract(q.y*1.8))*step(fract(q.y*1.8),.8);a=mix(A,vec3(.78),l*step(.5,an.z));ro=.35;em=a*(.04+uNight*1.1);ns=.02;}
else if(t==40){float f=an.y>.7?vR.x:u.x;float w=sin(f*18.);vec3 A=ti<.15?vec3(.40,.42,.42):ti<.4?vec3(.18,.28,.36):ti<.6?vec3(.42,.43,.41):vec3(.30,.13,.09);a=A*.85*ph2(L_stl,u,mid)/.35*(.82+.18*w)*mix(.75,1.08,big);a=mix(a,vec3(.21,.105,.055)*mix(.7,1.3,t3.r),smoothstep(.58,.74,texture(uN0,vec2(u.x*.3,vR.y*.05)).r)*.8);nn=pn*.4;nn.x+=cos(f*18.)*1.1;ns=.5;ro=.5;me=.35;}
else if(t==41){a=ph2(L_asp,u,big)*mix(.5,.85,mid);nn=pn;ns=.8;float mz=abs(vR.z-ti);a=mix(a,vec3(.5),step(mz,.07)*step(fract(vR.x/6.),.5)*.75*smoothstep(.3,.5,t3.r+.15));if(abs(vR.z-ti)>4.3)a=ph(L_pav,u)*.95;ro=.92;}
else if(t==42){vec2 q=vec2(fract(u.x/3.2)*3.2-1.,vR.y);float k=min(min(abs(q.x-.12),abs(q.x-1.08)),min(abs(q.y-.2),min(abs(q.y-1.05),abs(q.y-1.95))));a=mix(vec3(.17,.10,.065),vec3(.27,.16,.095),texture(uN0,vec2(u.x*1.6,vR.y*.08)).r)*mix(.5,1.,smoothstep(0.,.03,k));if(length(q-vec2(1.02,1.))<.05){a=vec3(.6,.5,.3);me=.8;ro=.3;}else ro=.5;ns=.05;}
else if(t==43||t==44||t==49){bool st=t==44,bl=t==49;vec3 A;if(st)A=ti<.5?vec3(.52,.49,.44):ti<1.5?vec3(.46,.40,.33):vec3(.40,.41,.42);else A=ti<.5?vec3(.66,.54,.30):ti<1.5?vec3(.68,.60,.46):ti<2.5?vec3(.62,.38,.30):ti<3.5?vec3(.42,.52,.50):ti<4.5?vec3(.60,.44,.42):ti<5.5?vec3(.50,.55,.42):vec3(.62,.58,.52);
 A*=st?.86:.84;a=A*(st?ph2(L_cast,u,big)/vec3(.346,.300,.232):ph2(L_stu,u,big)/.35)*mix(.82,1.1,big);nn=pn;ro=.5+.45*pr;vec3 tr=st?A*1.12:vec3(.72,.70,.65);float pu=fract(u.x/3.2)*3.2,pv=fract(vR.y/2.8)*2.8,aa=fwidth(u.x)+fwidth(vR.y);vec2 d=abs(vec2(pu-1.6,pv-1.6))-vec2(.8,.75);float fr=max(d.x,d.y);if(an.y<.5){
  if(st){vec2 q=vec2(u.x/1.6+.5,vR.y/1.4);vec2 jj=vec2(min(fract(q.x),1.-fract(q.x))*1.6,min(fract(q.y),1.-fract(q.y))*1.4);float jo=min(jj.x,jj.y);a*=mix(mix(.35,1.,smoothstep(.0,.016,jo)),.96,smoothstep(.02,.09,aa));a*=.88+.20*h2(floor(q));ro=.35+.4*pr;}
  else if(vR.y<2.75){vec2 q=vec2(u.x/1.07+.5*mod(floor(vR.y/.46),2.),vR.y/.46);float jo=min(min(fract(q.x),1.-fract(q.x))*1.07,min(fract(q.y),1.-fract(q.y))*.46);a=mix(A*.82,vec3(.50,.47,.42),.4)*mix(.8,1.08,big);a*=mix(.55,1.,smoothstep(.01,.05+aa,jo));nn.y+=(smoothstep(.0,.06,jo)-1.)*.6;}
  if(!st&&!bl&&fr>0.&&fr<.2&&pv<2.7){a=tr*mix(.85,1.05,mid);nn+=vec2(step(d.y,d.x)*sign(pu-1.6),step(d.x,d.y)*sign(pv-1.6))*.35*step(.13,fr);}
  float band=smoothstep(.16+aa*.5,.15,abs(pv-2.68));if(!st&&vR.y>2.6)a=mix(a,tr*mix(.8,1.02,step(2.68,pv)),band);float str=texture(uN0,vec2(u.x*.6,vR.y*.04)).r;a*=1.-.3*smoothstep(.45,.78,str);if(!st){float pe=smoothstep(.655,.685,t2.r+t1.r*.10);vec3 bk=ph(L_bro,u)*1.05;a=mix(a,bk,pe*.92);nn=mix(nn,pn,pe);}a*=mix(.58,1.,smoothstep(0.,1.2,vR.y+big));}ns=.75;}
else if(t==45){a=vR.y<.9?vec3(.30,.05,.035):vec3(.045,.075,.13);a=mix(a,vec3(.55),smoothstep(.03,.0,abs(vR.y-.95)-.08));if(an.y>.6)a=vec3(.20,.10,.075);a*=mix(.75,1.1,big);a=mix(a,vec3(.24,.12,.06),smoothstep(.55,.75,texture(uN0,vec2(u.x*.35,vR.y*.06)).r)*.65);a*=ph2(L_stl,u,mid)/.35;nn=pn;a*=mix(.6,1.,smoothstep(0.,.03,min(fract(u.x/2.75),1.-fract(u.x/2.75))*2.75));ro=.45;me=.1;ns=.4;}
else if(t==46){float r=fract(ti*3.71);vec3 A=r<.17?vec3(.42,.055,.035):r<.33?vec3(.03,.12,.27):r<.47?vec3(.05,.23,.15):r<.6?vec3(.55,.24,.03):r<.74?vec3(.50,.51,.50):r<.87?vec3(.26,.11,.07):vec3(.03,.27,.32);float f=an.x>.7?u.x:vR.x,w=clamp(sin(f*22.)*2.2,-1.,1.);a=A*ph2(L_stl,u,mid)/.35*(.86+.14*w)*mix(.82,1.08,big);if(an.z>.7){vec2 q=vR.xy;float lg=smoothstep(.02,.0,abs(q.y-.35)-.24)*step(-1.7,q.x)*step(q.x,.9)*step(.42,texture(uN0,vec2(floor(q.x*3.2)*.171+r,.3)).r);a=mix(a,vec3(.72),lg*.85);}a=mix(a,vec3(.25,.13,.07),smoothstep(.60,.78,texture(uN0,vec2(u.x*.3,vR.y*.07)+r).r)*.75);nn.x+=cos(f*22.)*.9*step(abs(sin(f*22.)),.45);ns=.4;ro=.5;me=.1;}
else if(t==47){vec2 q=vR.xz;if(an.z>.5||an.y>.5)q=vR.xy;float d=length(fract(vec2(0.))+vec2(u.x,0.));a=vec3(.74,.70,.58);em=vec3(1.,.85,.55)*uNight*.7;}
else if(t==48){float n=texture(uN0,vec2(atan(vR.z,vR.x)*14.,vR.y*.045)).r,n4=texture(uN0,vec2(atan(vR.z,vR.x)*60.,vR.y*.2)).r;a=mix(vec3(.055,.075,.035),vec3(.17,.135,.055),n)*mix(.55,1.35,n4);if(uSnow>.5)a=mix(a,vec3(.55,.60,.68),.45*n4+.2);ns=0.;ro=1.;}
// снег на крышах и мокрые поверхности
if(uSnow>0.&&rn.y>.3&&vI.y<.4&&(t<1||t==5||t==8||(t>9&&t<16)||t==21||t==22||(t>23&&t<27)||t==29||(t>=35&&t<=49&&t!=38&&t!=42))){float c=smoothstep(.3,.62,rn.y+(t1.r-.5)*.35)*smoothstep(-.1,.25,(t==21||t==10?.1:.5)+(big-.42)*1.2+(t3.r-.5)*.5);a=mix(a,vec3(.52,.565,.64)*mix(.88,1.06,mid),c);ns=mix(ns,.18,c);ro=mix(ro,.7,c);me*=1.-c;em*=1.-c;}
if(uWet>0.&&t!=6&&t!=32&&t!=16&&t!=17){float c=uWet*(rn.y>.5?1.:.45)*(t==3||t==1||t==7||t==20?0.:1.);a*=1.-.38*c*(1.-me);ro=mix(ro,rn.y>.5?.16:.5,c*.8);ns*=1.-.5*c;}
// трещины вокруг места удара
if(vC.w>0.){float d=distance(vR,vC.xyz),m=clamp(1.-d/vC.w,0.,1.);if(m>0.&&t!=6&&t!=32){float c=min(texture(uN0,u*.13+vC.xy*.07).b,texture(uN0,u*.31+.4).b*1.6);float wd=.10*m*m+.012;float k=smoothstep(wd,wd*.25,c)*smoothstep(0.,.18,m);a*=1.-.86*k;a=mix(a,vec3(.6,.58,.55),.35*m*(1.-k));}}
float du=vI.y;if(du>0.&&t!=4){float top=smoothstep(-.2,.9,normalize(vN).y);a=mix(a,vec3(.60,.575,.54),clamp(du*(.18+.5*top)*smoothstep(.25,.65,mid+top*.25),0.,.8));ro=mix(ro,.95,du*.6);}
vec3 ln=normalize(rn+(T*nn.x+B*nn.y)*ns);vec3 gn=normalize(vN),n=normalize(rot(vQ,ln));
vec3 c=lit(a,n,gn,vW,ro,me,amb)+em;o=vec4(fogit(c,vW,uE),1.);}`;
const VS_GND =
  COMMON +
  `layout(location=0)in vec3 a;uniform mat4 uVP;uniform vec3 uE;out vec3 vW;void main(){vW=vec3(a.x,a.y,a.z*700.+uE.z);gl_Position=uVP*vec4(vW,1.);}`;
const GRASS = `vec3 grassm(vec2 u){float ti=mix(texture(uN0,mat2(.8,.6,-.6,.8)*u*.017).r,texture(uN0,mat2(.6,-.8,.8,.6)*u*.043).r,.5);vec3 g=mix(vec3(.66,.80,.95),vec3(1.10,.86,1.05),smoothstep(.38,.64,ti));return g*mix(.72,1.12,texture(uN0,u*.21).r);}`;
const FS_GND =
  COMMON +
  LIGHT +
  PHOTO +
  GRASS +
  `in vec3 vW;out vec4 o;uniform sampler2D uG,uD,uMir;uniform float uStyle,uMirG,uRail;uniform vec2 uPx;void main(){vec2 u=vW.xz;vec4 t1=texture(uN0,u*.31),t2=texture(uN0,u*.037),t3=texture(uN0,u*1.4),t4=texture(uN0,u*3.7);vec4 n1=texture(uN1,u*.6)*2.-1.,n3=texture(uN1,u*2.1)*2.-1.;vec2 g=u/640.+.5;vec4 m=vec4(0.);if(all(greaterThan(g,vec2(0.)))&&all(lessThan(g,vec2(1.))))m=texture(uG,g);float dist=length(uE-vW);
float ed=.5+(t3.r-.5)*.10,aa=clamp(fwidth(m.r)*.8,.03,.5),k=smoothstep(ed-aa,ed+aa,m.r),ab=clamp(fwidth(m.b)*.8,.03,.5),kp=smoothstep(.5-ab,.5+ab,m.b);
vec3 gr=ph2(L_grs,u,t2.r+(t1.r-.5)*.3)*vec3(.62,.66,.60)*grassm(u);vec2 ng=pn;vec3 di=${COARSE ? 'ph(L_rub,u)' : 'ph2(L_rub,u,t2.r)'}*vec3(.72,.56,.42)*mix(.75,1.1,t3.r);vec2 nd=pn;float dk=smoothstep(.42,.62,m.g*(1.-m.r)*.7+t2.r*.44+t1.r*.14);vec3 a=mix(gr,di,dk);float ns=1.,ro=.95;
float lf=step(.80,t3.a)*smoothstep(.45,.62,texture(uN0,u*.05+.7).r)*(1.-uSnow);a=mix(a,mix(vec3(.36,.20,.05),vec3(.26,.095,.035),t1.a),lf*.6);
vec3 as,pc;float nk=.30;vec2 nn=n1.xy*.5+n3.xy*.5;
// асфальт: заплатки, трещины, следы колёс
{as=ph2(L_asp,u,t2.r);as=mix(vec3(dot(as,vec3(.333))),as,.35)*mix(.66,.98,smoothstep(.25,.75,t2.r))*vec3(1.03,1.,.97);nn=pn;nk=.9;vec2 pq=u/vec2(5.3,3.7);vec2 pi=floor(pq),pf=fract(pq);float ph=fract(sin(dot(pi,vec2(12.98,78.23)))*43758.5);if(ph>.80){vec2 e=min(pf,1.-pf)*vec2(5.3,3.7);float r=min(e.x,e.y)-.5-ph*.4;as=mix(as,as*vec3(.62),smoothstep(0.,.05,r));as*=1.-.45*smoothstep(.07,.0,abs(r));}
float cr=smoothstep(.035,.0,texture(uN0,u*.045).b)*smoothstep(.45,.6,t2.r)+smoothstep(.03,.0,texture(uN0,u*.11+.3).b)*smoothstep(.52,.66,texture(uN0,u*.029+.1).r)*.8;as*=1.-.6*min(cr,1.);as=mix(as,as*.6,smoothstep(.66,.72,texture(uN0,u*.021+.2).r)*.6);}
if(uStyle>.5){as=ph(L_cob,u.yx)*mix(.62,1.05,t2.r)*vec3(.92,.90,.92);nn=pn.yx*1.2;nk=1.;}
{pc=uStyle>.5?ph(L_fan,u)*mix(1.1,1.6,t2.r):ph(L_pav,u)*vec3(.80,.80,1.02)*mix(.72,1.05,t2.r)*mix(.9,1.08,t1.r);}vec2 np=pn;
a=mix(a,mix(as,pc,kp),k);ns=mix(ns,mix(nk,.8,kp),k);nn=mix(mix(ng,nd,dk),mix(nn,np,kp),k);
vec2 d=all(lessThan(abs(g-.5),vec2(.5)))?texture(uD,g).rg:vec2(0.);float dm=d.r*smoothstep(.1,.55,t1.r*.5+t3.r*.3+d.r*.6);
float pt=mix(.655,.44,uWet)+(uSnow>.5?9.:0.),pud=k*mix(1.,uWet*.6,kp)*smoothstep(pt,pt+.05,texture(uN0,u*.023+.41).r+t1.r*.05)*(1.-clamp(d.r*2.+d.g*2.,0.,1.));float wet=max(pud,uWet*mix(.25,.62,k));a*=mix(1.,.48,wet);ro=mix(mix(ro,.05,pud),mix(.6,.22,k),uWet*(1.-pud));ns*=1.-pud*.985;
a=mix(a,vec3(.52,.495,.46),clamp(dm*1.1,0.,.9));if(d.g>.02){float c=min(texture(uN0,u*.12).b,texture(uN0,u*.33).b*1.5);a*=1.-.85*smoothstep(.02+.13*d.g,.0,c)*smoothstep(.02,.3,d.g);a*=1.-.35*d.g;}
if(abs(u.y-uRail)<4.4&&(uRiv.x>uRiv.y||u.x<uRiv.x||u.x>uRiv.y))a=mix(a,vec3(.27,.245,.22)*(.55+.7*t3.g),smoothstep(4.4,2.8,abs(u.y-uRail)+t1.r));
if(uSnow>.5){vec3 sn=vec3(.50,.545,.62)*mix(.88,1.06,t1.r);float tr=smoothstep(.36,.62,t1.r*.55+t2.r*.6);float c=mix(1.-smoothstep(.60,.74,t3.r*.5+t2.r*.55)*.55,mix(.18+.45*tr,.62+.3*tr,kp),k);c*=1.-clamp(d.r*.8+d.g*1.6,0.,1.)*.8;a=mix(a,sn,clamp(c,0.,1.));ns=mix(ns,.30,c);ro=mix(ro,.62,c);}
vec3 gn=vec3(0,1,0);if(u.x>uRiv.x&&u.x<uRiv.y){float bw=uRiv.z>.5?.5:5.;float sx=u.x<uRiv.x+bw?1.:u.x>uRiv.y-bw?-1.:0.;gn=uRiv.z>.5&&sx!=0.?vec3(sx,.05,0.):normalize(vec3(sx*.54,.84,0.));if(uRiv.z>.5&&sx!=0.){vec2 q=vec2(vW.z/1.4,vW.y/.55);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float jo=min(min(f.x,1.-f.x)*1.4,min(f.y,1.-f.y)*.55);a=ph(L_cast,vec2(vW.z,vW.y))*mix(.75,1.15,fract(sin(dot(floor(q),vec2(12.9,78.2)))*437.))*mix(.4,1.,smoothstep(0.,.03,jo));a*=mix(.45,1.,smoothstep(-1.1,-.6,vW.y));}else{float wt=smoothstep(-.2,-1.5,vW.y+t1.r*.6);if(uSnow<.5)a=mix(mix(a,vec3(.33,.27,.19)*mix(.7,1.1,t1.r),smoothstep(0.,-.5,vW.y)),vec3(.10,.088,.06),wt);}}
vec3 n=normalize(gn+vec3(nn.x*ns,0.,nn.y*ns));if(uWet>.5&&pud>.3){vec2 q=u*1.6;vec2 c=floor(q);float r=fract(sin(dot(c,vec2(12.9,78.2)))*437.5),tt=fract(uTime*1.3+r);vec2 f=fract(q)-.5;float l=length(f);n=normalize(n+vec3(f.x,0.,f.y)*sin((l-tt*.5)*60.)*smoothstep(.06,.0,abs(l-tt*.5))*(1.-tt)*.5);}
vec3 c=lit(a,n,gn,vW,ro,0.,1.);if(uMirG>.5&&wet>.05&&gn.y>.9){vec2 su=gl_FragCoord.xy*uPx+n.xz*vec2(.03,.05);vec4 mr=texture(uMir,su);if(uWet>.3&&pud<.5){mr=mr*.4+texture(uMir,su+vec2(0.,.012))*.3+texture(uMir,su-vec2(0.,.012))*.3;}vec3 v=normalize(uE-vW);float f=.03+.97*pow(1.-max(v.y,0.),5.);c=mix(c,mr.rgb/max(mr.a,.01),mr.a*f*mix(.45,1.,pud)*clamp(wet*1.6,0.,1.));}o=vec4(fogit(c,vW,uE),1.);}`;
const VS_MRK =
  COMMON +
  `layout(location=0)in vec4 a;uniform mat4 uVP;out vec3 vW;flat out float vK;void main(){vW=a.xyz;vK=a.w;gl_Position=uVP*vec4(vW,1.);}`;
const FS_MRK =
  COMMON +
  LIGHT +
  `in vec3 vW;flat in float vK;out vec4 o;void main(){vec2 u=vW.xz;float n=texture(uN0,u*.42).r,n2=texture(uN0,u*1.9).r;vec3 gn=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(gn,uE-vW)<0.)gn=-gn;vec3 a=vec3(.62,.62,.60);float al=smoothstep(.30,.48,n*.55+n2*.5)*.86,ro=.8,me=0.;if(vK>.5&&vK<1.5){float s=abs(gn.x)>.5||abs(gn.z)<.5&&abs(dFdx(vW.x))>abs(dFdx(vW.z))?vW.z+vW.x:vW.x+vW.z;a=vec3(.33,.32,.30)*mix(.7,1.15,n)*mix(.8,1.1,n2);a*=mix(.5,1.,smoothstep(0.,.03,abs(fract(s)-.5)*-1.+.5));al=1.;}if(vK>1.5){a=vec3(.42,.40,.38);al=1.;ro=.25;me=.85;}if(uSnow>.5){if(vK<.5)al*=.28;else if(vK<1.5)a=mix(a,vec3(.5,.545,.62),.75);}if(uWet>0.){a*=.8;ro*=.4;}o=vec4(fogit(lit(a,gn,gn,vW,ro,me,1.),vW,uE),al);}`;
const VS_WAT =
  COMMON +
  `layout(location=0)in vec2 a;uniform mat4 uVP;uniform vec3 uE;out vec3 vW;void main(){vW=vec3(mix(uRiv.x,uRiv.y,a.x*.5+.5),-1.1,a.y*1200.+uE.z);gl_Position=uVP*vec4(vW,1.);}`;
const FS_WAT =
  COMMON +
  LIGHT +
  `in vec3 vW;out vec4 o;uniform sampler2D uMir;uniform float uMirW;uniform vec2 uPx;void main(){vec2 u=vW.xz;float t=uTime;vec2 a=texture(uN1,u*.045+vec2(.004,.021)*t).zw+texture(uN1,u*.11+vec2(-.013,.03)*t).zw+texture(uN1,u.yx*.31+vec2(.05,-.02)*t).zw-1.5;float ds=length(uE-vW);bool sea=uRiv.y>500.;if(sea)a=a*1.5+(texture(uN1,u*.012+vec2(.006,.003)*t).zw-.5)*2.;vec3 n=normalize(vec3(a.x,(sea?2.2:3.2)+ds*.02,a.y)),v=normalize(uE-vW),r=reflect(-v,n);r.y=abs(r.y);float f=.03+.97*pow(1.-max(dot(n,v),0.),5.);vec3 s=skyc(r);float sh=shade(vW,vec3(0,1,0));vec3 deep=vec3(.050,.075,.058)*(SUNC*.22*sh+uAmb*.45);float e=min(vW.x-uRiv.x,uRiv.y-vW.x)-(uRiv.z>.5?.3:1.7);if(uMirW>.5){vec4 mr=texture(uMir,gl_FragCoord.xy*uPx+n.xz*vec2(.10,.16));s=mix(s,mr.rgb/max(mr.a,.01),mr.a);}if(sea)deep*=vec3(.75,1.05,1.35);
if(uSnow>.5){float sc=smoothstep(.40,.58,texture(uN0,u*.05).r+texture(uN0,u*.31).r*.25);vec3 ic=mix(vec3(.17,.25,.30),vec3(.36,.45,.50),texture(uN0,u*.19).r);float ck=smoothstep(.03,.0,texture(uN0,u*.07).b);ic=mix(ic,vec3(.7,.78,.82),ck*.7);vec3 A=mix(ic,vec3(.49,.54,.62),sc);vec3 N=normalize(vec3(a.x*.15*sc,1.,a.y*.15*sc));vec3 ci=lit(A,N,vec3(0,1,0),vW,mix(.12,.7,sc),0.,1.);o=vec4(fogit(ci,vW,uE),1.);return;}
vec3 c=mix(deep,s,f)+SUNC*pow(max(dot(r,SUN),0.),420.)*2.2*sh;if(sea){float w=smoothstep(.60,.72,texture(uN0,u*.02+t*.004).r*.5+texture(uN0,u*.13-t*.01).r*.55);c+=vec3(.35)*uAmb*w*.5;}if(uWet>.5)c+=vec3(.05)*uAmb*step(.93,texture(uN0,u*1.7+floor(t*9.)*.37).a);float fo=smoothstep(.9,.0,e+sin(u.y*1.3+t)*.12)*smoothstep(.45,.62,texture(uN0,u*.4+t*.01).r);c=mix(c,vec3(.6)*uAmb,fo*.5);for(int i=0;i<uLn;i++){vec3 l=normalize(uL[i].xyz-vW);c+=vec3(1.,.66,.34)*pow(max(dot(r,l),0.),90.)*.8*uL[i].w;}o=vec4(fogit(c,vW,uE),clamp(.35+e*.5,.0,.97));}`;
const VS_FOL =
  COMMON +
  FOLV +
  `out vec3 vW,vN;flat out vec2 vS;flat out int vK;void main(){float sd;vec3 w=fol(vN,sd);vW=w;vS=vec2(sd,iN.w);vK=int(iK.x);gl_Position=uVP*vec4(w,1.);}`;
const FOLA = `uniform sampler2D uAt;in vec2 vU;float leaf(out vec3 c){vec4 t=texture(uAt,vU);vec2 f=fwidth(vU*vec2(2048.,1024.));float l=log2(max(max(f.x,f.y),1.));c=t.rgb;return t.a*(1.+l*.22);}`;
const VS_FOLS = COMMON + FOLV + `void main(){float sd;vec3 n;gl_Position=uVP*vec4(fol(n,sd),1.);}`;
const FS_FOLS =
  `#version 300 es
precision mediump float;` +
  FOLA +
  `void main(){vec3 c;if(leaf(c)<.5)discard;}`;
const FS_FOL =
  COMMON +
  LIGHT +
  FOLA +
  `in vec3 vW,vN;flat in vec2 vS;flat in int vK;out vec4 o;void main(){vec3 tx;if(leaf(tx)<.5)discard;float r=fract(vS.x*7.7);vec3 A;if(vK==2)A=mix(vec3(.034,.056,.034),vec3(.060,.082,.040),r);else if(vK==3)A=vec3(.16,.13,.11);else if(vK==5)A=mix(vec3(.072,.095,.036),vec3(.135,.115,.045),r);else A=r<.24?vec3(.255,.180,.062):r<.34?vec3(.205,.092,.045):r<.58?vec3(.165,.150,.055):vec3(.078,.102,.038);if(vK==7)A*=.62;A=mix(A,A.grb*vec3(.9,.9,.6),(fract(vW.x*.7+vW.z*.9)-.5)*.35);A*=mix(.55,1.25,tx.r)*mix(.45,1.05,vS.y);vec3 n=normalize(vN);if(uSnow>.5){float c=smoothstep(.1,.75,n.y+(tx.r-.6)*.9);A=mix(A,vec3(.50,.55,.63),c*(vK==3?.5:.72));}if(uWet>0.)A*=.75;vec3 v=normalize(uE-vW);float sh=shade(vW,n);float nl=clamp(dot(n,SUN)*.6+.4,0.,1.),tr=pow(max(dot(-v,SUN),0.),3.)*.9+.25;vec3 c=A*SUNC*sh*(nl*.75+tr*(vK==2?.06:.22)*(1.-nl*.4))+A*amb3(n)*1.15*mix(.35,1.1,vS.y);for(int i=0;i<uLn;i++){vec3 l=uL[i].xyz-vW;float d2=dot(l,l);if(d2<520.){float q=1.-d2/520.;c+=A*vec3(1.,.66,.34)*q*q*70./(d2+14.)*uL[i].w;}}o=vec4(fogit(c,vW,uE),1.);}`;
const VS_GRS =
  COMMON +
  GRASS.replace(
    'vec3 grassm',
    'uniform sampler2D uN0,uG,uD;uniform vec3 uE;uniform mat4 uVP;uniform float uTime;uniform int uGN;vec3 grassm',
  ) +
  `layout(location=0)in vec2 a;out vec2 vU;out vec3 vW;flat out vec4 vC;void main(){int id=gl_InstanceID>>1;ivec2 q=ivec2(id%uGN,id/uGN)-uGN/2;const float S=.62;vec2 c=floor(uE.xz/S)+vec2(q),h=fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5);vec2 p=(c+h)*S;float R=float(uGN)*S*.5,d=length(p-uE.xz);vec2 g=p/640.+.5;vec4 m=textureLod(uG,g,0.);float kd=textureLod(uD,g,0.).r+textureLod(uD,g,0.).g;float den=textureLod(uN0,p*.043,0.).r;float s=(.45+.75*h.x)*smoothstep(R,R*.72,d)*smoothstep(.42,.25,m.r)*smoothstep(.75,.45,m.g*.6+(1.-den)*.7)*(1.-smoothstep(.1,.4,kd));if(uSnow>.5)s*=step(.93,h.y)*.75;if(p.x>uRiv.x-.3&&p.x<uRiv.y+.3)s=0.;if(s<.12){gl_Position=vec4(2.,2.,2.,1.);return;}float an=h.y*6.283+float(gl_InstanceID&1)*1.571;vec2 dir=vec2(cos(an),sin(an));float up=a.y*.5+.5;vW=vec3(p.x,0.,p.y)+vec3(dir.x,0.,dir.y)*a.x*.42*s+vec3(dir.y*.18,.52,-dir.x*.18)*up*s+vec3(sin(uTime*1.6+p.x*.7+p.y*.4),0.,cos(uTime*1.2+p.y*.6))*.05*up*s;vU=(vec2(0.,1.)+vec2(clamp(a.x*.5+.5,.01,.99),1.-clamp(up,.01,.99)))/vec2(4.,2.);vC=vec4(uSnow>.5?vec3(.24,.19,.10):grassm(p)*vec3(.112,.118,.046)*mix(.9,1.7,h.x),h.y);gl_Position=uVP*vec4(vW,1.);}`;
const FS_GRS =
  COMMON +
  LIGHT +
  FOLA +
  `in vec3 vW;flat in vec4 vC;out vec4 o;void main(){vec3 tx;if(leaf(tx)<.42)discard;float up=clamp(vW.y*2.2,0.,1.);vec3 A=vC.rgb*mix(.62,1.25,tx.r)*mix(.72,1.08,up);float sh=shade(vW,vec3(0.,1.,0.));vec3 c=A*(SUNC*sh*.55+amb3(vec3(0.,1.,0.))*1.1*mix(.8,1.1,up));o=vec4(fogit(c,vW,uE),1.);}`;
const VS_PRC =
  COMMON +
  `layout(location=0)in vec2 a;uniform mat4 uVP;uniform vec3 uE,uR,uU;uniform float uTime;uniform sampler2D uN0;out vec2 q;flat out float vA;void main(){float i=float(gl_InstanceID);vec3 h=fract(sin(vec3(i*12.989,i*78.233,i*37.719))*43758.5);bool sn=uSnow>.5;vec3 B=vec3(46.,34.,46.);vec3 v=sn?vec3(.9*sin(uTime*.5+h.x*6.),-2.3-h.y,.7):vec3(1.5,-27.,.6);vec3 p=h*B+v*uTime;p=mod(p-uE,B)-B*.5;p.y-=2.;vec3 w=uE+p;q=a;vA=smoothstep(.5,.35,max(abs(p.x),abs(p.z))/B.x)*smoothstep(2.,6.,length(p));vec3 ax=sn?uU:normalize(vec3(-.055,1.,-.02));w+=uR*a.x*(sn?.045+.03*h.z:.009)+ax*a.y*(sn?.045+.03*h.z:.55);if(w.y<0.)vA=0.;gl_Position=uVP*vec4(w,1.);}`;
const FS_PRC =
  COMMON +
  `in vec2 q;flat in float vA;out vec4 o;void main(){float d=uSnow>.5?smoothstep(1.,.3,length(q)):(1.-abs(q.x))*(1.-q.y*q.y)*.30;o=vec4(uSnow>.5?vec3(.9,.95,1.)*(uAmb*.75+SUNC*.05):vec3(.75,.8,.85)*uAmb,d*vA*.85);}`;
const VS_FULL = `#version 300 es
layout(location=0)in vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,1.,1.);}`;
const FS_SKY =
  COMMON +
  `in vec2 v;out vec4 o;uniform mat4 uIV;uniform sampler2D uN0;uniform float uTime;void main(){vec4 p=uIV*vec4(v*2.-1.,1.,1.);vec3 d=normalize(p.xyz/p.w);float s=max(dot(d,SUN),0.);vec3 c=skyl(vec3(d.x,max(d.y,.004),d.z),0.);if(d.y<.004)c=mix(c,skyl(normalize(vec3(d.x,.035,d.z)),4.5),smoothstep(.004,-.03,d.y));c=mix(skyl(normalize(vec3(d.x,max(d.y,.035),d.z)),4.5),c,smoothstep(.0,.07,d.y));float az=atan(d.z,d.x)*.159155;float hl=.004+.011*texture(uN0,vec2(az*3.,.31)).r+.006*texture(uN0,vec2(az*17.,.7)).g+.0022*texture(uN0,vec2(az*90.,.2)).r;float cl=smoothstep(hl-.0008,hl+.0008,d.y);c+=(1.-uWet)*SUNC*((2.4-uNight*1.1)*smoothstep(uNight>.9?.9990:.99965,uNight>.9?.9992:.9999,s)+pow(s,220.)*.22);if(uNight>.9&&d.y>0.){vec3 g=floor(d*190.);float r=fract(sin(dot(g,vec3(12.98,78.23,37.7)))*43758.5);c+=vec3(.8,.85,1.)*step(.9965,r)*smoothstep(.5,.1,length(fract(d*190.)-.5))*d.y*.8;}vec3 hz=skyl(normalize(vec3(d.x,.035,d.z)),4.5);vec3 fr=mix(vec3(.050,.066,.034),vec3(.30,.33,.37),uSnow*.75)*(SUNC*.35+amb3(vec3(0.,1.,0.)))*mix(.7,1.2,texture(uN0,vec2(az*70.,d.y*9.)).r);c=mix(mix(fr,hz,.58+.4*uWet),c,cl);o=vec4(c,1.);}`;
const VS_GRV =
  COMMON +
  `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=4)in vec4 iA;layout(location=5)in vec4 iB;uniform mat4 uVP;out vec3 vW,vN;flat out float vK,vS;
void main(){vec3 ax=normalize(vec3(sin(iB.y*91.),cos(iB.y*57.),sin(iB.y*33.)+.01));float c=cos(iB.x),s=sin(iB.x);vec3 sc=vec3(1.,.55+.45*fract(iB.y*7.),.6+.5*fract(iB.y*13.));if(iB.z>.5&&iB.z<1.5)sc=vec3(1.25,.38,.6);if(iB.z>1.5&&iB.z<2.5)sc=vec3(1.3,.9+.5*fract(iB.y*9.),.05);if(iB.z>2.5&&iB.z<3.5)sc=vec3(2.6,.18,.25);
vec3 q=aP*sc;if(iB.z>5.5&&iB.z<7.5)sc=vec3(1.,.7,.06),q=aP*sc;if(iB.z<.5)q*=1.+.35*sin(aP.yzx*5.+iB.y*40.);q*=iA.w;vec3 n=aN;
#define RT(p) (p*c+cross(ax,p)*s+ax*dot(ax,p)*(1.-c))
vW=iA.xyz+RT(q);vN=RT(n);vK=iB.z;vS=iB.y;gl_Position=uVP*vec4(vW,1.);}`;
const FS_GRV =
  COMMON +
  LIGHT +
  `in vec3 vW,vN;flat in float vK,vS;out vec4 o;void main(){float r=fract(vS*17.3);vec3 a=mix(vec3(.40,.39,.37),vec3(.66,.64,.60),r);float ro=.95,me=0.;if(vK>.5)a=mix(vec3(.42,.17,.11),vec3(.58,.31,.21),r);if(vK>1.5){a=vec3(.20,.27,.26);ro=.07;}if(vK>2.5){a=mix(vec3(.5,.33,.18),vec3(.7,.53,.33),r);ro=.8;}if(vK>3.5)a=vec3(.09)+.07*r;if(vK>5.5)a=mix(vec3(.55,.32,.05),vec3(.48,.14,.04),r);if(vK>6.5)a=vec3(.06,.12,.05);if(vK>7.5){a=vec3(.75,.8,.82);ro=.2;}vec3 n=normalize(vN);vec3 c=lit(a,n,n,vW,ro,me,1.);if(vK>4.5&&vK<5.5)c=vec3(9.,4.2,1.1);o=vec4(fogit(c,vW,uE),1.);}`;
const VS_DST =
  COMMON +
  `layout(location=0)in vec2 a;layout(location=4)in vec4 iA;layout(location=5)in vec4 iB;uniform mat4 uVP,uSM;uniform vec3 uR,uU,uE;uniform sampler2DShadow uSh;out vec2 q;out vec3 vW;flat out vec4 vB;flat out float vL,vZ;
void main(){float c=cos(iB.y),s=sin(iB.y);q=a;vec2 r=mat2(c,s,-s,c)*a;vW=iA.xyz+(uR*r.x+uU*r.y)*iA.w;vB=iB;vec4 p=uSM*vec4(iA.xyz+SUN*iA.w*.5,1.);vec3 k=p.xyz*.5+.5;float l=0.;for(int i=0;i<4;i++)l+=textureLod(uSh,vec3(k.xy+(vec2(i&1,i>>1)-.5)*.012,k.z-.002),0.);vL=k.x<0.||k.x>1.||k.y<0.||k.y>1.?1.:l*.25;gl_Position=uVP*vec4(vW,1.);vZ=gl_Position.w;}`;
const FS_DST =
  COMMON +
  `in vec2 q;in vec3 vW;flat in vec4 vB;flat in float vL,vZ;out vec4 o;uniform sampler2D uN0,uZ;uniform vec2 uPx,uNF;uniform vec3 uE,uR,uU;
void main(){float r=length(q);if(r>1.)discard;vec2 k=q*.17+vec2(vB.z*3.1,vB.z*7.7);float n=texture(uN0,k).r*.65+texture(uN0,k*2.7+.3).r*.35,n2=texture(uN0,k+vec2(.012,.02)).r;float d=smoothstep(1.,.15,r+(.5-n)*1.35);float z=texture(uZ,gl_FragCoord.xy*uPx).r;float lz=uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));float al=d*vB.x*clamp((lz-vZ)*.45,0.,1.)*clamp((vZ-3.)*.11,0.,1.);if(al<.004)discard;
vec3 N=normalize(uR*q.x+uU*q.y+normalize(uE-vW)*sqrt(max(0.,1.-r*r))+(n-n2)*4.*uU);float w=clamp(dot(N,SUN)*.55+.45,0.,1.);vec3 a=vB.w<0.?vec3(.85,.9,.93):mix(vec3(.60,.565,.52),vec3(.50,.36,.29),vB.w);vec3 c=a*(SUNC*.42*w*vL+amb3(N)*1.05);c=fogit(c,vW,uE);o=vec4(c*al,al);}`;
const FS_AO = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform highp sampler2D uZ;uniform vec2 uNF,uT;uniform vec2 uPx;float lz(vec2 p){float z=texture(uZ,p).r;return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));}vec3 P(vec2 p){p=(floor(p/uPx)+.5)*uPx;float z=lz(p);return vec3((p*2.-1.)*uT*z,-z);}
void main(){vec2 v2=v+uPx*.25;vec3 p=P(v2);if(-p.z>170.){o=vec4(1.);return;}vec3 dx1=P(v2+vec2(uPx.x,0.))-p,dx2=p-P(v2-vec2(uPx.x,0.)),dy1=P(v2+vec2(0.,uPx.y))-p,dy2=p-P(v2-vec2(0.,uPx.y));vec3 n=normalize(cross(abs(dx1.z)<abs(dx2.z)?dx1:dx2,abs(dy1.z)<abs(dy2.z)?dy1:dy2));
float g=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283,oc=0.;for(int i=0;i<10;i++){float f=(float(i)+.5)/10.,a=g+float(i)*2.4;float R=f<.5?.7:2.6;vec2 s=vec2(cos(a),sin(a))*sqrt(f)*R/(-p.z)/uT*.5;vec3 d=P(v2+s)-p;float l=length(d)+1e-4;oc+=max(dot(n,d)/l-.09-.0012*-p.z,0.)*smoothstep(R*2.2,R*.4,l);}o=vec4(clamp(1.-oc*.2,0.,1.));}`;
const FS_BLUR = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D uC;uniform vec2 uD;uniform float uT;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-4;i<=4;i++){float g=exp(-float(i*i)*.13);vec3 c=texture(uC,v+uD*float(i)).rgb;if(uT>0.){c=min(c,vec3(8.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(uT,uT*2.2,l);}s+=c*g;w+=g;}o=vec4(s/w,1.);}`;
const FS_COMP = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D uC,uA,uDu,uB;uniform vec2 uPx;uniform float uTime,uAO;void main(){vec3 c=texture(uC,v).rgb;float a=0.;for(int i=0;i<4;i++)a+=texture(uA,v+(vec2(i&1,i>>1)*2.-1.)*uPx*1.4).r;a=mix(1.,pow(a*.25,1.25),uAO);c*=mix(vec3(a),vec3(1.),a*.25);vec4 d=texture(uDu,v);c=c*(1.-d.a)+d.rgb;c+=texture(uB,v).rgb*.42;
c*=.66;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.40);float lu=dot(c,vec3(.299,.587,.114));c=mix(vec3(lu),c,.90);c=mix(c*vec3(.965,.99,1.035),c*vec3(1.025,1.,.965),smoothstep(.1,.75,lu));vec2 q=v-.5;c*=1.-dot(q,q)*.34;c+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*91.,vec2(12.9898,78.233)))*43758.5453)-.5)*.016;o=vec4(c,dot(c,vec3(.299,.587,.114)));}`;
const FS_FXAA = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D uC;uniform vec2 uPx;void main(){vec4 m=texture(uC,v);float a=texture(uC,v+vec2(-1,-1)*uPx).a,b=texture(uC,v+vec2(1,-1)*uPx).a,c=texture(uC,v+vec2(-1,1)*uPx).a,d=texture(uC,v+vec2(1,1)*uPx).a;float lo=min(m.a,min(min(a,b),min(c,d))),hi=max(m.a,max(max(a,b),max(c,d)));vec3 N4=.25*(texture(uC,v+vec2(0.,-1.)*uPx).rgb+texture(uC,v+vec2(0.,1.)*uPx).rgb+texture(uC,v+vec2(-1.,0.)*uPx).rgb+texture(uC,v+vec2(1.,0.)*uPx).rgb);vec3 sp=clamp(m.rgb+(m.rgb-N4)*.42,0.,1.);if(hi-lo<max(.05,hi*.13)){o=vec4(sp,1.);return;}vec2 r=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float k=max((a+b+c+d)*.03,.008);r=clamp(r/(min(abs(r.x),abs(r.y))+k),-7.,7.)*uPx;vec3 A=.5*(texture(uC,v+r*-.1667).rgb+texture(uC,v+r*.1667).rgb);vec4 B4=.25*(texture(uC,v-r*.5)+texture(uC,v+r*.5));vec3 B=A*.5+B4.rgb;float l=dot(B,vec3(.299,.587,.114));o=vec4(mix(l<lo||l>hi?A:B,sp,.12),1.);}`;

function prog(vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ]) {
    const h = gl.createShader(t);
    gl.shaderSource(h, s);
    gl.compileShader(h);
    if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      const L = gl.getShaderInfoLog(h),
        n = +(L.match(/0:(\d+)/) || [])[1];
      throw Error('Шейдер: ' + L + ' » ' + (s.split('\n')[n - 1] || '').slice(0, 400));
    }
    gl.attachShader(p, h);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('Шейдер: ' + gl.getProgramInfoLog(p));
  const u = {},
    n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const a = gl.getActiveUniform(p, i);
    u[a.name] = gl.getUniformLocation(p, a.name);
  }
  return { p, u };
}
function noiseTextures() {
  const N = 512,
    d = new Uint8Array(N * N * 4),
    H = new Float32Array(N * N),
    F = new Float32Array(N * N);
  const lat = (n, s) => {
    const a = new Float32Array(n * n);
    for (let i = 0; i < n * n; i++) a[i] = hash1(i * 1.31 + s);
    return a;
  };
  let sum = 0,
    amp = 0.5;
  for (const n of [4, 8, 16, 32, 64, 128, 256]) {
    const L = lat(n, n * 3.7);
    sum += amp;
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const u = (x / N) * n,
          v = (y / N) * n,
          i = u | 0,
          j = v | 0,
          f = u - i,
          g = v - j,
          a = f * f * (3 - 2 * f),
          b = g * g * (3 - 2 * g),
          i2 = (i + 1) % n,
          j2 = ((j + 1) % n) * n;
        F[y * N + x] +=
          amp * ((L[j * n + i] * (1 - a) + L[j * n + i2] * a) * (1 - b) + (L[j2 + i] * (1 - a) + L[j2 + i2] * a) * b);
      }
    amp *= 0.62;
  }
  let mn = 9,
    mx = 0;
  for (const v of F) {
    mn = Math.min(mn, v);
    mx = Math.max(mx, v);
  }
  for (let i = 0; i < F.length; i++) F[i] = (F[i] - mn) / (mx - mn);
  const vor = (n, s, u, v) => {
      let a = 9,
        b = 9,
        id = 0;
      const i = Math.floor(u),
        j = Math.floor(v);
      for (let y = -1; y < 2; y++)
        for (let x = -1; x < 2; x++) {
          const c = ((((i + x) % n) + n) % n) + ((((j + y) % n) + n) % n) * n,
            px = i + x + V[s][c * 2],
            py = j + y + V[s][c * 2 + 1],
            q = (px - u) ** 2 + (py - v) ** 2;
          if (q < a) {
            b = a;
            a = q;
            id = c;
          } else if (q < b) b = q;
        }
      return [Math.sqrt(a), Math.sqrt(b), id];
    },
    V = [lat(80, 9.1), lat(40, 5.3)];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const k = y * N + x,
        w = F[k],
        w2 = F[((y * 3) % N) * N + ((x * 3 + 77) % N)],
        A = vor(44, 0, (x / N) * 44 + w2 * 0.7, (y / N) * 44 + w * 0.7),
        C = vor(9, 1, (x / N) * 9 + w2 * 0.55, (y / N) * 9 + F[((y + 130) % N) * N + x] * 1.1);
      const h = clamp((A[1] - A[0]) * 1.5, 0, 1);
      H[k] = h;
      d[k * 4] = w * 255;
      d[k * 4 + 1] = h * 255;
      d[k * 4 + 2] = clamp((C[1] - C[0]) * 1.4, 0, 1) * 255;
      d[k * 4 + 3] = hash1(A[2] + 3) * 255;
    }
  const e = new Uint8Array(N * N * 4),
    at = (a, x, y) => a[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const k = (y * N + x) * 4;
      e[k] = clamp(128 + (at(H, x - 1, y) - at(H, x + 1, y)) * 150, 0, 255);
      e[k + 1] = clamp(128 + (at(H, x, y - 1) - at(H, x, y + 1)) * 150, 0, 255);
      e[k + 2] = clamp(128 + (at(F, x - 1, y) - at(F, x + 1, y)) * 700, 0, 255);
      e[k + 3] = clamp(128 + (at(F, x, y - 1) - at(F, x, y + 1)) * 700, 0, 255);
    }
  const mk = (a) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, a);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const x = gl.getExtension('EXT_texture_filter_anisotropic');
    if (x) gl.texParameteri(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  };
  return [mk(d), mk(e)];
}

const stain = new Uint8Array(512 * 512 * 2);
let stainDirty = true;
const GRV = 1700,
  DST = 380;
function tex(w, h, i, f, t, flt, d = null) {
  const x = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, x);
  gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, d);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, flt);
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
  return x;
}
function fbo(c, z) {
  const f = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  if (c) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0);
  if (z) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, z, 0);
  if (!c) {
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
  }
  return f;
}
function initGL(cv) {
  canvas = cv;
  gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) throw Error('Этому браузеру не хватает WebGL 2');
  const r = R_;
  r.half = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  r.obj = prog(VS_OBJ(false), FS_OBJ);
  if (!COARSE)
    r.objM = prog(VS_OBJ(false), FS_OBJ.replace('void main(){', 'uniform float uClip;void main(){if(vW.y<uClip)discard;'));
  r.fol = prog(VS_FOL, FS_FOL);
  r.folS = prog(VS_FOLS, FS_FOLS);
  r.grs = prog(VS_GRS, FS_GRS);
  r.prc = prog(VS_PRC, FS_PRC);
  r.mrk = prog(VS_MRK, FS_MRK);
  r.sh = prog(VS_OBJ(true), '#version 300 es\nprecision mediump float;void main(){}');
  r.gnd = prog(VS_GND, FS_GND);
  r.wat = prog(VS_WAT, FS_WAT);
  r.blur = prog(VS_FULL, FS_BLUR);
  r.sky = prog(VS_FULL, FS_SKY);
  r.grv = prog(VS_GRV, FS_GRV);
  r.dst = prog(VS_DST, FS_DST);
  r.ao = prog(VS_FULL, FS_AO);
  r.comp = prog(VS_FULL, FS_COMP);
  r.fx = prog(VS_FULL, FS_FXAA);
  [r.n0, r.n1] = noiseTextures();
  r.xf = tex(1024, MAXP / 256, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST, xf);
  r.stain = tex(512, 512, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, gl.LINEAR, stain);
  r.atlas = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, r.atlas);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, leafAtlas());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const va = (f) => {
      const v = gl.createVertexArray();
      gl.bindVertexArray(v);
      f();
      return v;
    },
    buf = (d, u = gl.STATIC_DRAW) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, d, u);
      return b;
    },
    at = (l, n, t, nr, s, o, div) => {
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, n, t, nr, s, o);
      if (div) gl.vertexAttribDivisor(l, 1);
    };
  r.vaObj = va(() => {
    r.vb = buf(MAXV * STRIDE, gl.DYNAMIC_DRAW);
    at(0, 3, gl.FLOAT, false, 20, 0);
    at(1, 3, gl.BYTE, true, 20, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribIPointer(2, 1, gl.UNSIGNED_BYTE, 20, 15);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribIPointer(3, 1, gl.UNSIGNED_INT, 20, 16);
  });
  const Q = new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]);
  r.vaQ = va(() => {
    r.qb = buf(Q);
    at(0, 2, gl.FLOAT, false, 0, 0);
  });
  r.vaT = va(() => {
    r.tb = buf(new Float32Array(90), gl.DYNAMIC_DRAW);
    at(0, 3, gl.FLOAT, false, 0, 0);
  });
  r.vaM = va(() => {
    r.mb = buf(16, gl.STATIC_DRAW);
    at(0, 4, gl.FLOAT, false, 0, 0);
  });
  r.vaF = va(() => {
    gl.bindBuffer(gl.ARRAY_BUFFER, r.qb);
    at(0, 2, gl.FLOAT, false, 0, 0);
    r.fb = buf(FOLN * 20, gl.DYNAMIC_DRAW);
    for (const l of [4, 5, 6]) {
      gl.enableVertexAttribArray(l);
      gl.vertexAttribDivisor(l, 1);
    }
  });
  r.vaG = va(() => {
    mbReset();
    gridBox(-0.5, 0.5, -0.5, 0.5, -0.5, 0.5, 1, 1, 1, 0);
    const c = new Float32Array(mbC * 6);
    for (let i = 0; i < mbC; i++)
      for (let k = 0; k < 3; k++) {
        c[i * 6 + k] = mbP[i * 3 + k];
        c[i * 6 + 3 + k] = mbN[i * 3 + k];
      }
    buf(c);
    at(0, 3, gl.FLOAT, false, 24, 0);
    at(1, 3, gl.FLOAT, false, 24, 12);
    r.gb = buf(GRV * 32, gl.DYNAMIC_DRAW);
    at(4, 4, gl.FLOAT, false, 32, 0, 1);
    at(5, 4, gl.FLOAT, false, 32, 16, 1);
  });
  r.vaD = va(() => {
    gl.bindBuffer(gl.ARRAY_BUFFER, r.qb);
    at(0, 2, gl.FLOAT, false, 0, 0);
    r.db = buf(DST * 32, gl.DYNAMIC_DRAW);
    at(4, 4, gl.FLOAT, false, 32, 0, 1);
    at(5, 4, gl.FLOAT, false, 32, 16, 1);
  });
  r.sz = tex(2048, 2048, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  r.sf = fbo(null, r.sz);
  r.sz2 = tex(2048, 2048, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  r.sf2 = fbo(null, r.sz2);
  gpuUpload = (s, n) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, r.vb);
    gl.bufferSubData(gl.ARRAY_BUFFER, s * STRIDE, vU8, s * STRIDE, n * STRIDE);
  };
  r.w = 0;
}
function resizeGL(w, h) {
  const r = R_;
  if (r.w === w && r.h === h) return;
  for (const k of ['c', 'z', 'a', 'd', 'l', 'b1', 'b2', 'mc', 'mz']) if (r[k]) gl.deleteTexture(r[k]);
  for (const k of ['fc', 'fa', 'fd', 'fl', 'g1', 'g2', 'fm']) if (r[k]) gl.deleteFramebuffer(r[k]);
  r.w = w;
  r.h = h;
  canvas.width = w;
  canvas.height = h;
  const H = r.half ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
  const w2 = (r.w2 = Math.max(1, w >> 1)),
    h2 = (r.h2 = Math.max(1, h >> 1));
  r.c = tex(w, h, ...H, gl.NEAREST);
  r.z = tex(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
  r.fc = fbo(r.c, r.z);
  r.a = tex(w2, h2, gl.R8, gl.RED, gl.UNSIGNED_BYTE, gl.LINEAR);
  r.fa = fbo(r.a);
  r.d = tex(w2, h2, ...H, gl.LINEAR);
  r.fd = fbo(r.d);
  r.w4 = Math.max(1, w >> 2);
  r.h4 = Math.max(1, h >> 2);
  r.b1 = tex(r.w4, r.h4, ...H, gl.LINEAR);
  r.g1 = fbo(r.b1);
  r.b2 = tex(r.w4, r.h4, ...H, gl.LINEAR);
  r.g2 = fbo(r.b2);
  if (!COARSE) {
    r.mc = tex(w2, h2, ...H, gl.LINEAR);
    r.mz = tex(w2, h2, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
    r.fm = fbo(r.mc, r.mz);
  }
  r.l = tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
  r.fl = fbo(r.l);
}

// фотоматериалы: на телефоне 512, на компьютере 1024
const loadImg = (u) =>
  new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(Error('не загрузился файл ' + u));
    i.src = u;
  });
async function loadPhotos(prog) {
  const r = R_,
    S = COARSE ? 512 : 1024,
    dir = COARSE ? 'tex5/' : 'tex/',
    lv = Math.log2(S) + 1,
    x = gl.getExtension('EXT_texture_filter_anisotropic'),
    mk = (f) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, lv, f, S, S, LN.length);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      if (x) gl.texParameteri(gl.TEXTURE_2D_ARRAY, x.TEXTURE_MAX_ANISOTROPY_EXT, COARSE ? 2 : 8);
      return t;
    };
  r.ta = mk(gl.SRGB8_ALPHA8);
  r.tn = mk(gl.RGBA8);
  r.env = {};
  const jobs = [];
  let n = 0;
  const all = LN.length * 2 + 3,
    done = () => prog(++n / all),
    put = (t, l, i) => {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, l, S, S, 1, gl.RGBA, gl.UNSIGNED_BYTE, i);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, null);
      done();
    };
  LN.forEach((k, l) => {
    jobs.push(
      loadImg(dir + k + '.jpg').then((i) => put(r.ta, l, i)),
      loadImg(dir + k + '_n.jpg').then((i) => put(r.tn, l, i)),
    );
  });
  for (const k of ['day', 'sunset', 'rain'])
    jobs.push(
      loadImg('sky-' + k + '.jpg').then((i) => {
        const t = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, i);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        r.env[k] = t;
        done();
      }),
    );
  await Promise.all(jobs);
  for (const t of [r.ta, r.tn]) {
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  }
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, null);
}
// данные города: карта земли, рельеф, разметка
function cityGL() {
  const r = R_;
  if (r.gmap) gl.deleteTexture(r.gmap);
  r.gmap = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, r.gmap);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, paintGround());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const x = gl.getExtension('EXT_texture_filter_anisotropic');
  if (x) gl.texParameteri(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  const w = RV && RV.q ? 0.5 : 5,
    X = RV ? [-1400, RV.a, RV.a + w, Math.min(1400, RV.b) - w, Math.min(1400, RV.b), 1500] : [-1400, 0, 100, 200, 300, 1400],
    h = (q) => (RV && !(q <= RV.a || q >= RV.b) ? Math.max(ICE ? -3.2 : -9, -3.2) : 0),
    d = [];
  for (let i = 0; i < 5; i++)
    for (const [q, z] of [
      [i, -1],
      [i + 1, -1],
      [i + 1, 1],
      [i, -1],
      [i + 1, 1],
      [i, 1],
    ])
      d.push(X[q], h(X[q]), z * 2);
  gl.bindBuffer(gl.ARRAY_BUFFER, r.tb);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(d));
  gl.bindBuffer(gl.ARRAY_BUFFER, r.mb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(MARKS), gl.STATIC_DRAW);
  r.mn = MARKS.length / 4;
}
const mul = (a, b) => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
  return o;
};
const cr3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  nrm = (a) => {
    const l = Math.hypot(...a) || 1;
    return a.map((x) => x / l);
  },
  dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const viewM = (e, r, u, f) =>
  new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot3(r, e), -dot3(u, e), dot3(f, e), 1]);
const quat3 = (X, Y, Z) => {
  const t = X[0] + Y[1] + Z[2];
  let q;
  if (t > 0) {
    const s = Math.sqrt(t + 1) * 2;
    q = [(Y[2] - Z[1]) / s, (Z[0] - X[2]) / s, (X[1] - Y[0]) / s, s / 4];
  } else if (X[0] > Y[1] && X[0] > Z[2]) {
    const s = Math.sqrt(1 + X[0] - Y[1] - Z[2]) * 2;
    q = [s / 4, (Y[0] + X[1]) / s, (Z[0] + X[2]) / s, (Y[2] - Z[1]) / s];
  } else if (Y[1] > Z[2]) {
    const s = Math.sqrt(1 + Y[1] - X[0] - Z[2]) * 2;
    q = [(Y[0] + X[1]) / s, s / 4, (Z[1] + Y[2]) / s, (Z[0] - X[2]) / s];
  } else {
    const s = Math.sqrt(1 + Z[2] - X[0] - Y[1]) * 2;
    q = [(Z[0] + X[2]) / s, (Z[1] + Y[2]) / s, s / 4, (X[1] - Y[0]) / s];
  }
  return q;
};
function bt(u, t, i) {
  gl.activeTexture(gl.TEXTURE0 + i);
  gl.bindTexture(gl.TEXTURE_2D, t);
  if (u) gl.uniform1i(u, i);
}

// отсечение: буфер поделён на блоки, рисуем только те, что видны
const BLK = 4096,
  NB = Math.ceil(MAXV / BLK),
  bB = new Float32Array(NB * 6),
  bS = new Int32Array(NB),
  bE = new Int32Array(NB);
function blockBounds() {
  bS.fill(1 << 30);
  bE.fill(0);
  for (let i = 0; i < NB; i++) {
    const k = i * 6;
    bB[k] = bB[k + 1] = bB[k + 2] = 1e9;
    bB[k + 3] = bB[k + 4] = bB[k + 5] = -1e9;
  }
  for (const p of pieces) {
    const i = (p.vs / BLK) | 0,
      k = i * 6,
      r = p.rad;
    if (p.vs < bS[i]) bS[i] = p.vs;
    if (p.vs + p.vn > bE[i]) bE[i] = p.vs + p.vn;
    if (p.wx - r < bB[k]) bB[k] = p.wx - r;
    if (p.wy - r < bB[k + 1]) bB[k + 1] = p.wy - r;
    if (p.wz - r < bB[k + 2]) bB[k + 2] = p.wz - r;
    if (p.wx + r > bB[k + 3]) bB[k + 3] = p.wx + r;
    if (p.wy + r > bB[k + 4]) bB[k + 4] = p.wy + r;
    if (p.wz + r > bB[k + 5]) bB[k + 5] = p.wz + r;
  }
}
let drawn = 0;
function drawBlocks(M, ortho) {
  const pl = [];
  for (const [a, s] of [[0, 1], [0, -1], [1, 1], [1, -1], ...(ortho ? [] : [[2, 1]])])
    pl.push([M[3] + s * M[a], M[7] + s * M[4 + a], M[11] + s * M[8 + a], M[15] + s * M[12 + a]]);
  let a = -1,
    b = -1;
  const fl = () => {
    if (a >= 0) {
      gl.drawArrays(gl.TRIANGLES, a, b - a);
      drawn += b - a;
    }
    a = -1;
  };
  for (let i = 0; i < NB; i++) {
    if (!bE[i]) continue;
    const k = i * 6;
    let v = true;
    for (const p of pl)
      if (p[0] * bB[k + (p[0] > 0 ? 3 : 0)] + p[1] * bB[k + (p[1] > 0 ? 4 : 1)] + p[2] * bB[k + (p[2] > 0 ? 5 : 2)] + p[3] < 0) {
        v = false;
        break;
      }
    if (!v) {
      fl();
      continue;
    }
    if (a < 0) a = bS[i];
    b = bE[i];
  }
  fl();
}
const lampBuf = new Float32Array(32);
let lampN = 0;
function nearLamps(cam) {
  lampN = 0;
  if (ENV.night < 0.3) return;
  const x = cam.x + cam.f[0] * 20,
    z = cam.z + cam.f[2] * 20;
  const L = LAMPS.filter((l) => l[3] && !l[3].gone && l[3].body.st)
    .map((l) => [(l[0] - x) ** 2 + (l[2] - z) ** 2, l])
    .sort((a, b) => a[0] - b[0])
    .slice(0, COARSE ? 5 : 8);
  for (const [, l] of L) {
    lampBuf[lampN * 4] = l[0];
    lampBuf[lampN * 4 + 1] = l[1];
    lampBuf[lampN * 4 + 2] = l[2];
    lampBuf[lampN * 4 + 3] = ENV.night;
    lampN++;
  }
}
function envU(u) {
  if (u.uSkyR) gl.uniform1f(u.uSkyR, ENV.rot);
  if (u.uSkyT) gl.uniform3fv(u.uSkyT, ENV.skyT);
  if (u['uSH[0]']) gl.uniform3fv(u['uSH[0]'], ENV.shF);
  if (u.SUN) gl.uniform3fv(u.SUN, SUN);
  if (u.SUNC) gl.uniform3fv(u.SUNC, ENV.sun);
  if (u.uZen) gl.uniform3fv(u.uZen, ENV.zen);
  if (u.uHor) gl.uniform3fv(u.uHor, ENV.hor);
  if (u.uAmb) gl.uniform3fv(u.uAmb, ENV.amb);
  if (u.uNight) gl.uniform1f(u.uNight, ENV.night);
  if (u.uFog) gl.uniform1f(u.uFog, ENV.fog);
  if (u.uCl) gl.uniform1f(u.uCl, ENV.cl);
  if (u.uSnow) gl.uniform1f(u.uSnow, CITY.snow ? 1 : 0);
  if (u.uWet) gl.uniform1f(u.uWet, ENV.rain && !CITY.snow ? 1 : 0);
  if (u.uRiv) gl.uniform3f(u.uRiv, RV ? RV.a : 1, RV ? RV.b : 0, RV && RV.q ? 1 : 0);
  if (u.uRail) gl.uniform1f(u.uRail, ZR);
  if (u.uStyle) gl.uniform1f(u.uStyle, CITY.style || 0);
  if (u.uLn) {
    gl.uniform1i(u.uLn, lampN);
    if (lampN) gl.uniform4fv(u['uL[0]'], lampBuf);
  }
}
function ortho(c, S, D) {
  const sR = nrm(cr3([0, 1, 0], SUN)),
    sU = cr3(SUN, sR),
    t = (2 * S) / 2048,
    a = Math.round(dot3(c, sR) / t) * t,
    b = Math.round(dot3(c, sU) / t) * t,
    d = dot3(c, SUN),
    M = new Float32Array(16);
  for (let i = 0; i < 3; i++) {
    M[i * 4] = sR[i] / S;
    M[i * 4 + 1] = sU[i] / S;
    M[i * 4 + 2] = -SUN[i] / D;
  }
  M[12] = -a / S;
  M[13] = -b / S;
  M[14] = d / D;
  M[15] = 1;
  return M;
}
// листва: каждое дерево — свой диапазон карточек, вдали их меньше, но крупнее
function drawFol(p, M, isOrtho, cam, px) {
  gl.useProgram(p.p);
  const u = p.u;
  gl.bindVertexArray(R_.vaF);
  gl.bindBuffer(gl.ARRAY_BUFFER, R_.fb);
  const pl = [];
  for (const [a, s] of [[0, 1], [0, -1], [1, 1], [1, -1], ...(isOrtho ? [] : [[2, 1]])]) {
    const v = [M[3] + s * M[a], M[7] + s * M[4 + a], M[11] + s * M[8 + a], M[15] + s * M[12 + a]],
      l = Math.hypot(v[0], v[1], v[2]);
    pl.push(v.map((q) => q / l));
  }
  for (const t of FOLS) {
    if (!t.fol.n) continue;
    let v = true;
    for (const q of pl)
      if (q[0] * t.wx + q[1] * t.wy + q[2] * t.wz + q[3] < -t.folR) {
        v = false;
        break;
      }
    if (!v) continue;
    const d = Math.hypot(t.wx - cam.x, t.wz - cam.z),
      k = t.farW ? 1 : clamp(px / d, COARSE ? 0.1 : 0.16, 1),
      n = Math.max(6, (t.fol.n * k) | 0),
      o = t.fol.s * 20;
    gl.uniform1f(u.uLod, Math.min(2.4, Math.pow(1 / k, 0.46)));
    gl.vertexAttribPointer(4, 3, gl.FLOAT, false, 20, o);
    gl.vertexAttribPointer(5, 4, gl.BYTE, true, 20, o + 12);
    gl.vertexAttribIPointer(6, 4, gl.UNSIGNED_BYTE, 20, o + 16);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n);
    drawn += n * 6;
  }
}
function renderFrame(cam, time, aoOn) {
  blockBounds();
  nearLamps(cam);
  drawn = 0;
  const r = R_,
    W = r.w,
    H = r.h,
    asp = W / H;
  const NEAR = 0.5,
    FAR = 1500;
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, r.xf);
  for (let i = 0; i < rowDirty.length; i++)
    if (rowDirty[i]) {
      rowDirty[i] = 0;
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, i, 1024, 1, gl.RGBA, gl.FLOAT, xf, i * 4096);
    }
  if (stainDirty) {
    stainDirty = false;
    gl.bindTexture(gl.TEXTURE_2D, r.stain);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 512, 512, gl.RG, gl.UNSIGNED_BYTE, stain);
  }
  const e = [cam.x, cam.y, cam.z],
    f = cam.f,
    R = cam.r,
    U = cam.u,
    ty = Math.tan(cam.fov / 2),
    tx = ty * asp,
    V = viewM(e, R, U, f),
    P = new Float32Array([
      1 / tx,
      0,
      0,
      0,
      0,
      1 / ty,
      0,
      0,
      0,
      0,
      -(FAR + NEAR) / (FAR - NEAR),
      -1,
      0,
      0,
      (-2 * FAR * NEAR) / (FAR - NEAR),
      0,
    ]),
    VP = mul(P, V);
  // тени: ближний и дальний каскад
  const hl = Math.hypot(f[0], f[2]) || 1,
    fx = f[0] / hl,
    fz = f[2] / hl,
    SM = ortho([cam.x + fx * 62, 10, cam.z + fz * 62], 96, 220),
    SM2 = ortho([cam.x + fx * 17, 9, cam.z + fz * 17], COARSE ? 24 : 27, 120);
  gl.enable(gl.DEPTH_TEST);
  gl.depthMask(true);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.CULL_FACE);
  gl.disable(gl.BLEND);
  gl.viewport(0, 0, 2048, 2048);
  gl.enable(gl.POLYGON_OFFSET_FILL);
  gl.polygonOffset(1.6, 3);
  r.fr = (r.fr || 0) + 1;
  if (!r.SM || r.fr % 2 || !COARSE) r.SM = SM;
  for (const [fb, M, near] of [
    [r.sf, r.SM, 0],
    [r.sf2, SM2, 1],
  ]) {
    if (!near && r.SM !== SM) continue;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.CULL_FACE);
    gl.useProgram(r.sh.p);
    gl.uniformMatrix4fv(r.sh.u.uVP, false, M);
    bt(r.sh.u.uX, r.xf, 0);
    gl.bindVertexArray(r.vaObj);
    drawBlocks(M, true);
    gl.disable(gl.CULL_FACE);
    gl.useProgram(r.folS.p);
    gl.uniformMatrix4fv(r.folS.u.uVP, false, M);
    gl.uniform1f(r.folS.u.uTime, time);
    bt(r.folS.u.uX, r.xf, 0);
    bt(r.folS.u.uAt, r.atlas, 7);
    drawFol(r.folS, M, true, cam, near ? 30 : 16);
  }
  gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.enable(gl.CULL_FACE);
  let eye = e,
    mvp = VP;
  const com = (p) => {
    gl.useProgram(p.p);
    const u = p.u;
    envU(u);
    gl.uniformMatrix4fv(u.uVP, false, mvp);
    if (u.uSM) gl.uniformMatrix4fv(u.uSM, false, r.SM);
    if (u.uSM2) gl.uniformMatrix4fv(u.uSM2, false, SM2);
    if (u.uE) gl.uniform3fv(u.uE, eye);
    if (u.uTime) gl.uniform1f(u.uTime, time);
    if (u.uEnv) bt(u.uEnv, r.env[ENV.sky] || r.env.day, 9);
    if (u.uTA) {
      gl.activeTexture(gl.TEXTURE0 + 10);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, r.ta);
      gl.uniform1i(u.uTA, 10);
      gl.activeTexture(gl.TEXTURE0 + 11);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, r.tn);
      gl.uniform1i(u.uTN, 11);
    }
    bt(u.uN0, r.n0, 1);
    bt(u.uN1, r.n1, 2);
    if (u.uSh) bt(u.uSh, r.sz, 3);
    if (u.uSh2) bt(u.uSh2, r.sz2, 6);
    if (u.uPx) gl.uniform2f(u.uPx, 1 / W, 1 / H);
  };
  // зеркало для воды или мокрого асфальта
  let mir = 0;
  if (!COARSE && aoOn && r.fm) {
    const wet = ENV.rain && !CITY.snow,
      rd = RV && !ICE ? Math.max(RV.a - cam.x, 0, cam.x - RV.b) : 1e9,
      look = RV ? (cam.x < RV.a ? f[0] : cam.x > RV.b ? -f[0] : 1) : 0;
    if (rd < 90 && look > -0.35 && (!wet || rd < 26)) mir = 1;
    else if (wet) mir = 2;
    if (mir) {
      const h = mir === 1 ? WATER : 0,
        M = new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 2 * h, 0, 1]);
      mvp = mul(VP, M);
      eye = [e[0], 2 * h - e[1], e[2]];
      gl.bindFramebuffer(gl.FRAMEBUFFER, r.fm);
      gl.viewport(0, 0, r.w2, r.h2);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.frontFace(gl.CW);
      com(r.objM);
      gl.uniform1f(r.objM.u.uClip, h + 0.02);
      bt(r.objM.u.uX, r.xf, 0);
      gl.bindVertexArray(r.vaObj);
      drawBlocks(mvp);
      gl.disable(gl.CULL_FACE);
      com(r.fol);
      bt(r.fol.u.uX, r.xf, 0);
      bt(r.fol.u.uAt, r.atlas, 7);
      drawFol(r.fol, mvp, false, cam, 14);
      gl.enable(gl.CULL_FACE);
      gl.frontFace(gl.CCW);
      mvp = VP;
      eye = e;
    }
  }
  // мир
  gl.bindFramebuffer(gl.FRAMEBUFFER, r.fc);
  gl.viewport(0, 0, W, H);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  com(r.obj);
  bt(r.obj.u.uX, r.xf, 0);
  gl.bindVertexArray(r.vaObj);
  drawBlocks(VP);
  gl.disable(gl.CULL_FACE);
  com(r.fol);
  bt(r.fol.u.uX, r.xf, 0);
  bt(r.fol.u.uAt, r.atlas, 7);
  drawFol(r.fol, VP, false, cam, COARSE ? 34 : 46);
  if (FXS.gn) {
    com(r.grv);
    gl.bindVertexArray(r.vaG);
    gl.bindBuffer(gl.ARRAY_BUFFER, r.gb);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, FXS.ga, 0, FXS.gn * 8);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, FXS.gn);
  }
  if (GRASSN) {
    com(r.grs);
    const u = r.grs.u;
    bt(u.uG, r.gmap, 4);
    bt(u.uD, r.stain, 5);
    bt(u.uAt, r.atlas, 7);
    gl.uniform1i(u.uGN, GRASSN);
    gl.bindVertexArray(r.vaQ);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, GRASSN * GRASSN * 2);
  }
  com(r.gnd);
  bt(r.gnd.u.uG, r.gmap, 4);
  bt(r.gnd.u.uD, r.stain, 5);
  if (r.gnd.u.uMir) bt(r.gnd.u.uMir, mir ? r.mc : r.n0, 8);
  gl.uniform1f(r.gnd.u.uMirG, mir === 2 ? 1 : 0);
  gl.bindVertexArray(r.vaT);
  gl.drawArrays(gl.TRIANGLES, 0, 30);
  if (r.mn) {
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(-2, -6);
    com(r.mrk);
    gl.bindVertexArray(r.vaM);
    gl.drawArrays(gl.TRIANGLES, 0, r.mn);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.disable(gl.BLEND);
  }
  gl.bindVertexArray(r.vaQ);
  const iv = new Float32Array([
    R[0] * tx,
    R[1] * tx,
    R[2] * tx,
    0,
    U[0] * ty,
    U[1] * ty,
    U[2] * ty,
    0,
    0,
    0,
    0,
    0,
    f[0],
    f[1],
    f[2],
    1,
  ]);
  gl.useProgram(r.sky.p);
  envU(r.sky.u);
  gl.uniformMatrix4fv(r.sky.u.uIV, false, iv);
  gl.uniform1f(r.sky.u.uTime, time);
  if (r.sky.u.uEnv) bt(r.sky.u.uEnv, r.env[ENV.sky] || r.env.day, 9);
  if (r.sky.u.uN0) bt(r.sky.u.uN0, r.n0, 1);
  gl.depthMask(false);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  if (RV) {
    gl.depthMask(true);
    com(r.wat);
    bt(r.wat.u.uMir, mir ? r.mc : r.n0, 8);
    gl.uniform1f(r.wat.u.uMirW, mir === 1 ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.depthMask(false);
  }
  if (CITY.snow || ENV.rain) {
    com(r.prc);
    gl.uniform3fv(r.prc.u.uR, R);
    gl.uniform3fv(r.prc.u.uU, U);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, ((COARSE ? 0.5 : 1) * (CITY.snow ? 3200 : 2600)) | 0);
  }
  gl.disable(gl.BLEND);
  gl.disable(gl.DEPTH_TEST);
  // затенение и пыль — в половинном разрешении
  gl.viewport(0, 0, r.w2, r.h2);
  if (aoOn) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, r.fa);
    gl.useProgram(r.ao.p);
    bt(r.ao.u.uZ, r.z, 0);
    gl.uniform2f(r.ao.u.uNF, NEAR, FAR);
    gl.uniform2f(r.ao.u.uT, tx, ty);
    gl.uniform2f(r.ao.u.uPx, 1 / W, 1 / H);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, r.fd);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  if (FXS.dn) {
    com(r.dst);
    const u = r.dst.u;
    gl.uniform3fv(u.uR, R);
    gl.uniform3fv(u.uU, U);
    gl.uniform2f(u.uPx, 1 / r.w2, 1 / r.h2);
    gl.uniform2f(u.uNF, NEAR, FAR);
    bt(u.uZ, r.z, 4);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(r.vaD);
    gl.bindBuffer(gl.ARRAY_BUFFER, r.db);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, FXS.da, 0, FXS.dn * 8);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, FXS.dn);
    gl.disable(gl.BLEND);
  }
  gl.bindVertexArray(r.vaQ);
  gl.viewport(0, 0, r.w4, r.h4);
  gl.useProgram(r.blur.p);
  const bl = r.blur.u;
  for (const [f, t, x, y, k] of [
    [r.g1, r.c, 1 / r.w4, 0, 1.15],
    [r.g2, r.b1, 0, 1.3 / r.h4, 0],
    [r.g1, r.b2, 2.6 / r.w4, 0, 0],
    [r.g2, r.b1, 0, 2.6 / r.h4, 0],
  ]) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    bt(bl.uC, t, 0);
    gl.uniform2f(bl.uD, x, y);
    gl.uniform1f(bl.uT, k);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  gl.viewport(0, 0, W, H);
  gl.bindFramebuffer(gl.FRAMEBUFFER, r.fl);
  gl.useProgram(r.comp.p);
  bt(r.comp.u.uC, r.c, 0);
  bt(r.comp.u.uA, r.a, 1);
  bt(r.comp.u.uDu, r.d, 2);
  bt(r.comp.u.uB, r.b2, 3);
  gl.uniform2f(r.comp.u.uPx, 1 / W, 1 / H);
  gl.uniform1f(r.comp.u.uTime, time);
  gl.uniform1f(r.comp.u.uAO, aoOn ? 1 : 0);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.useProgram(r.fx.p);
  bt(r.fx.u.uC, r.l, 0);
  gl.uniform2f(r.fx.u.uPx, 1 / W, 1 / H);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
  for (let i = 0; i < 10; i++) {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }
}
