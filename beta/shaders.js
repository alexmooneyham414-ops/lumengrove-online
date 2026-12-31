// All GPU code. Q holds the light settings the shaders are compiled for (see `shaderKey` in game.js).
const GLSL = (() => {
const HEAD = Q => `#version 300 es
#define Q ${Q.soft}
#define SHADOWS ${Q.sh ? 1 : 0}
#define PLAIN ${Q.plain}
#define SSR ${Q.ssr}
#define CLOUDS ${Q.clouds}
#define SWAY ${Q.sway}
#define AURORA ${Q.aurora}
#define RT ${Q.rt ? 1 : 0}
#define TAPS ${Q.sh > 3 ? 28 : 16}
#define STEPS ${Q.sh > 3 ? 34 : Q.sh > 2 ? 22 : 14}
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DArrayShadow;
`;
const ENV = `
uniform vec3 uSun,uLight,uLightC,uZen,uHor,uGlow,uCam; uniform float uTime,uNight,uFar,uEye;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float cloud(vec2 p){
#if !CLOUDS
 return 0.;
#endif
 p=p*.0052+uTime*vec2(.006,.002);float n=vn(p)*.5+vn(p*2.1+4.)*.27+vn(p*4.3+9.)*.15+vn(p*8.7)*.08;return smoothstep(.55,.76,n);}
// cloud shadows on the ground come from a small map drawn now and then, not from noise at every pixel
uniform sampler2D uCl; uniform vec2 uClO;
float cloudS(vec2 p){
#if !CLOUDS
 return 0.;
#endif
 return textureLod(uCl,(p-uClO)/640.+.5,0.).r;}
vec3 sky(vec3 d){float h=max(d.y,0.),s=max(dot(d,uSun),0.);vec3 c=mix(uHor,uZen,1.-exp(-h*3.4));
 return c+uGlow*(pow(s,5.)*.45*exp(-h*3.5)+pow(s,48.)*.45);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
const SHADOW = `
uniform sampler2DArrayShadow uSh; uniform sampler2DArray uShD; uniform mat4 uSM[3]; uniform vec3 uSR; uniform float uTexel,uDepth;
vec2 vogel(int i,int n,float a){float r=sqrt((float(i)+.5)/float(n)),t=float(i)*2.39996+a;return r*vec2(cos(t),sin(t));}
#if !SHADOWS
float sunShadow(vec3 p,vec3 n,float nl){return -1.;}
#else
float sunShadow(vec3 p,vec3 n,float nl){
 float g=ign(gl_FragCoord.xy);
 for(int c=0;c<3;c++){
  float tx=2.*uSR[c]*uTexel;
  vec3 q=(uSM[c]*vec4(p+n*tx*(1.2+2.2*(1.-nl))+n*.012,1.)).xyz*.5+.5;
  vec2 e=min(q.xy,1.-q.xy); float edge=min(e.x,e.y);
  if(edge<.02+g*.05) continue;
  float z=q.z-.00006, ang=g*6.2832, L=float(c);
#if Q==2
  float rad=.028*24./(2.*uSR[c]); rad=min(rad,.03); float sum=0.,cnt=0.;
  for(int i=0;i<8;i++){float d=texture(uShD,vec3(q.xy+vogel(i,8,ang)*rad,L)).r;if(d<z-.0002){sum+=d;cnt++;}}
  if(cnt<.5) return 1.; if(cnt>7.5&&c>0) return 0.;
  float w=(z-sum/cnt)*uDepth*.03/(2.*uSR[c]); w=clamp(w,uTexel*1.3,.02);
  float s=0.; for(int i=TAPS-1;i>=0;i--){s+=texture(uSh,vec4(q.xy+vogel(i,TAPS,ang)*w,L,z));if(i==TAPS-7&&(s<.01||s>6.99))return s/7.;} return s/float(TAPS);   // outer ring first: if it all agrees, stop
#else
  float s=0.; const int n=Q==1?9:4; for(int i=n-1;i>=0;i--){s+=texture(uSh,vec4(q.xy+vogel(i,n,Q==1?ang:.6)*uTexel*1.7,L,z));if(n>4&&i==n-4&&(s<.01||s>3.99))return s/4.;} return s/float(n);
#endif
 }
 return -1.;
}
#endif
`;
// Meltdown only: true ray tracing. Rays walk block by block through a 3D copy of the world around you.
const RAYS = `
uniform sampler2DArray uAlb;
#if RT
uniform highp usampler3D uVox;uniform sampler2D uPal;uniform vec3 uVO;uniform float uFrame;uint rs;
float rnd(){rs=rs*747796405u+2891336453u;uint w=((rs>>((rs>>28u)+4u))^rs)*277803737u;return float((w>>22u)^w)/4294967296.;}
void seed(){uvec2 p=uvec2(gl_FragCoord.xy);rs=p.x*1973u+p.y*9277u+uint(uFrame)*26699u+7u;rnd();}
vec3 ball(){float z=rnd()*2.-1.,a=rnd()*6.2832,q=sqrt(1.-z*z);return vec3(q*cos(a),q*sin(a),z);}
bool ray(vec3 o,vec3 d,int n,out vec3 hp,out vec3 hn,out int hb){
 vec3 c=floor(o),s=sign(d),iv=1./max(abs(d),vec3(1e-5)),t=mix(o-c,c+1.-o,step(0.,d))*iv;
 for(int i=0;i<n;i++){vec3 m=t.x<t.y?(t.x<t.z?vec3(1,0,0):vec3(0,0,1)):(t.y<t.z?vec3(0,1,0):vec3(0,0,1));float q=dot(t,m);t+=m*iv;c+=m*s;
  if((c.y>95.&&d.y>=0.)||c.y<0.||abs(c.x-uVO.x)>62.||abs(c.z-uVO.z)>62.)return false;
  int b=int(texelFetch(uVox,ivec3(int(c.x)&127,int(c.z)&127,int(c.y)),0).r);
  if(b!=0){float k=texelFetch(uPal,ivec2(b,0),0).a;if(k>.75||(k>.3&&h21(floor((o+d*q)*9.).xy+floor((o.z+d.z*q)*9.)*17.)>.26)){hp=o+d*q;hn=-m*s;hb=b;return true;}}}
 return false;}
bool blocked(vec3 o,vec3 d,int n){vec3 a,b;int c;return ray(o,d,n,a,b,c);}
vec3 hitCol(vec3 q,vec3 n,int b){vec3 l=texelFetch(uPal,ivec2(b,2),0).rgb*255.;vec3 f=fract(q);float k=n.y>.5?l.x:n.y<-.5?l.z:l.y;vec2 u=abs(n.y)>.5?vec2(f.x,n.y>0.?1.-f.z:f.z):abs(n.x)>.5?vec2(n.x>0.?1.-f.z:f.z,f.y):vec2(n.z>0.?f.x:1.-f.x,f.y);return textureLod(uAlb,vec3(u,floor(k+.5)),1.).rgb;}
// what a mirror sees in direction d
vec3 mirror(vec3 o,vec3 d,float open){vec3 q,n;int b;if(!ray(o,d,90,q,n,b))return sky(d)*open;vec3 a=hitCol(q,n,b),e=texelFetch(uPal,ivec2(b,1),0).rgb;float l=max(dot(n,uLight),0.);if(l>0.&&blocked(q+n*.004,uLight,56))l=0.;return a*(uLightC*l+(uZen*.6+uHor*.45)*(n.y*.25+.6)*open)+a*e*e*3.;}
#endif
`;
const SHADE = `
uniform vec4 uPL[6]; uniform vec3 uPC[6]; uniform int uPN;
// the player's own light mix, as differences from normal: (sky light, lamp light, lighter shadows, shine), lamp colour, (leaves, mist, cloud shadows)
uniform vec4 uLK; uniform vec3 uLT,uLM;
// sky, lamp and sun light, combined in linear HDR
vec3 shade(vec3 alb,vec3 N,vec3 G,vec3 p,float skyL,vec3 lamp,float ao,float rough,float glow,float thin){
#if PLAIN
 { float f=abs(G.y)>.5?(G.y>0.?1.:.55):abs(G.x)>.5?.68:.84; if(thin>0.)f=max(f,.85); float day=dot(uHor+uZen,vec3(.33))*.62+.02;           // plain look: fixed brightness per side
 vec3 l=vec3(skyL*skyL*day)*(1.+uLK.x)+lamp*lamp*.95*(1.+uLK.y)*(1.+uLT)+.008; for(int i=0;i<6;i++){if(i>=uPN)break;l+=uPC[i]*pow(max(0.,1.-length(uPL[i].xyz-p)/uPL[i].w),2.)*.35;} return alb*l*f*mix(.7,1.,ao)*1.5+alb*glow*1.2; }
#endif
#if RT
 if(length(p)<46.){seed();vec3 o=p+uVO+G*.006,V=normalize(p),hp,hn;int hb;
  float s=0.;if(dot(G,uLight)>0.||thin>0.)for(int i=0;i<4;i++)s+=blocked(o,normalize(uLight+ball()*.022),70)?0.:.25;
  if(s>0.){float c=sunShadow(p,G,clamp(abs(dot(G,uLight)),0.,1.));if(c>=0.)s=min(s,c);vec3 w=p+uCam;s*=1.-.72*(1.+uLM.z)*cloudS(w.xz+uLight.xz/max(uLight.y,.15)*(170.-w.y));}
  vec3 gi=vec3(0);for(int i=0;i<4;i++){vec3 d=normalize(N+ball()*.998),q=o,th=vec3(1);
   for(int b=0;b<3;b++){if(!ray(q,d,34,hp,hn,hb)){gi+=th*min(sky(d),vec3(4.))*(b==0&&d.y<0.?.4:1.);break;}
    vec3 a=texelFetch(uPal,ivec2(hb,0),0).rgb;a*=a;vec3 e=texelFetch(uPal,ivec2(hb,1),0).rgb;q=hp+hn*.006;th*=a;gi+=th*e*e*5.;float l=max(dot(hn,uLight),0.);if(l>0.&&!blocked(q,uLight,40))gi+=th*uLightC*l;d=normalize(hn+ball()*.998);}}
  gi*=1.+uLK.x;vec3 L3=lamp*lamp*(.25+.75*lamp)*(1.+uLK.y)*(1.+uLT),dif=gi*.25*1.12+L3*1.5+vec3(.0012,.0014,.002);
  for(int i=0;i<6;i++){if(i>=uPN)break;vec3 d=uPL[i].xyz-p;float r=length(d),a=max(0.,1.-r/uPL[i].w);if(a>0.&&i<2&&r>1.2&&blocked(o,d/r,int(r*1.7)))a=0.;dif+=uPC[i]*a*a*(max(dot(N,d/max(r,.01)),0.)*.8+.2);}
  float lit=mix(max(dot(N,uLight),0.),.3+.5*abs(dot(N,uLight)),thin);dif+=uLightC*s*lit;if(thin>0.)dif+=uLightC*s*pow(max(dot(V,uLight),0.),6.)*.45*thin;
  vec3 col=alb*dif+alb*glow*3.4,H=normalize(uLight-V);float a=rough*rough,nh=max(dot(N,H),0.),dd=nh*nh*(a*a-1.)+1.;col+=uLightC*s*min(a*a/(3.14*dd*dd+1e-5),14.)*.05*(1.-thin);
  if(rough<.5&&thin<.5){float F=mix(.05,1.,pow(1.-max(dot(-V,N),0.),5.))+(.5-rough)*.35;vec3 R=normalize(reflect(V,N)+ball()*rough*rough*.5);if(dot(R,G)>0.)col=mix(col,mirror(o,R,skyL*skyL)*mix(vec3(1),alb,.35),clamp(F,0.,1.)*smoothstep(.5,.3,rough));}
  return col;}
#endif
 float sk=skyL*skyL*(.35+.65*skyL), nl=dot(G,uLight), nm=max(dot(N,uLight),0.);
 vec3 V=-normalize(p); vec3 col=vec3(0);
 float up=N.y*.5+.5;
 vec3 amb=mix(uHor*.42+uLightC*.045,uZen*.75+uHor*.5,up)*sk*(1.+uLK.x);           // sky dome + light bounced off the ground
 vec3 L2=lamp*lamp*(.25+.75*lamp)*(1.+uLK.y)*(1.+uLT);
 vec3 dif=amb*1.05+L2*2.6+vec3(.0035,.004,.007);
 for(int i=0;i<6;i++){ if(i>=uPN)break; vec3 d=uPL[i].xyz-p; float r=length(d),a=max(0.,1.-r/uPL[i].w); if(a>0.)dif+=uPC[i]*a*a*(max(dot(N,d/max(r,.01)),0.)*.8+.2); }
 dif*=ao;
 float lit=mix(max(nm*step(0.,nl),0.),.3+.5*abs(dot(N,uLight)),thin);
 if(lit>0.&&skyL>.02){
  float s=sunShadow(p,G,clamp(abs(nl),0.,1.)); float far=smoothstep(.72,.95,skyL); s=s<0.?far:mix(s,max(s,far),uLK.z);
  vec3 w=p+uCam; s*=1.-.72*(1.+uLM.z)*cloudS(w.xz+uLight.xz/max(uLight.y,.15)*(170.-w.y));
  if(s>.001){
   vec3 sun=uLightC*s; dif+=sun*lit*mix(1.,ao,.35);
   vec3 H=normalize(V+uLight); float a=rough*rough,nh=max(dot(N,H),0.),d=nh*nh*(a*a-1.)+1.;
   col+=sun*nm*min(a*a/(3.14*d*d+1e-5),12.)*.045*(1.-thin)*(1.+uLK.w);
   if(thin>0.) dif+=sun*pow(max(dot(-V,uLight),0.),6.)*.45*thin*(1.+uLM.x);        // leaves glow when backlit
  }
 }
 return col+alb*dif+alb*glow*3.4;
}
vec3 fog(vec3 c,vec3 p){float d=length(p.xz);vec3 v=normalize(p);float f=smoothstep(uFar*.55,uFar*.97,d);f=max(f,1.-exp(-length(p)*(.0005+.0045*max(uLM.y,0.))*(1.+min(uLM.y,0.))));if(f<.004)return c;
 return mix(c,sky(normalize(vec3(v.x,max(v.y,.0),v.z)))*mix(.04,1.,uEye),f);}
`;
const WIND = `vec3 sway(vec3 w,float a){
#if !SWAY
return vec3(0);
#endif
float t=uTime*1.6;return a*vec3(sin(t+w.x*.7+w.z*.5)+.5*sin(t*2.3+w.y),.3*sin(t*1.3+w.z),cos(t*.9+w.z*.8+w.x*.3))*.075;}`;
const CVS = `
layout(location=0) in vec4 aP; layout(location=1) in vec4 aA; layout(location=2) in vec4 aL;
// a falling tree is tipped about its stump. Zero means standing still
uniform vec4 uTip;vec3 tip(vec3 v){vec3 a=vec3(uTip.x,0.,uTip.y),w=cross(a,v);return v+w*uTip.z+cross(a,w)*uTip.w;}
uniform mat4 uVP; uniform vec3 uOff;
const vec2 UV[4]=vec2[](vec2(0,0),vec2(1,0),vec2(1,1),vec2(0,1));`;
const FULL = Q => HEAD(Q) + `out vec2 uv;void main(){uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(uv*2.-1.,0,1);}`;
const IVS = `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 m0; layout(location=3) in vec4 m1; layout(location=4) in vec4 m2; layout(location=5) in vec4 aC; layout(location=6) in vec4 aL;
uniform mat4 uVP; uniform vec3 uOff;
// living parts swell like muscle and round off like bone. Things that were made keep their edges
void grow(out vec3 p,out vec3 n,vec3 z){p=aP;n=aN;if(aL.x<2.)return;vec3 u=aP*2.,r=normalize(u);float lo=min(z.x,min(z.y,z.z)),hi=max(z.x,max(z.y,z.z)),mi=z.x+z.y+z.z-lo-hi,lg=smoothstep(1.25,2.2,hi/mi);vec3 a=step(vec3(hi*.98),z);
 // long parts stay long and round off around their length, so joints run into each other
 float t=dot(u*a,vec3(1))/max(dot(a,vec3(1)),1.),k=mix(.42,.6,lg);vec3 c=normalize(u*(1.-a)+1e-5)*min(1.,length(u*(1.-a))),v=mix(r,mix(c*(1.-.12*t*t),u,a),lg);
 p=mix(u,v,k)*.5*mix(vec3(1.13),mix(vec3(1.06),vec3(1.1),a),lg);p*=mix(vec3(1.+.08*lg*cos(t*2.6+.5)),vec3(1),a);vec3 q=aP*z*5.+vec3(m0.x,m1.y,m2.z)*.0;p+=aN*lo/max(z,vec3(1e-4))*.02*(sin(q.x+q.y*1.7)+sin(q.y*1.3-q.z*1.9));n=normalize(mix(aN,mix(r,normalize(mix(c,r,.3)),lg),k*1.1));}`;
return {
 FULL,
 terrain: Q => [HEAD(Q) + `uniform vec3 uCam;uniform float uTime;` + CVS + WIND + `
const vec3 NN[7]=vec3[](vec3(1,0,0),vec3(-1,0,0),vec3(0,1,0),vec3(0,-1,0),vec3(0,0,1),vec3(0,0,-1),vec3(0,1,0));
const vec3 TT[7]=vec3[](vec3(0,0,-1),vec3(0,0,1),vec3(1,0,0),vec3(1,0,0),vec3(1,0,0),vec3(-1,0,0),vec3(1,0,0));
const vec3 BB[7]=vec3[](vec3(0,1,0),vec3(0,1,0),vec3(0,0,-1),vec3(0,0,1),vec3(0,1,0),vec3(0,1,0),vec3(0,0,-1));
out vec3 vP,vN,vT,vB,vUV; out vec4 vL; out float vAO; flat out float vThin;
void main(){int n=int(aP.w+.5);vP=tip(aP.xyz/64.)+uOff;vP+=sway(vP+uCam,aL.w);vN=tip(NN[n]);vT=tip(TT[n]);vB=tip(BB[n]);vUV=vec3(UV[int(aA.w+.5)],aA.x);vL=vec4(aL.xyz,aA.z/255.);vAO=aA.y/255.;vThin=aL.w>0.||n==6?1.:0.;gl_Position=uVP*vec4(vP,1);}`,
  HEAD(Q) + ENV + SHADOW + RAYS + SHADE + `
in vec3 vP,vN,vT,vB,vUV; in vec4 vL; in float vAO; flat in float vThin; uniform sampler2DArray uNrm; uniform float uCut; out vec4 o;
// keeps texels crisp however close you stand, with edges only one screen pixel wide
vec3 crisp(vec3 u){vec2 n=vec2(textureSize(uAlb,0).xy),p=u.xy*n,w=clamp(fwidth(p),1e-4,1.),s=floor(p+.5);return vec3((s+clamp((p-s)/w,-.5,.5))/n,u.z);}
void main(){vec2 gx=dFdx(vUV.xy)*.7,gy=dFdy(vUV.xy)*.7;vec3 cu=crisp(vUV);vec4 t=textureGrad(uAlb,cu,gx,gy);if(uCut>.5&&t.a<.42)discard;vec4 m=textureGrad(uNrm,cu,gx,gy);vec2 b=m.xy*2.-1.;
#if RT || SSR
 {vec3 w=vP+uCam;vec2 q=abs(vN.y)>.5?w.xz:abs(vN.x)>.5?w.zy:w.xy;float n=vn(q*46.)*.5+vn(q*103.)*.3+vn(q*211.)*.2,k=(1.-smoothstep(5.,18.,length(vP)))*(RT==1?1.:.6);t.rgb*=1.+(n-.5)*.42*k*step(m.w,.2);b+=(vec2(vn(q*61.+9.),vn(q*61.+31.))-.5)*.42*k*step(.3,m.z);}   // fine grain up close
#endif
 vec3 N=normalize(vN*sqrt(max(.1,1.-dot(b,b)))+vT*b.x+vB*b.y);
 o=vec4(fog(shade(t.rgb,N,vN,vP,vL.w,vL.xyz,vAO,m.z,m.w,vThin*.8),vP),1);}`],
 depth: Q => [HEAD(Q) + `uniform vec3 uCam;uniform float uTime;` + CVS + WIND + `out vec3 vUV;void main(){vec3 p=tip(aP.xyz/64.)+uOff;p+=sway(p,aL.w);vUV=vec3(UV[int(aA.w+.5)],aA.x);gl_Position=uVP*vec4(p,1);gl_Position.z=max(gl_Position.z,-1.);}`,
  HEAD(Q) + `in vec3 vUV;uniform sampler2DArray uAlb;uniform float uCut;void main(){if(uCut>.5&&texture(uAlb,vUV).a<.42)discard;}`],
 body: Q => [HEAD(Q) + IVS + `out vec3 vP,vN;out vec4 vC,vL;out vec3 vO;void main(){vec3 z=max(vec3(length(vec3(m0.x,m1.x,m2.x)),length(vec3(m0.y,m1.y,m2.y)),length(vec3(m0.z,m1.z,m2.z))),vec3(1e-4)),p0,n0;grow(p0,n0,z);vec4 q=vec4(p0,1);vO=p0*z;vec3 n=n0/(z*z);vP=vec3(dot(m0,q),dot(m1,q),dot(m2,q))+uOff;vN=vec3(dot(m0.xyz,n),dot(m1.xyz,n),dot(m2.xyz,n));vC=aC;vL=aL;if(vL.x>2.)vL.x-=4.;gl_Position=uVP*vec4(vP,1);}`,
  HEAD(Q) + ENV + SHADOW + RAYS + SHADE + `in vec3 vP,vN;in vec4 vC,vL;in vec3 vO;out vec4 o;void main(){vec3 N=normalize(vN);float g=max(vC.a,0.),gr=vn(vO.xy*17.+vO.z*11.)*.6+vn(vO.zy*43.+vO.x*31.)*.4,wet=.6,seam=1.;vec3 al=vC.rgb*mix(.9+gr*.2,1.,step(.05,g)),V=normalize(-vP),G0=N;
#if !PLAIN
  // up close: fine grain with real relief, uneven colour, and soft shade underneath, so nothing looks like flat paint
  float near=smoothstep(26.,8.,length(vP))*step(g,.3);if(near>0.){vec2 u=abs(vN.x)>abs(vN.z)?vO.zy:vO.xy;float lum=dot(al,vec3(.3,.6,.1)),hide=smoothstep(.02,.16,max(al.r,max(al.g,al.b))-min(al.r,min(al.g,al.b))),h=vn(u*vec2(70.,26.))*.6+vn(u*vec2(150.,60.))*.4,a1=vn(vO.xy*9.+vO.z*7.);
  vec3 px=dFdx(vP),py=dFdy(vP),r1=cross(py,N),r2=cross(N,px);float dv=dot(px,r1);N=normalize(N-(dFdx(h)*r1+dFdy(h)*r2)*sign(dv)/max(abs(dv),1e-7)*mix(.0045,.0075,hide)*near);
  al=mix(al,mix(vec3(lum),al,.86),near)*mix(1.,mix(.8,1.13,a1)*mix(.88,1.09,h),near)*mix(vec3(1),mix(vec3(1.05,.98,.9),vec3(.92,.98,1.07),vn(vO.zy*4.+3.)),near*.8);wet=mix(.6,mix(.38,.74,hide)*mix(.85,1.15,h),near);seam=mix(1.,.74+.26*smoothstep(-.9,.35,G0.y),near);}
#endif
  
  if(vC.a<0.){float e=pow(1.-abs(dot(N,normalize(-vP))),2.),f=sin(vO.y*7.+vO.x*3.+uTime*1.6)*.5+.5;o=vec4(fog(shade(vec3(.028,.018,.05)+vec3(.03,.012,.06)*f,N,G0,vP,vL.x,vL.yzw,1.,.8,0.,0.)+vec3(.13,.06,.27)*e,vP),1);return;}
  o=vec4(fog(shade(al,N,G0,vP,vL.x,vL.yzw,seam,wet,g*.42,0.)+al*pow(1.-abs(dot(N,V)),3.)*(vL.x*.32+.03)*(.35+max(uSun.y,0.))*step(g,.05),vP),1);}`],
 bodyDepth: Q => [HEAD(Q) + IVS + `void main(){vec3 z=max(vec3(length(vec3(m0.x,m1.x,m2.x)),length(vec3(m0.y,m1.y,m2.y)),length(vec3(m0.z,m1.z,m2.z))),vec3(1e-4)),p0,n0;grow(p0,n0,z);vec4 q=vec4(p0,1);gl_Position=uVP*vec4(vec3(dot(m0,q),dot(m1,q),dot(m2,q))+uOff,1);}`, HEAD(Q) + `void main(){}`],
 line: Q => [HEAD(Q) + `uniform mat4 uVP;uniform vec3 uOff;void main(){int i=gl_VertexID,e=i/2,a=e/4,k=e&3;vec3 p;float s=float(i&1);vec2 q=vec2(k&1,k>>1);p=a==0?vec3(s,q):a==1?vec3(q.x,s,q.y):vec3(q,s);gl_Position=uVP*vec4((p-.5)*1.004+.5+uOff,1);}`, HEAD(Q) + `out vec4 o;uniform vec3 uCol;void main(){o=vec4(uCol,1);}`],
 // glowing fissures that spread over a block while you dig it
 crack: Q => [HEAD(Q) + `uniform mat4 uVP;uniform vec3 uOff;out vec3 vC;flat out int vF;const vec2 K[6]=vec2[](vec2(0,0),vec2(1,0),vec2(1,1),vec2(0,0),vec2(1,1),vec2(0,1));void main(){int f=gl_VertexID/6;vec2 q=K[gl_VertexID%6];float s=float(f&1);vC=f<2?vec3(s,q):f<4?vec3(q.x,s,q.y):vec3(q,s);vF=f/2;gl_Position=uVP*vec4((vC-.5)*1.006+.5+uOff,1);}`,
  HEAD(Q) + `in vec3 vC;flat in int vF;uniform float uP,uTime;uniform vec3 uCol;out vec4 o;vec2 h(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);}
  void main(){vec2 u=vF==0?vC.yz:vF==1?vC.xz:vC.xy,g=u*4.5+float(vF)*7.,i=floor(g),f=fract(g);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 n=vec2(x,y),d=n+h(i+n)-f;float r=dot(d,d);if(r<a){b=a;a=r;}else if(r<b)b=r;}
  float e=sqrt(b)-sqrt(a),r=length(u-.5)*1.35,w=(uP*1.25-r)*.16;if(e>w)discard;float k=smoothstep(w,w*.3,e);o=vec4(mix(vec3(.012,.005,.015),uCol*(1.5+4.*uP)*(.8+.2*sin(uTime*22.)),k*uP),1);}`],
 sky: Q => [FULL(Q).replace('0,1);}', '1,1);}'), HEAD(Q) + ENV + `in vec2 uv;uniform mat4 uIVP;uniform float uStar;out vec4 o;
 void main(){vec4 q=uIVP*vec4(uv*2.-1.,1,1);vec3 d=normalize(q.xyz/q.w),c=sky(d);
  float s=dot(d,uSun);c+=uGlow*26.*smoothstep(.99935,.9997,s)*smoothstep(-.03,.01,d.y);
  if(uNight>.01&&d.y>0.){vec3 a=d*210.,i=floor(a),f=fract(a)-.5;float h=h21(i.xy+i.z*37.3);if(h>.9965-.003*max(uStar,0.))c+=uNight*(1.+uStar)*vec3(.8,.9,1.2)*smoothstep(.32,.0,length(f))*(.5+.5*sin(uTime*2.+h*9e3))*1.1;
   vec3 m=normalize(vec3(-uSun.x,-uSun.y,uSun.z));vec3 X=normalize(cross(vec3(0,0,1),m)),Y=cross(m,X);vec2 k=vec2(dot(d,X),dot(d,Y))*17.;   // ringed moon
   if(dot(d,m)>0.){float r=length(k);vec2 e=mat2(.88,.47,-.47,.88)*k;float R=length(e*vec2(1,3.4));vec3 mo=mix(vec3(.55,.62,.95),vec3(1.,.86,.9),.5+.5*sin(e.y*9.+vn(e*5.)))*(.35+.65*smoothstep(-.8,.7,k.y+k.x*.4));
    float ring=smoothstep(1.35,1.42,R)*smoothstep(2.1,2.0,R)*(.5+.3*sin(R*34.));bool front=e.y<0.;
    c=mix(c,mo*1.5,uNight*smoothstep(1.,.96,r));if(r>1.||front)c=mix(c,vec3(.95,.8,1.)*1.1,ring*uNight*.8);}}
#if AURORA
  if(uNight>.05&&d.y>.04){vec2 q=d.xz/(d.y+.3);float t=uTime*.03,a=0.;                                   // aurora curtains
   for(int i=0;i<3;i++){float k=float(i);vec2 z=q*vec2(1.1,.75)+vec2(k*3.1,t+k);z.x+=vn(z*1.7+t*2.)*.9;float r=1.-abs(vn(z)*2.-1.);a+=pow(r,9.)*(.45+.55*vn(vec2(z.x*16.+z.y*5.,t*9.)))*(1.-k*.2);}
   float h=smoothstep(.05,.8,d.y);c+=mix(mix(vec3(.1,.95,.62),vec3(.2,.6,1.),h*1.6),vec3(.95,.25,.75),smoothstep(.35,.9,h))*a*uNight*.34*smoothstep(.04,.25,d.y);}
  if(uNight>.5&&d.y>.1){float n=floor(uTime/5.),f=fract(uTime/5.)*5.;vec3 s=normalize(vec3(h21(vec2(n,1))-.5,.35+h21(vec2(n,2))*.4,h21(vec2(n,3))-.5)),m=normalize(vec3(h21(vec2(n,4))-.5,-.25,h21(vec2(n,5))-.5));
   vec3 g=normalize(s+m*f*.9);vec3 e=d-g;float l=clamp(-dot(e,m),0.,.16);c+=vec3(1.,.95,1.2)*2.5*smoothstep(.0035,0.,length(e+m*l))*(1.-l/.16)*smoothstep(1.,.6,f);}   // shooting stars
#endif
  if(d.y>.015){vec2 w=d.xz/d.y*170.+uCam.xz;float k=cloud(w)*smoothstep(.015,.16,d.y);float lit=1.-.6*cloud(w+uLight.xz*22.);
   vec3 cc=uHor*.55+uZen*.25+uLightC*(.13*lit+.16*pow(max(dot(d,uLight),0.),8.));c=mix(c,cc,k*.86);}
  o=vec4(c*mix(.04,1.,uEye),1);}`],
 water: Q => [HEAD(Q) + `uniform vec3 uCam;uniform float uTime;` + CVS + `out vec3 vP;out vec4 vL;flat out float vTop;void main(){vP=aP.xyz/64.+uOff;vTop=abs(aP.w-2.)<.5?1.:0.;vL=vec4(aL.xyz,aA.z/255.);gl_Position=uVP*vec4(vP,1);}`,
  HEAD(Q) + ENV + SHADOW + RAYS + `
