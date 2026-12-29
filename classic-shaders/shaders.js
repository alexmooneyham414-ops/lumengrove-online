// All GPU code. Q (0-2) is the quality tier the shaders are compiled for.
const GLSL = (() => {
const HEAD = Q => `#version 300 es
#define Q ${Q}
#define PLAIN ${PLAIN}
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DArrayShadow;
`;
const ENV = `
uniform vec3 uSun,uLight,uLightC,uZen,uHor,uGlow,uCam; uniform float uTime,uNight,uFar,uEye;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float cloud(vec2 p){
#if PLAIN
 return 0.;
#endif
 p=p*.0052+uTime*vec2(.006,.002);float n=vn(p)*.5+vn(p*2.1+4.)*.27+vn(p*4.3+9.)*.15+vn(p*8.7)*.08;return smoothstep(.55,.76,n);}
vec3 sky(vec3 d){float h=max(d.y,0.),s=max(dot(d,uSun),0.);vec3 c=mix(uHor,uZen,1.-exp(-h*3.4));
 return c+uGlow*(pow(s,5.)*.45*exp(-h*3.5)+pow(s,48.)*.45);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
const SHADOW = `
uniform sampler2DArrayShadow uSh; uniform sampler2DArray uShD; uniform mat4 uSM[3]; uniform vec3 uSR; uniform float uTexel,uDepth;
vec2 vogel(int i,int n,float a){float r=sqrt((float(i)+.5)/float(n)),t=float(i)*2.39996+a;return r*vec2(cos(t),sin(t));}
float sunShadow(vec3 p,vec3 n,float nl){
 if(PLAIN==1)return 1.;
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
  if(cnt<.5) return 1.;
  float w=(z-sum/cnt)*uDepth*.03/(2.*uSR[c]); w=clamp(w,uTexel*1.3,.02);
  float s=0.; for(int i=0;i<16;i++) s+=texture(uSh,vec4(q.xy+vogel(i,16,ang)*w,L,z)); return s/16.;
#else
  float s=0.; const int n=Q==1?9:4; for(int i=0;i<n;i++) s+=texture(uSh,vec4(q.xy+vogel(i,n,Q==1?ang:.6)*uTexel*1.7,L,z)); return s/float(n);
#endif
 }
 return -1.;
}`;
const SHADE = `
uniform vec4 uPL[6]; uniform vec3 uPC[6]; uniform int uPN;
// sky, lamp and sun light, combined in linear HDR
vec3 shade(vec3 alb,vec3 N,vec3 G,vec3 p,float skyL,vec3 lamp,float ao,float rough,float glow,float thin){
 if(PLAIN==1){ // fixed brightness for each side of a block
  float f=abs(G.y)>.5?(G.y>0.?1.:.5):abs(G.x)>.5?.62:.8; if(thin>0.)f=max(f,.85);
  float day=dot(uHor+uZen,vec3(.33))*.62+.02; vec3 l=vec3(day)*skyL*skyL+lamp*lamp*.9+.012;
  for(int i=0;i<6;i++){if(i>=uPN)break;float a=max(0.,1.-length(uPL[i].xyz-p)/uPL[i].w);l+=uPC[i]*a*a*.45;}
  return alb*(l*f*mix(.45,1.,ao)+glow*.9);}
 float sk=skyL*skyL*(.35+.65*skyL), nl=dot(G,uLight), nm=max(dot(N,uLight),0.);
 vec3 V=-normalize(p); vec3 col=vec3(0);
 float up=N.y*.5+.5;
 vec3 amb=mix(uHor*.42+uLightC*.045,uZen*.75+uHor*.5,up)*sk;           // sky dome + light bounced off the ground
 vec3 L2=lamp*lamp*(.25+.75*lamp);
 vec3 dif=amb*1.05+L2*2.6+vec3(.0035,.004,.007);
 for(int i=0;i<6;i++){ if(i>=uPN)break; vec3 d=uPL[i].xyz-p; float r=length(d),a=max(0.,1.-r/uPL[i].w); dif+=uPC[i]*a*a*(max(dot(N,d/max(r,.01)),0.)*.8+.2); }
 dif*=ao;
 float lit=mix(max(nm*step(0.,nl),0.),.3+.5*abs(dot(N,uLight)),thin);
 if(lit>0.&&skyL>.02){
  float s=sunShadow(p,G,clamp(abs(nl),0.,1.)); float far=smoothstep(.72,.95,skyL); s=s<0.?far:s;
  vec3 w=p+uCam; s*=1.-.72*cloud(w.xz+uLight.xz/max(uLight.y,.15)*(170.-w.y));
  if(s>.001){
   vec3 sun=uLightC*s; dif+=sun*lit*mix(1.,ao,.35);
   vec3 H=normalize(V+uLight); float a=rough*rough,nh=max(dot(N,H),0.),d=nh*nh*(a*a-1.)+1.;
   col+=sun*nm*min(a*a/(3.14*d*d+1e-5),12.)*.045*(1.-thin);
   if(thin>0.) dif+=sun*pow(max(dot(-V,uLight),0.),6.)*.45*thin;        // leaves glow when backlit
  }
 }
 return col+alb*dif+alb*glow*4.5;
}
vec3 fog(vec3 c,vec3 p){float d=length(p.xz);vec3 v=normalize(p);float f=smoothstep(uFar*.55,uFar*.97,d);f=max(f,1.-exp(-length(p)*.0005));
 return mix(c,sky(normalize(vec3(v.x,max(v.y,.0),v.z)))*mix(.04,1.,uEye),f);}
`;
const WIND = `vec3 sway(vec3 w,float a){if(PLAIN==1)return vec3(0);float t=uTime*1.6;return a*vec3(sin(t+w.x*.7+w.z*.5)+.5*sin(t*2.3+w.y),.3*sin(t*1.3+w.z),cos(t*.9+w.z*.8+w.x*.3))*.075;}`;
const CVS = `
layout(location=0) in vec4 aP; layout(location=1) in vec4 aA; layout(location=2) in vec4 aL;
uniform mat4 uVP; uniform vec3 uOff;
const vec2 UV[4]=vec2[](vec2(0,0),vec2(1,0),vec2(1,1),vec2(0,1));`;
const FULL = Q => HEAD(Q) + `out vec2 uv;void main(){uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(uv*2.-1.,0,1);}`;
const IVS = `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 m0; layout(location=3) in vec4 m1; layout(location=4) in vec4 m2; layout(location=5) in vec4 aC; layout(location=6) in vec4 aL;
uniform mat4 uVP; uniform vec3 uOff;`;
return {
 FULL,
 terrain: Q => [HEAD(Q) + `uniform vec3 uCam;uniform float uTime;` + CVS + WIND + `
const vec3 NN[7]=vec3[](vec3(1,0,0),vec3(-1,0,0),vec3(0,1,0),vec3(0,-1,0),vec3(0,0,1),vec3(0,0,-1),vec3(0,1,0));
const vec3 TT[7]=vec3[](vec3(0,0,-1),vec3(0,0,1),vec3(1,0,0),vec3(1,0,0),vec3(1,0,0),vec3(-1,0,0),vec3(1,0,0));
const vec3 BB[7]=vec3[](vec3(0,1,0),vec3(0,1,0),vec3(0,0,-1),vec3(0,0,1),vec3(0,1,0),vec3(0,1,0),vec3(0,0,-1));
out vec3 vP,vN,vT,vB,vUV; out vec4 vL; out float vAO; flat out float vThin;
void main(){int n=int(aP.w+.5);vP=aP.xyz/64.+uOff;vP+=sway(vP+uCam,aL.w);vN=NN[n];vT=TT[n];vB=BB[n];vUV=vec3(UV[int(aA.w+.5)],aA.x);vL=vec4(aL.xyz,aA.z/255.);vAO=aA.y/255.;vThin=aL.w>0.||n==6?1.:0.;gl_Position=uVP*vec4(vP,1);}`,
  HEAD(Q) + ENV + SHADOW + SHADE + `
in vec3 vP,vN,vT,vB,vUV; in vec4 vL; in float vAO; flat in float vThin; uniform sampler2DArray uAlb,uNrm; uniform float uCut; out vec4 o;
void main(){float R=float(textureSize(uAlb,0).x);vec2 q=vUV.xy*R,e=floor(q+.5),dx=dFdx(vUV.xy),dy=dFdy(vUV.xy);q=e+clamp((q-e)/max(fwidth(q),1e-5),-.5,.5);vec3 k=vec3(q/R,vUV.z); // crisp texture pixels with smooth edges
 vec4 t=textureGrad(uAlb,k,dx,dy);if(uCut>.5&&t.a<.42)discard;vec4 m=textureGrad(uNrm,k,dx,dy);vec2 b=m.xy*2.-1.;
 vec3 N=normalize(vN*sqrt(max(.1,1.-dot(b,b)))+vT*b.x+vB*b.y);
 o=vec4(fog(shade(t.rgb,N,vN,vP,vL.w,vL.xyz,vAO,m.z,m.w,vThin*.8),vP),1);}`],
 depth: Q => [HEAD(Q) + `uniform vec3 uCam;uniform float uTime;` + CVS + WIND + `out vec3 vUV;void main(){vec3 p=aP.xyz/64.+uOff;p+=sway(p,aL.w);vUV=vec3(UV[int(aA.w+.5)],aA.x);gl_Position=uVP*vec4(p,1);gl_Position.z=max(gl_Position.z,-1.);}`,
  HEAD(Q) + `in vec3 vUV;uniform sampler2DArray uAlb;uniform float uCut;void main(){if(uCut>.5&&texture(uAlb,vUV).a<.42)discard;}`],
 body: Q => [HEAD(Q) + IVS + `out vec3 vP,vN;out vec4 vC,vL;void main(){vec4 q=vec4(aP,1);vP=vec3(dot(m0,q),dot(m1,q),dot(m2,q))+uOff;vN=vec3(dot(m0.xyz,aN),dot(m1.xyz,aN),dot(m2.xyz,aN));vC=aC;vL=aL;gl_Position=uVP*vec4(vP,1);}`,
  HEAD(Q) + ENV + SHADOW + SHADE + `in vec3 vP,vN;in vec4 vC,vL;out vec4 o;void main(){vec3 N=normalize(vN);float g=max(vC.a,0.);
  if(vC.a<0.){float e=pow(1.-abs(dot(N,normalize(-vP))),2.);if(h21(floor(gl_FragCoord.xy))>.55+e*.5+.35*sin(vP.y*6.+uTime*4.))discard;o=vec4(vec3(.004,.002,.012)+vec3(.16,.07,.34)*e,1);return;}
  o=vec4(fog(shade(vC.rgb,N,N,vP,vL.x,vL.yzw,1.,.6,g,0.),vP),1);}`],
 bodyDepth: Q => [HEAD(Q) + IVS + `void main(){vec4 q=vec4(aP,1);gl_Position=uVP*vec4(vec3(dot(m0,q),dot(m1,q),dot(m2,q))+uOff,1);}`, HEAD(Q) + `void main(){}`],
 line: Q => [HEAD(Q) + `uniform mat4 uVP;uniform vec3 uOff;void main(){int i=gl_VertexID,e=i/2,a=e/4,k=e&3;vec3 p;float s=float(i&1);vec2 q=vec2(k&1,k>>1);p=a==0?vec3(s,q):a==1?vec3(q.x,s,q.y):vec3(q,s);gl_Position=uVP*vec4((p-.5)*1.004+.5+uOff,1);}`, HEAD(Q) + `out vec4 o;uniform vec3 uCol;void main(){o=vec4(uCol,1);}`],
 sky: Q => [FULL(Q).replace('0,1);}', '1,1);}'), HEAD(Q) + ENV + `in vec2 uv;uniform mat4 uIVP;out vec4 o;
 void main(){vec4 q=uIVP*vec4(uv*2.-1.,1,1);vec3 d=normalize(q.xyz/q.w),c=sky(d);
  float s=dot(d,uSun);c+=uGlow*26.*smoothstep(.99935,.9997,s)*smoothstep(-.03,.01,d.y);
  if(uNight>.01&&d.y>0.){vec3 a=d*210.,i=floor(a),f=fract(a)-.5;float h=h21(i.xy+i.z*37.3);if(h>.9965)c+=uNight*vec3(.8,.9,1.2)*smoothstep(.32,.0,length(f))*(.5+.5*sin(uTime*2.+h*9e3))*1.1;
   vec3 m=normalize(vec3(-uSun.x,-uSun.y,uSun.z));vec3 X=normalize(cross(vec3(0,0,1),m)),Y=cross(m,X);vec2 k=vec2(dot(d,X),dot(d,Y))*17.;   // ringed moon
   if(dot(d,m)>0.){float r=length(k);vec2 e=mat2(.88,.47,-.47,.88)*k;float R=length(e*vec2(1,3.4));vec3 mo=mix(vec3(.55,.62,.95),vec3(1.,.86,.9),.5+.5*sin(e.y*9.+vn(e*5.)))*(.35+.65*smoothstep(-.8,.7,k.y+k.x*.4));
    float ring=smoothstep(1.35,1.42,R)*smoothstep(2.1,2.0,R)*(.5+.3*sin(R*34.));bool front=e.y<0.;
    c=mix(c,mo*1.5,uNight*smoothstep(1.,.96,r));if(r>1.||front)c=mix(c,vec3(.95,.8,1.)*1.1,ring*uNight*.8);}}
  if(d.y>.015){vec2 w=d.xz/d.y*170.+uCam.xz;float k=cloud(w)*smoothstep(.015,.16,d.y);float lit=1.-.6*cloud(w+uLight.xz*22.);
   vec3 cc=uHor*.55+uZen*.25+uLightC*(.13*lit+.16*pow(max(dot(d,uLight),0.),8.));c=mix(c,cc,k*.86);}
  o=vec4(c*mix(.04,1.,uEye),1);}`],
 water: Q => [HEAD(Q) + `uniform vec3 uCam;uniform float uTime;` + CVS + `out vec3 vP;out vec4 vL;flat out float vTop;void main(){vP=aP.xyz/64.+uOff;vTop=abs(aP.w-2.)<.5?1.:0.;vL=vec4(aL.xyz,aA.z/255.);gl_Position=uVP*vec4(vP,1);}`,
  HEAD(Q) + ENV + SHADOW + `
in vec3 vP;in vec4 vL;flat in float vTop;uniform sampler2D uScene,uDep;uniform mat4 uIVP,uVP;uniform vec2 uRes;uniform float uUnder;out vec4 o;
float wv(vec2 p){float t=uTime;return vn(p*.55+t*.32)*.55+vn(p*1.3-t*vec2(.5,.36))*.3+vn(p*3.1+t*vec2(.4,-.6))*.12;}
vec3 at(vec2 u,float z){vec4 q=uIVP*vec4(vec3(u,z)*2.-1.,1);return q.xyz/q.w;}
float caus(vec2 p){float t=uTime*.7;vec2 q=p+vec2(vn(p*1.1+t),vn(p*1.1-t+7.))*1.1;float a=1.-abs(vn(q*1.5+t*.5)*2.-1.);return pow(a,7.)*2.2;}
void main(){
 vec2 w=(vP+uCam).xz,u=gl_FragCoord.xy/uRes;float dist=length(vP);vec3 V=vP/dist,N=vec3(0,1,0);
 if(PLAIN==1){vec3 k=texture(uScene,u).rgb;if(uUnder<.5){float d=dot(uHor+uZen,vec3(.33))*.62+.02;k=mix(k,vec3(.05,.36,.42)*(d*vL.w*vL.w+vL.xyz*vL.xyz*.8+.01),.62);k=mix(k,sky(normalize(vec3(V.x,0.,V.z))),smoothstep(uFar*.55,uFar*.97,length(vP.xz)));}o=vec4(k,1);return;}
 if(vTop>.5){float e=.12,a=wv(w),k=.5/(1.+dist*.025);N=normalize(vec3((a-wv(w+vec2(e,0)))/e*k,1.,(a-wv(w+vec2(0,e)))/e*k));}
 vec2 r=u+N.xz*.045/(1.+dist*.06);float z=texture(uDep,r).r;vec3 B=at(r,z);if(length(B)<dist){r=u;z=texture(uDep,u).r;B=at(u,z);}
 vec3 c=texture(uScene,r).rgb;float th=length(B-vP);
 float sh=sunShadow(vP,vec3(0,1,0),1.);sh=sh<0.?smoothstep(.7,.95,vL.w):sh;sh*=1.-.72*cloud(w+uLight.xz/max(uLight.y,.15)*140.);
 if(uUnder>.5){o=vec4(c*1.05+uLightC*.01,1);return;}
 float dep=max(0.,vP.y-B.y);c*=1.+caus((B+uCam).xz)*sh*exp(-dep*.35)*clamp(uLight.y*2.,0.,1.)*smoothstep(.0,.25,dep);
 vec3 tr=exp(-th*vec3(.42,.13,.1));vec3 deep=(uZen*vec3(.12,.42,.42)+uHor*vec3(.03,.13,.13)+uLightC*vec3(.004,.022,.022)*(.3+.7*sh))*vL.w+vL.xyz*vL.xyz*vec3(.1,.2,.2);
 c=c*tr+deep*(1.-tr);
 float F=.02+.98*pow(1.-max(dot(-V,N),0.),5.);vec3 R=reflect(V,N);R.y=abs(R.y);vec3 rf=sky(R)*vL.w*vL.w;
#if Q==2
 float g=ign(gl_FragCoord.xy),t=.4+g*.5;
 for(int i=0;i<26;i++){vec3 p=vP+R*t;vec4 q=uVP*vec4(p,1);vec3 s=q.xyz/q.w*.5+.5;if(q.w<=0.||s.x<0.||s.x>1.||s.y<0.||s.y>1.)break;
  float d=texture(uDep,s.xy).r;if(d<s.z&&d<1.){vec3 h=at(s.xy,d);if(length(p)-length(h)<t*.25+.8){vec2 e=min(s.xy,1.-s.xy);rf=mix(rf,texture(uScene,s.xy).rgb,smoothstep(0.,.08,min(e.x,e.y)));}break;}t*=1.2;}
#endif
 c=mix(c,rf,F);vec3 H=normalize(uLight-V);c+=uLightC*sh*pow(max(dot(N,H),0.),420.)*7.*(.2+F);
 float foam=smoothstep(.22,.0,dep)*vTop*smoothstep(.35,.6,vn(w*3.+uTime*.5));c=mix(c,(uHor*.6+uLightC*.2*sh)*vL.w+vL.xyz*.3,foam*.5);
 float f=smoothstep(uFar*.55,uFar*.97,length(vP.xz));c=mix(c,sky(normalize(vec3(V.x,0.,V.z)))*mix(.04,1.,uEye),f);o=vec4(c,1);}`],
 beams: Q => [FULL(Q), HEAD(Q) + ENV + `in vec2 uv;uniform sampler2D uDep;uniform sampler2DArrayShadow uSh;uniform mat4 uSM[3],uIVP;uniform float uUnder;out vec4 o;
 float b4(ivec2 p){int x=p.x&3,y=p.y&3;int m[16]=int[](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(m[y*4+x])+.5)/16.;}
 void main(){vec4 q=uIVP*vec4(vec3(uv,texture(uDep,uv).r)*2.-1.,1);vec3 P=q.xyz/q.w;float D=length(P),m=min(D,uUnder>.5?26.:80.);vec3 d=P/D;const int n=Q==2?22:14;float st=m/float(n),t=st*b4(ivec2(gl_FragCoord.xy)),a=0.;
  for(int i=0;i<n;i++){vec3 p=d*t;float s=1.;for(int c=0;c<3;c++){vec3 k=(uSM[c]*vec4(p,1)).xyz*.5+.5;if(all(greaterThan(k.xy,vec2(.01)))&&all(lessThan(k.xy,vec2(.99)))){s=texture(uSh,vec4(k.xy,float(c),k.z-.0002));break;}}
   a+=s*exp(-max(p.y+uCam.y-34.,0.)*.035);t+=st;}
  float c=dot(d,uLight),g=.72,ph=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.2+.12;o=vec4(a*st*ph*(uUnder>.5?.05:.0036),D,0,1);}`],
 beamBlur: Q => [FULL(Q), HEAD(Q) + `in vec2 uv;uniform sampler2D uT;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy),z=textureSize(uT,0)-1;vec2 c=texelFetch(uT,min(p,z),0).rg;float s=0.,w=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 k=texelFetch(uT,clamp(p+ivec2(x,y),ivec2(0),z),0).rg;float a=exp(-abs(k.g-c.g)/(c.g*.12+.3))+1e-4;s+=k.r*a;w+=a;}o=vec4(s/w,c.g,0,1);}`],
 down: Q => [FULL(Q), HEAD(Q) + `in vec2 uv;uniform sampler2D uT;uniform vec2 uPx;uniform float uFirst;out vec4 o;void main(){vec3 c=vec3(0);float w=0.;for(int i=0;i<4;i++){vec3 s=min(texture(uT,uv+(vec2(i&1,i>>1)*2.-1.)*uPx).rgb,vec3(40));float k=uFirst>.5?1./(1.+max(s.r,max(s.g,s.b))):1.;c+=s*k;w+=k;}c/=w;if(uFirst>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.7,2.2,l);}o=vec4(c,1);}`],
 up: Q => [FULL(Q), HEAD(Q) + `in vec2 uv;uniform sampler2D uT;uniform vec2 uPx;out vec4 o;void main(){vec3 c=texture(uT,uv).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;c+=texture(uT,uv+d*uPx).rgb;c+=texture(uT,uv+(i<2?vec2(d.x,0):vec2(0,d.x))*uPx*1.4).rgb*2.;}o=vec4(c/16.,1);}`],
 final: Q => [FULL(Q), HEAD(Q) + `in vec2 uv;uniform sampler2D uT,uBloom,uBeam,uDep;uniform vec3 uLightC,uWat;uniform float uExp,uUnder,uHurt,uTime,uBeamOn;uniform mat4 uIVP;out vec4 o;
 vec3 aces(vec3 x){x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.);}
 void main(){vec2 u=uv;if(uUnder>.5)u+=vec2(sin(uv.y*18.+uTime*2.),cos(uv.x*16.+uTime*1.7))*.0022;vec3 c=texture(uT,u).rgb;
  if(uUnder>.5){vec4 q=uIVP*vec4(vec3(u,texture(uDep,u).r)*2.-1.,1);float d=length(q.xyz/q.w);c=mix(uWat,c,exp(-d*vec3(.14,.055,.05)));}
  if(uBeamOn>.5)c+=texture(uBeam,u).r*uLightC*(uUnder>.5?vec3(.4,.9,1.):vec3(1));
  if(PLAIN==1){c=mix(c*1.15,vec3(.24,.03,.22),uHurt*smoothstep(.15,.75,length(uv-.5)*1.3));o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1);return;}
  c+=texture(uBloom,uv).rgb*.075;vec2 v=uv-.5;c*=1.-dot(v,v)*.42;c=aces(c*uExp*.92);
  c=mix(c,vec3(.24,.03,.22),uHurt*smoothstep(.15,.75,length(v)*1.3));c=pow(c,vec3(1./2.2));o=vec4(c+(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/255.,1);}`],
};
})();
