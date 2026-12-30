// Ember Run: how everything is lit. One low sun, one evening sky that also lights the shade and shows in shiny things.
const RS = (() => {
  const V = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n';
  const SKY = `
uniform vec3 uSun,uEye;uniform float uT,uWarm;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.)*.27+vn(p*4.1+3.)*.15+vn(p*8.3)*.08;}
const vec3 SUNC=vec3(5.6,2.75,1.05);
// the evening sky for any direction. blur 1 gives the soft version that lights the shade
vec3 sky(vec3 d,float blur){float y=max(d.y,-.12),s=max(dot(d,uSun),0.);vec3 z=vec3(.10,.15,.36),m=vec3(.52,.30,.42),h=vec3(1.45,.66,.27);
 vec3 c=mix(h,m,smoothstep(-.02,.24,y));c=mix(c,z,smoothstep(.12,.75,y));float side=.5+.5*dot(normalize(d.xz+1e-4),normalize(uSun.xz));c*=mix(vec3(.5,.55,.8),vec3(1.12,1.02,.9),side);
 c+=vec3(1.5,.62,.2)*(pow(s,mix(26.,5.,blur))*.75+pow(s,5.)*.24);return d.y<0.?mix(c,vec3(.15,.095,.07),smoothstep(0.,-.12,d.y)*(.35+.65*blur)):c;}
vec3 fogc(vec3 d){return sky(normalize(vec3(d.x,max(d.y,.0)+.035,d.z)),.7);}
`;
  const SH = `
uniform sampler2DShadow uSh;uniform mat4 uSM;uniform float uShOn,uShT;
float shadow(vec3 p,vec3 n){if(uShOn<.5)return 1.;vec4 q=uSM*vec4(p+n*.07,1.);vec3 c=q.xyz*.5+.5;vec2 e=abs(q.xy);float f=1.-smoothstep(.86,.98,max(e.x,e.y));if(f<=0.||c.z>1.)return 1.;c.z-=.0007;float a=h1(gl_FragCoord.xy)*6.28,s=0.;
 for(int i=0;i<8;i++){float r=sqrt((float(i)+.5)/8.)*1.9*uShT,t=a+float(i)*2.4;s+=texture(uSh,vec3(c.xy+vec2(cos(t),sin(t))*r,c.z));}return mix(1.,s/8.,f);}
`;
  const LIT = SKY + SH + `
uniform float uFog,uSunK,uSkyK,uShineK;
float D(float nh,float a){float d=nh*nh*(a*a-1.)+1.;return a*a/(3.1416*d*d);}
// rough: 0 is wet or polished, 1 is dry dust. leaf: how much sun comes through from behind
vec3 lit(vec3 al,vec3 N,vec3 p,float rough,float metal,float ao,float leaf,float coat){vec3 V=normalize(uEye-p),H=normalize(V+uSun);float nl=dot(N,uSun),sh=(nl>0.||leaf>0.)?shadow(p,N):0.,nv=max(dot(N,V),.03),a=max(rough*rough,.03);
 vec3 f0=mix(vec3(.04),al,metal),F=f0+(1.-f0)*pow(1.-max(dot(H,V),0.),5.);float k=(rough+1.)*(rough+1.)/8.,g=1./((max(nl,.001)*(1.-k)+k)*(nv*(1.-k)+k)*4.);
 vec3 sun=SUNC*uSunK*sh,c=al*(1.-metal)*sun*max(nl,0.)*.36+sun*F*min(D(max(dot(N,H),0.),a)*g,30.)*max(nl,0.)*uShineK;
 c+=al*sun*leaf*(max(-nl,0.)*.45+pow(max(dot(-V,uSun),0.),5.)*1.3)*vec3(1.05,.95,.45);
 vec3 up=sky(normalize(N+vec3(0,.35,0)),1.);c+=al*(1.-metal)*up*.62*ao*uSkyK;vec3 R=reflect(-V,N),fr=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);c+=sky(R,rough)*fr*(1.-rough*.75)*ao*uShineK;
 if(coat>0.){float q=.04+.96*pow(1.-nv,5.);c=mix(c,c*(1.-q),coat)+coat*uShineK*(sky(R,.0)*q+sun*D(max(dot(N,H),0.),.05)*.012*max(nl,0.));}return c;}
vec3 haze(vec3 c,vec3 p){vec3 d=p-uEye;float l=length(d);d/=l;float f=1.-exp(-l*uFog*mix(1.,.45,clamp((p.y-3.)/26.,0.,1.)));return mix(c,fogc(d),f);}
`;
  const land = { v: V + `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aD;uniform mat4 uVP;out vec3 vP,vN;out vec4 vD;void main(){vP=aP;vN=aN;vD=aD;gl_Position=uVP*vec4(aP,1);}`,
    f: V + LIT + `in vec3 vP,vN;in vec4 vD;layout(location=0)out vec4 o;uniform float uFine;
void main(){float road=vD.x,wet=vD.y,rut=vD.z,dist=length(vP-uEye),near=smoothstep(60.,14.,dist)*uFine;vec3 N=normalize(vN);vec2 p=vP.xz;
 float big=fbm(p*.05),mid=vn(p*.7),sand=vn(p*5.),st=0.,hh=0.;vec2 grad=vec2(0);vec3 stone=vec3(0);
 // gravel: little stones scattered by noise, each with its own tilt and colour
 if(near>0.){for(int k=0;k<2;k++){float s=k==0?3.1:7.3;vec2 g=p*s,c=floor(g);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 q=c+vec2(i,j),r=vec2(h1(q+3.7),h1(q*1.3+9.1)),e=g-q-r;float w=h1(q+21.),rad=.18+.3*w,m=(1.-smoothstep(rad*.55,rad,length(e*vec2(1.,.8+.5*r.x))))*step(k==0?.72:.42,h1(q+5.5))*mix(.45,1.,road);if(m>st){st=m;grad=e/rad*m;stone=mix(vec3(.23,.19,.17),vec3(.5,.42,.36),r.y);hh=m;}}}st*=near*(1.-wet*.55);}
 vec3 dirt=mix(vec3(.30,.165,.085),vec3(.47,.29,.155),big*.6+mid*.4)*(.82+.36*sand);vec3 grass=mix(vec3(.13,.17,.045),vec3(.33,.27,.07),clamp(big*1.5-.2+mid*.3,0.,1.))*(.7+.6*sand);
 float gr=1.-road;gr=clamp(gr+(mid-.5)*.7*(1.-abs(road*2.-1.)),0.,1.);vec3 al=mix(dirt,grass,gr);al=mix(al,vec3(.25,.215,.2)*(.75+.5*mid),smoothstep(.72,.55,N.y));
 al=mix(al,al*vec3(.38,.34,.33),wet*(.6+.4*(1.-gr)));al*=1.-.25*rut;al=mix(al,stone,st*.85);
 float puddle=smoothstep(.45,.9,wet*(1.-gr))*smoothstep(.35,.7,rut+mid*.45);float ro=mix(.96,.42,wet*(1.-gr*.6));ro=mix(ro,.07,puddle*.9);ro=mix(ro,.72-.3*wet,st);
 float b1=vn(p*9.),bx=vn(p*9.+vec2(.4,0)),bz=vn(p*9.+vec2(0,.4));N=normalize(N+(vec3(b1-bx,0,b1-bz)*.55+vec3(grad.x,0,grad.y)*.8*st)*near*(1.-puddle));
 o=vec4(haze(lit(al,N,vP,ro,0.,1.-rut*.35-st*.05,gr*.12,0.),vP),1);}` };
  // things there are many of: trees, stones, grass
  const many = d => V + `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;layout(location=3)in vec4 iP;layout(location=4)in vec4 iC;uniform mat4 uVP;uniform float uTm;out vec3 vP,vN,vC;out vec2 vU;out float vH;
void main(){float c=cos(iC.w),s=sin(iC.w);vec3 q=aP*iP.w;q.xz=mat2(c,s,-s,c)*q.xz;vH=aP.y;float w=max(aP.y-1.,0.)*.006*iP.w;q.x+=sin(uTm*1.3+iP.x*.3+aP.y)*w;q.z+=cos(uTm*1.1+iP.z*.3+aP.x*2.)*w;vec3 n=aN;n.xz=mat2(c,s,-s,c)*n.xz;vP=q+iP.xyz;vN=n;vC=iC.rgb;vU=aU;gl_Position=uVP*vec4(vP,1);}`;
  const tree = { v: many(), f: V + LIT + `in vec3 vP,vN,vC;in vec2 vU;in float vH;layout(location=0)out vec4 o;uniform int uKind;
void main(){vec3 N=normalize(vN),al=vC;float ro=.95,leaf=0.,ao=1.;
 if(uKind==1){vec2 q=vU*2.-1.;float a=atan(q.y,q.x),r=length(q),e=.62+.3*sin(a*5.+vP.x)+.12*sin(a*11.+vP.z*2.);if(r>e)discard;al*=.75+.5*vn(vP.xz*3.);al*=mix(1.,.7,step(abs(q.x),.07));leaf=.95;ro=.7;ao=.55+.45*smoothstep(3.,7.5,vH);if(!gl_FrontFacing)N=-N;}
 else if(uKind==0){float b=vn(vec2(atan(vN.z,vN.x)*4.,vH*1.4))*.6+vn(vec2(atan(vN.z,vN.x)*11.,vH*4.))*.4;al*=.55+.8*b;N=normalize(N+vec3(b-.5,0,.5-b)*.6);ao=.5+.5*smoothstep(0.,1.6,vH);}
 else if(uKind==3){al*=.5+.9*vU.y;leaf=.8;N=normalize(vec3(0,1,0)+N*.25);ao=.35+.65*vU.y;}
 else{al*=.75+.5*fbm(vP.xz*2.+vP.y);ro=.85;ao=.6+.4*smoothstep(-.3,.6,N.y);}
 o=vec4(haze(lit(al,N,vP,ro,0.,ao,leaf,0.),vP),1);}` };
  const treeS = { v: many(), f: V + `in vec2 vU;in vec3 vP;uniform int uKind;void main(){if(uKind==1){vec2 q=vU*2.-1.;float a=atan(q.y,q.x);if(length(q)>.62+.3*sin(a*5.+vP.x)+.12*sin(a*11.+vP.z*2.))discard;}}` };
  const obj = { v: V + `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;uniform mat4 uVP,uM;uniform vec4 uDn[6];out vec3 vP,vN,vL;out vec4 vC;void main(){vec3 p=aP,n=aN;for(int i=0;i<6;i++){vec4 d=uDn[i];if(d.w<=0.)continue;vec3 e=aP-d.xyz;float k=exp(-dot(e,e)*2.4)*d.w,w=sin(aP.x*17.+aP.z*13.)*sin(aP.y*19.+aP.z*11.);p-=normalize(d.xyz)*k*(1.+.35*w);n+=vec3(w,cos(aP.y*23.),sin(aP.x*21.))*k*1.6;}vec4 q=uM*vec4(p,1);vP=q.xyz;vN=mat3(uM)*normalize(n);vC=aC;vL=aP;gl_Position=uVP*q;}`,
    f: V + LIT + `in vec3 vP,vN,vL;in vec4 vC;layout(location=0)out vec4 o;uniform vec3 uPaint,uPaint2;uniform float uDirt,uGlow;
// material in alpha: 0 paint, 1 trim colour, 2 rubber, 3 glass, 4 metal, 5 lamp, 6 cloth or skin, 7 tail lamp
void main(){int m=int(vC.a*10.+.5);vec3 N=normalize(vN),al=vC.rgb;if(dot(N,uEye-vP)<0.)N=-N;float ro=.6,me=0.,co=0.;if(m==0){al=uPaint*(.9+.2*vC.r);ro=.38;co=1.;}else if(m==1){al=uPaint2;ro=.4;co=.8;}else if(m==2){ro=.92;}else if(m==3){ro=.06;co=1.;}else if(m==4){ro=.34;me=.9;}
 if(m==5){o=vec4(vec3(3.4,2.5,1.3)*(1.+uGlow*.0),1);return;}if(m==7){o=vec4(vec3(1.1,.06,.03)*(.5+uGlow*4.),1);return;}
 float d=m==6?0.:uDirt*smoothstep(.75,-.25,vL.y+fbm(vL.xz*3.+vL.y*2.)*.7-.25)*(.45+.55*vn(vL.xy*9.+vL.z*7.));d+=uDirt*.12*max(N.y,0.);d=clamp(d,0.,.95);al=mix(al,vec3(.34,.21,.125),d);ro=mix(ro,.97,d);co*=1.-d;me*=1.-d;
 o=vec4(haze(lit(al,N,vP,ro,me,.62+.38*smoothstep(-.9,.4,N.y),0.,co),vP),1);}` };
  const dep = { v: V + `layout(location=0)in vec3 aP;uniform mat4 uVP,uM;void main(){gl_Position=uVP*uM*vec4(aP,1);}`, f: V + `void main(){}` };
  const full = V + `out vec2 vU;void main(){vU=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(vU*2.-1.,.99999,1);}`;
  const back = { v: full, f: V + SKY + `in vec2 vU;uniform mat4 uIV;layout(location=0)out vec4 o;void main(){vec4 q=uIV*vec4(vU*2.-1.,1,1);vec3 d=normalize(q.xyz/q.w-uEye),c=sky(d,0.);
 if(d.y>.015){vec2 p=d.xz/(d.y+.09);float n=fbm(p*.7+uT*.004),m=fbm(p*.7+uSun.xz*.14+uT*.004),a=smoothstep(.5,.78,n)*smoothstep(.015,.16,d.y);vec3 k=mix(vec3(.42,.26,.42),vec3(2.1,.95,.5),clamp(.45+(n-m)*3.,0.,1.));c=mix(c,k*mix(.65,1.15,pow(max(dot(d,uSun),0.),2.)),a*.8);}
 float s=dot(d,uSun);c+=vec3(34.,17.,6.)*smoothstep(.99955,.99975,s);o=vec4(c,1);}` };
  const water = { v: V + `layout(location=0)in vec2 aP;uniform mat4 uVP;out vec3 vP;void main(){vP=vec3(aP.x,0.,aP.y);gl_Position=uVP*vec4(vP,1);}`,
    f: V + LIT + `in vec3 vP;layout(location=0)out vec4 o;uniform sampler2D uCol,uDep;uniform vec2 uRes;uniform mat4 uIV;uniform float uRef;uniform vec4 uWk[8];
vec3 at(vec2 u){vec4 q=uIV*vec4(vec3(u,texture(uDep,u).r)*2.-1.,1);return q.xyz/q.w;}
void main(){vec2 p=vP.xz,fl=vec2(.12,1.)*uT*.9;float e=.12,a=fbm(p*.9-fl)+.35*vn(p*4.-fl*2.6);float ax=fbm((p+vec2(e,0))*.9-fl)+.35*vn((p+vec2(e,0))*4.-fl*2.6),az=fbm((p+vec2(0,e))*.9-fl)+.35*vn((p+vec2(0,e))*4.-fl*2.6);vec2 g=vec2(a-ax,a-az)/e*.11/(1.+length(uEye-vP)*.045);float foam=0.;
 for(int i=0;i<8;i++){if(uWk[i].w<=0.)continue;vec2 d=p-uWk[i].xy;float l=length(d);float w=uWk[i].w*exp(-l*.55);g+=d/max(l,.1)*sin(l*5.-uT*13.)*w*.32;foam+=uWk[i].w*exp(-l*1.5)*.7*smoothstep(.5,.8,vn(p*7.+uT*3.));}
 vec3 N=normalize(vec3(g.x,1.,g.y)),V=normalize(uEye-vP);vec2 u=gl_FragCoord.xy/uRes;vec3 bed=at(u);float dp=max(-bed.y,0.);
 // bend the light: look up the river bed a little to the side, unless something stands in front
 vec2 u2=clamp(u+N.xz*vec2(1.,-1.)*min(dp,1.4)*.075/(1.+length(uEye-vP)*.02)*uRef,.001,.999);vec3 b2=at(u2);if(b2.y>0.05){u2=u;b2=bed;}dp=max(-b2.y,0.);vec3 c=texture(uCol,u2).rgb;c*=exp(-dp*vec3(1.15,.62,.55)*.8);c+=vec3(.05,.075,.06)*(1.-exp(-dp*1.1));
 float caus=pow(1.-abs(sin(vn(b2.xz*2.3+uT*.6)*6.28)),6.);c+=c*caus*1.4*exp(-dp*1.4)*shadow(vP,vec3(0,1,0));
 float fr=.02+.98*pow(1.-max(dot(N,V),0.),5.);vec3 R=reflect(-V,N);R.y=abs(R.y);c=mix(c,sky(R,.05),fr);c+=SUNC*pow(max(dot(R,uSun),0.),420.)*6.*shadow(vP,vec3(0,1,0))*uShineK;foam+=smoothstep(.1,.01,dp)*.4*vn(p*6.-fl*2.);c=mix(c,vec3(.8,.62,.5),clamp(foam,0.,.6));o=vec4(haze(c,vP),1);}` };
  const dust = { v: V + SKY + `uniform sampler2DShadow uSh;uniform mat4 uSM;uniform float uShOn;layout(location=0)in vec4 iP;layout(location=1)in vec4 iK;uniform mat4 uVP;uniform vec3 uR,uU;out vec2 vU;out vec4 vC;out float vS;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float a=iK.z,c=cos(a),s=sin(a);vU=q;vec2 r=mat2(c,s,-s,c)*q;vec3 p=iP.xyz+(uR*r.x+uU*r.y)*iP.w;vec3 d=normalize(iP.xyz-uEye);
 float sh=1.;if(uShOn>.5){vec4 z=uSM*vec4(iP.xyz,1.);if(max(abs(z.x),abs(z.y))<.95)sh=texture(uSh,vec3(z.xy*.5+.5,z.z*.5+.499));}float f=pow(max(dot(d,uSun),0.),4.);vec3 base=iK.y>.5?vec3(.75,.7,.68):vec3(.55,.36,.22);vC=vec4(base*(sky(vec3(0,1,0),1.)*.9+SUNC*sh*(.10+.34*f)),iK.x);vS=length(iP.xyz-uEye);gl_Position=uVP*vec4(p,1);}`,
    f: V + `in vec2 vU;in vec4 vC;in float vS;uniform sampler2D uDep;uniform vec2 uRes;uniform vec2 uNF;layout(location=0)out vec4 o;void main(){float r=dot(vU,vU);if(r>1.)discard;float z=texture(uDep,gl_FragCoord.xy/uRes).r*2.-1.,d=2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));float a=vC.a*pow(1.-r,1.5)*clamp((d-vS)*.9,0.,1.)*clamp((vS-.9)*.6,0.,1.);o=vec4(vC.rgb*a,a);}` };
  // the last step: sunbeams in the dust, speed blur, glow and the final colours
  const post = { v: full, f: V + SKY + SH + `in vec2 vU;layout(location=0)out vec4 o;uniform sampler2D uCol,uDep,uBl;uniform mat4 uIV,uPV;uniform vec2 uRes;uniform float uBlur,uBeam,uBloom,uBright,uCon,uSat,uVig,uGrain,uWt,uExp;uniform vec3 uCar;uniform int uN;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){float z=texture(uDep,vU).r;vec4 q=uIV*vec4(vec3(vU,z)*2.-1.,1);vec3 p=q.xyz/q.w;vec3 c;
 if(uBlur>0.){vec4 b=uPV*vec4(p,1);vec2 v=(vU-(b.xy/b.w*.5+.5))*uBlur;float l=length(v);v*=min(1.,.055/max(l,1e-5));v*=smoothstep(2.,5.5,length(p-uCar));float j=h1(gl_FragCoord.xy+fract(uT)*61.);vec3 s=vec3(0);for(int i=0;i<uN;i++)s+=min(texture(uCol,clamp(vU-v*((float(i)+j)/float(uN)-.5),.001,.999)).rgb,vec3(12.));c=s/float(uN);}else c=texture(uCol,vU).rgb;
 if(uBeam>0.){vec3 d=p-uEye;float l=min(length(d),70.);d=normalize(d);float s=0.,j=h1(gl_FragCoord.xy+7.+fract(uT)*37.);for(int i=0;i<12;i++){vec3 w=uEye+d*l*(float(i)+j)/12.;vec4 k=uSM*vec4(w,1.);float in1=max(abs(k.x),abs(k.y))<.97?texture(uSh,vec3(k.xy*.5+.5,k.z*.5+.4995)):1.;s+=in1*exp(-max(w.y-2.,0.)*.09)*(.55+.9*vn(w.xz*.18+w.y*.2+uT*.12));}float f=.12+1.2*pow(max(dot(d,uSun),0.),5.);c+=vec3(1.,.5,.2)*s/12.*l*.0068*f*uBeam;}
 c+=texture(uBl,vU).rgb*uBloom;c*=uExp*uBright;c=aces(c);float L=dot(c,vec3(.25,.65,.1));
 // the cinema part: cool the shadows a touch, warm the lights, gentle curve
 c=mix(vec3(L),c,uSat);c+=mix(vec3(-.006,.0,.022),vec3(.022,.006,-.018),smoothstep(.1,.75,L))*(1.+uWt);c=mix(c,c*c*(3.-2.*c),.22+uCon);vec2 e=vU-.5;c*=1.-dot(e,e)*uVig;c+=(h1(gl_FragCoord.xy+fract(uT)*91.)-.5)*(.008+uGrain);o=vec4(pow(max(c,0.),vec3(1./2.2)),1);}` };
  const glow = { v: full, f: V + `in vec2 vU;layout(location=0)out vec4 o;uniform sampler2D uCol;uniform vec2 uD;uniform float uCut;void main(){vec3 s=vec3(0);float w=0.;for(int i=-5;i<=5;i++){float k=exp(-float(i*i)/11.);vec3 c=min(texture(uCol,vU+uD*float(i)).rgb,vec3(20.));if(uCut>0.)c*=smoothstep(uCut,uCut*2.4,max(c.r,max(c.g,c.b)));s+=c*k;w+=k;}o=vec4(s/w,1);}` };
  return { land, tree, treeS, obj, dep, back, water, dust, post, glow };
})();