in vec3 vP;in vec4 vL;flat in float vTop;uniform sampler2D uScene,uDep;uniform mat4 uIVP,uVP;uniform vec2 uRes;uniform float uUnder;out vec4 o;
vec3 fogp(vec3 c,vec3 p){return mix(c,sky(normalize(vec3(p.x,0.,p.z)))*mix(.04,1.,uEye),smoothstep(uFar*.55,uFar*.97,length(p.xz)));}
float wv(vec2 p){float t=uTime;return vn(p*.55+t*.32)*.55+vn(p*1.3-t*vec2(.5,.36))*.3+vn(p*3.1+t*vec2(.4,-.6))*.12;}
vec3 at(vec2 u,float z){vec4 q=uIVP*vec4(vec3(u,z)*2.-1.,1);return q.xyz/q.w;}
float caus(vec2 p){float t=uTime*.7;vec2 q=p+vec2(vn(p*1.1+t),vn(p*1.1-t+7.))*1.1;float a=1.-abs(vn(q*1.5+t*.5)*2.-1.);return pow(a,7.)*2.2;}
void main(){
 vec2 w=(vP+uCam).xz,u=gl_FragCoord.xy/uRes;float dist=length(vP);vec3 V=vP/dist,N=vec3(0,1,0);
 if(vTop>.5){float e=.12,a=wv(w),k=.5/(1.+dist*.025);N=normalize(vec3((a-wv(w+vec2(e,0)))/e*k,1.,(a-wv(w+vec2(0,e)))/e*k));}
 vec2 r=u+N.xz*.045/(1.+dist*.06);float z=texture(uDep,r).r;vec3 B=at(r,z);if(length(B)<dist){r=u;z=texture(uDep,u).r;B=at(u,z);}
 vec3 c=texture(uScene,r).rgb;float th=length(B-vP);
#if PLAIN
 o=vec4(fogp(mix(c,vec3(.03,.2,.42)*(dot(uHor+uZen,vec3(.33))*vL.w*vL.w+.03)+vL.xyz*vL.xyz*.1,uUnder>.5?.2:.62),vP),1);return;
#endif
 float sh=sunShadow(vP,vec3(0,1,0),1.);sh=sh<0.?smoothstep(.7,.95,vL.w):sh;sh*=1.-.72*cloud(w+uLight.xz/max(uLight.y,.15)*140.);
 if(uUnder>.5){o=vec4(c*1.05+uLightC*.01,1);return;}
 float dep=max(0.,vP.y-B.y);c*=1.+caus((B+uCam).xz)*sh*exp(-dep*.35)*clamp(uLight.y*2.,0.,1.)*smoothstep(.0,.25,dep);
 vec3 tr=exp(-th*vec3(.42,.13,.1));vec3 deep=(uZen*vec3(.12,.42,.42)+uHor*vec3(.03,.13,.13)+uLightC*vec3(.004,.022,.022)*(.3+.7*sh))*vL.w+vL.xyz*vL.xyz*vec3(.1,.2,.2);
 c=c*tr+deep*(1.-tr);
 float F=.02+.98*pow(1.-max(dot(-V,N),0.),5.);vec3 R=reflect(V,N);R.y=abs(R.y);vec3 rf=sky(R)*vL.w*vL.w;
#if RT
 if(dist<56.){seed();rf=mirror(vP+uVO+vec3(0,.01,0),R,vL.w*vL.w);}
#elif SSR
 float g=ign(gl_FragCoord.xy),t=.4+g*.5;
 for(int i=0;i<26;i++){vec3 p=vP+R*t;vec4 q=uVP*vec4(p,1);vec3 s=q.xyz/q.w*.5+.5;if(q.w<=0.||s.x<0.||s.x>1.||s.y<0.||s.y>1.)break;
  float d=texture(uDep,s.xy).r;if(d<s.z&&d<1.){vec3 h=at(s.xy,d);if(length(p)-length(h)<t*.25+.8){vec2 e=min(s.xy,1.-s.xy);rf=mix(rf,texture(uScene,s.xy).rgb,smoothstep(0.,.08,min(e.x,e.y)));}break;}t*=1.2;}
#endif
 c=mix(c,rf,F);vec3 H=normalize(uLight-V);c+=uLightC*sh*pow(max(dot(N,H),0.),420.)*7.*(.2+F);
 float foam=smoothstep(.22,.0,dep)*vTop*smoothstep(.35,.6,vn(w*3.+uTime*.5));c=mix(c,(uHor*.6+uLightC*.2*sh)*vL.w+vL.xyz*.3,foam*.5);
 float f=smoothstep(uFar*.55,uFar*.97,length(vP.xz));c=mix(c,sky(normalize(vec3(V.x,0.,V.z)))*mix(.04,1.,uEye),f);o=vec4(c,1);}`],
 beams: Q => [FULL(Q), HEAD(Q) + ENV + `in vec2 uv;uniform sampler2D uDep;uniform sampler2DArrayShadow uSh;uniform mat4 uSM[3],uIVP;uniform float uUnder;out vec4 o;
 float b4(ivec2 p){int x=p.x&3,y=p.y&3;int m[16]=int[](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(m[y*4+x])+.5)/16.;}
 void main(){vec4 q=uIVP*vec4(vec3(uv,texture(uDep,uv).r)*2.-1.,1);vec3 P=q.xyz/q.w;float D=length(P),m=min(D,uUnder>.5?26.:80.);vec3 d=P/D;const int n=STEPS;float st=m/float(n),t=st*b4(ivec2(gl_FragCoord.xy)),a=0.;
  for(int i=0;i<n;i++){vec3 p=d*t;float s=1.;for(int c=0;c<3;c++){vec3 k=(uSM[c]*vec4(p,1)).xyz*.5+.5;if(all(greaterThan(k.xy,vec2(.01)))&&all(lessThan(k.xy,vec2(.99)))){s=texture(uSh,vec4(k.xy,float(c),k.z-.0002));break;}}
   a+=s*exp(-max(p.y+uCam.y-34.,0.)*.035);t+=st;}
  float c=dot(d,uLight),g=.72,ph=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.2+.12;o=vec4(a*st*ph*(uUnder>.5?.05:.0036),D,0,1);}`],
 cloudMap: Q => [FULL(Q), HEAD(Q) + ENV + `in vec2 uv;out vec4 o;void main(){o=vec4(cloud(uClO+(uv-.5)*640.));}`],
 beamBlur: Q => [FULL(Q), HEAD(Q) + `in vec2 uv;uniform sampler2D uT;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy),z=textureSize(uT,0)-1;vec2 c=texelFetch(uT,min(p,z),0).rg;float s=0.,w=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 k=texelFetch(uT,clamp(p+ivec2(x,y),ivec2(0),z),0).rg;float a=exp(-abs(k.g-c.g)/(c.g*.12+.3))+1e-4;s+=k.r*a;w+=a;}o=vec4(s/w,c.g,0,1);}`],
 down: Q => [FULL(Q), HEAD(Q) + `in vec2 uv;uniform sampler2D uT;uniform vec2 uPx;uniform float uFirst,uGlowT;out vec4 o;void main(){vec3 c=vec3(0);float w=0.;for(int i=0;i<4;i++){vec3 s=min(texture(uT,uv+(vec2(i&1,i>>1)*2.-1.)*uPx).rgb,vec3(40));float k=uFirst>.5?1./(1.+max(s.r,max(s.g,s.b))):1.;c+=s*k;w+=k;}c/=w;if(uFirst>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.7+uGlowT,2.2+uGlowT,l);}o=vec4(c,1);}`],
 up: Q => [FULL(Q), HEAD(Q) + `in vec2 uv;uniform sampler2D uT;uniform vec2 uPx;out vec4 o;void main(){vec3 c=texture(uT,uv).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;c+=texture(uT,uv+d*uPx).rgb;c+=texture(uT,uv+(i<2?vec2(d.x,0):vec2(0,d.x))*uPx*1.4).rgb*2.;}o=vec4(c/16.,1);}`],
 // Meltdown: blends many frames of noisy rays into one clean picture, following the camera
 settle: Q => [FULL(Q), HEAD(Q) + `in vec2 uv;uniform sampler2D uT,uDep,uHist;uniform mat4 uIVP,uPVP;uniform vec3 uMove;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy),z=textureSize(uT,0)-1;vec3 c=texelFetch(uT,p,0).rgb,m=vec3(0),v=vec3(0);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 s=min(texelFetch(uT,clamp(p+ivec2(x,y),ivec2(0),z),0).rgb,vec3(60));m+=s;v+=s*s;}m/=9.;v=sqrt(max(v/9.-m*m,0.));
  vec4 q=uIVP*vec4(vec3(uv,texture(uDep,uv).r)*2.-1.,1);vec3 w=q.xyz/q.w;float d=length(w);vec4 k=uPVP*vec4(w,1);vec2 h=k.xy/k.w*.5+.5;float a=1.;vec3 r=c;c=min(c,m+v*1.6);
  if(k.w>0.&&d>1.35&&all(greaterThan(h,vec2(0)))&&all(lessThan(h,vec2(1)))){vec4 t=texture(uHist,h);float e=abs(t.a-length(w+uMove));if(e<d*.05+.25||d>400.){a=.07;r=clamp(t.rgb,m-v*3.-.01,m+v*3.+.01);}else a=.6;}
  o=vec4(mix(r,c,a),d);}`],
 final: Q => [FULL(Q), HEAD(Q) + `in vec2 uv;uniform sampler2D uT,uBloom,uBeam,uDep;uniform vec3 uLightC,uWat,uSunS;uniform float uAsp,uBloomK,uVib,uVig;uniform vec3 uTint;uniform float uCon,uMood,uGrain;uniform float uSharp,uExp,uUnder,uHurt,uTime,uBeamOn;uniform mat4 uIVP;out vec4 o;
 vec3 aces(vec3 x){x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.);}
 void main(){vec2 u=uv;if(uUnder>.5)u+=vec2(sin(uv.y*18.+uTime*2.),cos(uv.x*16.+uTime*1.7))*.0022;vec3 c=texture(uT,u).rgb;
  if(uSharp>0.){vec2 e=1./vec2(textureSize(uT,0));vec3 a=texture(uT,u+vec2(e.x,0)).rgb,b=texture(uT,u-vec2(e.x,0)).rgb,d=texture(uT,u+vec2(0,e.y)).rgb,f=texture(uT,u-vec2(0,e.y)).rgb;c=clamp(c+(c-(a+b+d+f)*.25)*uSharp,min(c,min(min(a,b),min(d,f))),max(c,max(max(a,b),max(d,f))));}   // sharpen without halos
  if(uUnder>.5){vec4 q=uIVP*vec4(vec3(u,texture(uDep,u).r)*2.-1.,1);float d=length(q.xyz/q.w);c=mix(uWat,c,exp(-d*vec3(.14,.055,.05)));}
  if(uBeamOn>0.)c+=uBeamOn*texture(uBeam,u).r*uLightC*(uUnder>.5?vec3(.4,.9,1.):vec3(1));
  if(uSunS.z>.01&&uUnder<.5){float k=0.;for(int i=0;i<9;i++)k+=step(.99999,texture(uDep,clamp(uSunS.xy+vec2(float(i%3)-1.,float(i/3)-1.)*.006,0.,1.)).r);k*=uSunS.z/9.;   // lens flare, hidden when the sun is
   if(k>.001){vec2 a=vec2(uAsp,1),p=uv-.5,s=uSunS.xy-.5;c+=uLightC*k*(.02*exp(-abs(p.y-s.y)*110.)*exp(-abs(p.x-s.x)*3.)+.03*exp(-length((p-s)*a)*6.));
    for(int i=0;i<5;i++){float f=float(i);float r=length((p+s*(.35+f*.33))*a),z=.02+.025*mod(f*1.7,2.3);c+=k*mix(vec3(.9,.35,.2),vec3(.2,.7,.9),f/4.)*.045*smoothstep(z,z*.8,r)*(.5+.5*smoothstep(z*.5,z,r));}}}
  if(uBloomK>0.)c+=texture(uBloom,uv).rgb*.075*uBloomK;vec2 v=uv-.5;c*=1.-dot(v,v)*.42*uVig;c=aces(max(c,0.)*uExp*.92*(1.+uTint));c=max(mix(vec3(dot(c,vec3(.3,.59,.11))),c,uVib),0.);if(uBloomK>0.){float g=dot(c,vec3(.3,.59,.11));c*=mix(vec3(.93,.98,1.09),vec3(1.05,1.01,.95),smoothstep(.04,.6,g));c=mix(c,c*c*(3.-2.*c),.16);}
  {float g=dot(c,vec3(.3,.59,.11));int m=int(uMood+.5);
   if(m==1)c=mix(c,vec3(g)*vec3(1.25,.98,.62),.3)*vec3(1.05,1.,.93);else if(m==2)c=mix(c,vec3(g)*vec3(.7,.97,1.3),.34);else if(m==3)c=mix(vec3(g),c,.62)*.88+vec3(.035,.028,.045);
   else if(m==4)c=vec3(g);else if(m==5)c=mix(c,mix(vec3(.16,.05,.3),vec3(1.,.86,.8),smoothstep(0.,.75,g)),.34);else if(m==6)c=mix(vec3(g),c,1.3);}
  c=clamp((c-.3)*(1.+uCon)+.3,0.,1.);c=mix(c,vec3(.24,.03,.22),uHurt*smoothstep(.15,.75,length(v)*1.3));c=pow(c,vec3(1./2.2));if(uGrain>0.)c+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime*7.)*97.,vec2(12.9898,78.233)))*43758.55)-.5)*uGrain*(1.-.5*dot(c,vec3(.33)));o=vec4(c+(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/255.,1);}`],
};
})();
