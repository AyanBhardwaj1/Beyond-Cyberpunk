"""Soft light for the ward, baked by a small C ray tracer over the collision boxes (compiled at run time into the temp folder).

Light arrives straight and after two bounces; city_light_check.py compares it with cases that have an exact answer.
Two kinds of light are kept apart. Sky and moon go into one layer. Lamp light is kept per block: every chart or point stores
its strongest blocks in slots, so the game can multiply each slot by that block's power and drain a block, bounce included.
"""
import ctypes as C, numpy as np, os, subprocess, tempfile, hashlib
SRC = r'''
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <pthread.h>
typedef float F; typedef struct {F lo[3],hi[3];int a,n,x;} Node; typedef unsigned int U;
static F*Of,*Dd;static int*Bf;static const F*BX;static int NB;static int*ord;static Node*nd;static int nn;static F*bb;
static inline U rn(U*s){U x=*s;x^=x<<13;x^=x>>17;x^=x<<5;return *s=x;} static inline F rf(U*s){return (rn(s)>>8)*(1.f/16777216.f);}
static int cmpax;static int cmp(const void*a,const void*b){F x=bb[*(int*)a*6+cmpax]+bb[*(int*)a*6+3+cmpax],y=bb[*(int*)b*6+cmpax]+bb[*(int*)b*6+3+cmpax];return x<y?-1:x>y;}
static int mk(int a,int n){int id=nn++;Node*q=nd+id;for(int k=0;k<3;k++){q->lo[k]=1e9;q->hi[k]=-1e9;}for(int i=a;i<a+n;i++)for(int k=0;k<3;k++){F l=bb[ord[i]*6+k],h=bb[ord[i]*6+3+k];if(l<q->lo[k])q->lo[k]=l;if(h>q->hi[k])q->hi[k]=h;}
 if(n<=2){q->a=a;q->n=n;return id;}int ax=0,cut=n/2;F best=1e30f;F*ar=malloc(n*4);
 for(int k=0;k<3;k++){cmpax=k;qsort(ord+a,n,sizeof(int),cmp);for(int side=0;side<2;side++){F l[3]={1e9,1e9,1e9},h[3]={-1e9,-1e9,-1e9};for(int j=0;j<n;j++){int i=side?j:n-1-j;const F*e=bb+ord[a+i]*6;if(side&&j){F x=h[0]-l[0],y=h[1]-l[1],z=h[2]-l[2],c=(x*y+y*z+z*x)*j+ar[j]*(n-j);if(c<best){best=c;ax=k;cut=j;}}for(int m=0;m<3;m++){if(e[m]<l[m])l[m]=e[m];if(e[3+m]>h[m])h[m]=e[3+m];}if(!side){F x=h[0]-l[0],y=h[1]-l[1],z=h[2]-l[2];ar[i]=x*y+y*z+z*x;}}}}
 free(ar);cmpax=ax;qsort(ord+a,n,sizeof(int),cmp);q->n=0;q->x=ax;mk(a,cut);int r=mk(a+cut,n-cut);nd[id].a=r;return id;}
/* boxes: cx cy cz hx hy hz cos sin */
void scene(const F*b,int n){Of=0;BX=b;NB=n;ord=malloc(n*4);nd=malloc(sizeof(Node)*2*n+64);bb=malloc(n*24);nn=0;for(int i=0;i<n;i++){const F*q=b+i*8;F ex=fabsf(q[6])*q[3]+fabsf(q[7])*q[5],ez=fabsf(q[7])*q[3]+fabsf(q[6])*q[5];F e[3]={ex,q[4],ez};ord[i]=i;for(int k=0;k<3;k++){bb[i*6+k]=q[k]-e[k];bb[i*6+3+k]=q[k]+e[k];}}mk(0,n);}
static inline int rb(const F*o,const F*d,const F*b,F*tb,int*face){F wx=o[0]-b[0],wz=o[2]-b[2];F O[3]={wx*b[6]-wz*b[7],o[1]-b[1],wx*b[7]+wz*b[6]},D[3]={d[0]*b[6]-d[2]*b[7],d[1],d[0]*b[7]+d[2]*b[6]};F t0=-1e9,t1=1e9;int f=0;
 for(int i=0;i<3;i++){F iv=1.f/(fabsf(D[i])<1e-9f?1e-9f:D[i]);F a=(-b[3+i]-O[i])*iv,c=(b[3+i]-O[i])*iv;int s=1;if(a>c){F t=a;a=c;c=t;s=0;}if(a>t0){t0=a;f=i*2+s;}if(c<t1)t1=c;}if(t0>t1||t0<1e-3f||t0>=*tb)return 0;*tb=t0;*face=f;return 1;}
static int trace(const F*o,const F*d,F tmax,int any,F*th,int*fh){F iv[3];for(int k=0;k<3;k++)iv[k]=1.f/(fabsf(d[k])<1e-9f?1e-9f:d[k]);int st[64],sp=0,best=-1;F t=tmax;st[sp++]=0;
 while(sp){int id=st[--sp];Node*q=nd+id;F a=0,b=t;for(int k=0;k<3;k++){F x=(q->lo[k]-o[k])*iv[k],y=(q->hi[k]-o[k])*iv[k];if(x>y){F z=x;x=y;y=z;}if(x>a)a=x;if(y<b)b=y;}if(a>b)continue;
  if(q->n){for(int i=q->a;i<q->a+q->n;i++){int f;if(rb(o,d,BX+ord[i]*8,&t,&f)){best=ord[i];if(fh)*fh=f;if(any)return best;}}}else if(d[q->x]>0){st[sp++]=q->a;st[sp++]=id+1;}else{st[sp++]=id+1;st[sp++]=q->a;}}
 if(th)*th=t;return best;}
static const F*within(const F*p){int st[64],sp=0;st[sp++]=0;while(sp){int id=st[--sp];Node*q=nd+id;if(p[0]<q->lo[0]||p[0]>q->hi[0]||p[1]<q->lo[1]||p[1]>q->hi[1]||p[2]<q->lo[2]||p[2]>q->hi[2])continue;if(q->n){for(int i=q->a;i<q->a+q->n;i++){const F*b=BX+ord[i]*8;F wx=p[0]-b[0],wz=p[2]-b[2];if(fabsf(wx*b[6]-wz*b[7])<b[3]&&fabsf(p[1]-b[1])<b[4]&&fabsf(wx*b[7]+wz*b[6])<b[5])return b;}}else{st[sp++]=id+1;st[sp++]=q->a;}}return 0;}
#define inside(p) (within(p)!=0)
/* lamps: p3 color3 r gain n3 size3 cos sin block kind(1 board, shines forward; +2 sign, also lays a soft halo on the wall it hangs on) : 18 floats */
#define LW 18
#define HALO .7f
static const F*LP;static int NL;static int lg[64][64];static int*ln;static F MD[3],MC[3];
void lights(const F*l,int n,const F*md,const F*mc){LP=l;NL=n;ln=malloc(n*4+4);memset(lg,-1,sizeof lg);for(int i=0;i<n;i++){int x=(int)floorf((l[i*LW]+256)/8),z=(int)floorf((l[i*LW+2]+256)/8);x=x<0?0:x>63?63:x;z=z<0?0:z>63?63:z;ln[i]=lg[x][z];lg[x][z]=i;}for(int k=0;k<3;k++){MD[k]=md[k];MC[k]=mc[k];}}
static void sky(const F*d,F*c){F h=d[1]<0?0:d[1];F g=powf(1-h,5);c[0]=.020f+.060f*g;c[1]=.052f+.064f*g;c[2]=.085f+.062f*g;}
/* charts: p0(3) u(3) v(3) n(3) U V w h off(int) emis(3) block albedo(3) : 24 floats. texel k of a chart is at ((i+.5)/w*U, (j+.5)/h*V) */
#define CW 24
#define SL 6
static const F*CH;static int NC;static const int*FF;static const int*FN;static F*Dr;static int*Bs;static F*Sk;static F*Dv;static F*Ms;static F*Ot;static int*Ob;static unsigned char*Va;static int SPP;
static int slot(int*bs,int n,int b){for(int i=0;i<n;i++){if(bs[i]==b)return i;if(bs[i]<0){bs[i]=b;return i;}}return -1;}
static inline F lampAt(const F*l,const F*p,const F*n,U*s,int ns,F*dir){F r=l[6];int sign=l[17]>1.5f,board=((int)l[17])&1;F dx=l[0]-p[0],dy=l[1]-p[1],dz=l[2]-p[2];F q0=dx*dx+dy*dy+dz*dz;if(q0>r*r)return 0;if(n&&dx*n[0]+dy*n[1]+dz*n[2]<-1.6f)return 0;F e=0;int hit=0,all=0;dir[0]=dir[1]=dir[2]=0;
 for(int i=0;i<ns;i++){if(i==4&&ns<=5&&hit&&hit<all)ns=12;F a=(rf(s)*2-1)*l[11],b=(rf(s)*2-1)*l[12],c=(rf(s)*2-1)*l[13];F q[3]={dx+a*l[14]+c*l[15],dy+b,dz-a*l[15]+c*l[14]};F d2=q[0]*q[0]+q[1]*q[1]+q[2]*q[2],d=sqrtf(d2)+1e-6f;F v[3]={q[0]/d,q[1]/d,q[2]/d};F nl=n?v[0]*n[0]+v[1]*n[1]+v[2]*n[2]:1;if(nl<=0)continue;F w=1-d2*d2/(r*r*r*r);if(w<=0)continue;F k=1;if(board)k=fmaxf(0,.25f-.75f*(v[0]*l[8]+v[1]*l[9]+v[2]*l[10]));k*=nl/(d2+.6f);if(sign)k=fmaxf(k,HALO*(nl+.4f)/(1.4f*(d2+4)));if(k<=0)continue;
  F o[3]={p[0],p[1],p[2]};all++;if(trace(o,v,d-.06f,1,0,0)>=0)continue;hit++;F g=k*w*w*l[7]*.31831f;e+=g;for(int m=0;m<3;m++)dir[m]+=g*v[m];}
 for(int m=0;m<3;m++)dir[m]/=ns;return e/ns;}
static void basis(const F*n,F*a,F*b){F s=n[2]>=0?1:-1,q=-1/(s+n[2]),r=n[0]*n[1]*q;a[0]=1+s*n[0]*n[0]*q;a[1]=s*r;a[2]=-s*n[0];b[0]=r;b[1]=s+n[1]*n[1]*q;b[2]=-n[1];}
typedef struct{int next,total,mode;pthread_mutex_t m;}Job;static Job J;static int pull(int k){pthread_mutex_lock(&J.m);int i=J.next;J.next+=k;pthread_mutex_unlock(&J.m);return i;}
static void moon(const F*p,const F*n,U*s,F*o){int h=0;for(int i=0;i<8;i++){F d[3];F l=0;for(int k=0;k<3;k++){d[k]=MD[k]+(rf(s)-.5f)*.05f;l+=d[k]*d[k];}l=1/sqrtf(l);for(int k=0;k<3;k++)d[k]*=l;if(n&&d[0]*n[0]+d[1]*n[1]+d[2]*n[2]<=0)continue;h+=trace(p,d,400,1,0,0)<0;}*o=h/8.f;}
static void directC(int ci){const F*c=CH+ci*CW;int w=c[14],h=c[15],off=((const int*)c)[16];int*bs=Bs+ci*SL;U s=ci*7919u+17;F ctr[3],R=.5f*sqrtf(c[12]*c[12]+c[13]*c[13]);for(int k=0;k<3;k++)ctr[k]=c[k]+c[3+k]*c[12]*.5f+c[6+k]*c[13]*.5f;
 static __thread int li[4096];int n=0;for(int i=0;i<NL&&n<4096;i++){const F*l=LP+i*LW;F q=0,o=0;for(int k=0;k<3;k++){F d=l[k]-ctr[k];q+=d*d;o+=d*c[9+k];}if(sqrtf(q)<R+l[6]&&o>-1.6f)li[n++]=i;}
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){int t=off+j*w+i;F p[3];int in=1;static const F jt[5][2]={{.5f,.5f},{.15f,.15f},{.85f,.15f},{.15f,.85f},{.85f,.85f}};for(int q=0;q<5&&in;q++){F u=(i+jt[q][0])/w*c[12],v=(j+jt[q][1])/h*c[13];for(int k=0;k<3;k++)p[k]=c[k]+c[3+k]*u+c[6+k]*v+c[9+k]*.05f;in=inside(p);}Va[t]=!in;if(in)continue;s=s*1664525u+t*2654435761u+1;if(!s)s=1;
  for(int q=0;q<n;q++){const F*l=LP+li[q]*LW;F d[3];F e=lampAt(l,p,c+9,&s,4,d);if(e<=1e-6f)continue;int k=slot(bs,SL,(int)l[16]);if(k<0)continue;for(int m=0;m<3;m++)Dr[(t*SL+k)*3+m]+=e*l[3+m];for(int m=0;m<3;m++)Dv[t*3+m]+=d[m];}
  moon(p,c+9,&s,Ms+t);F ta[3],tb[3];basis(c+9,ta,tb);F a[3]={0,0,0};int N=SPP;F r0=rf(&s),r1=rf(&s);for(int q=0;q<N;q++){F x=fmodf((q+.5f)/N+r0,1),y=fmodf(q*.618034f+r1,1),r=sqrtf(x),f=6.283185f*y,z=sqrtf(1-x);F dd[3];for(int m=0;m<3;m++)dd[m]=(ta[m]*cosf(f)+tb[m]*sinf(f))*r+c[9+m]*z;if(dd[1]<-.02f)continue;if(trace(p,dd,260,1,0,0)<0){F k[3];sky(dd,k);for(int m=0;m<3;m++)a[m]+=k[m];}}for(int m=0;m<3;m++)Sk[t*3+m]=a[m]/N;}}
/* light leaving the surface that a ray hits: sky part into sk, lamp parts into slots */
static int look(const F*p,const F*d,F*sk,F*lc,int*lb,F wt,F*dv,const F*nrm){F t;int f;int b=trace(p,d,260,0,&t,&f);if(b<0)return 0;int fi=FF[b*6+f],fn=FN[b*6+f];if(fi<0){return 1;}F q[3]={p[0]+d[0]*t,p[1]+d[1]*t,p[2]+d[2]*t};
 for(int i=fi;i<fi+fn;i++){const F*c=CH+i*CW;F u=0,v=0;for(int k=0;k<3;k++){u+=(q[k]-c[k])*c[3+k];v+=(q[k]-c[k])*c[6+k];}if(u<0||v<0||u>=c[12]||v>=c[13])continue;int w=c[14],h=c[15];int x=u/c[12]*w,y=v/c[13]*h;int o=((const int*)c)[16]+y*w+x;const F*al=c+21;F nm=MD[0]*c[9]+MD[1]*c[10]+MD[2]*c[11];if(nm<0)nm=0;
  const F*sky0=Of?Of+o*12:Sk+o*3,*E=Of?sky0+3:Dr+o*SL*3;const int*bs=Of?Bf+i*3:Bs+i*SL,ns=Of?3:SL;
  for(int m=0;m<3;m++)sk[m]+=wt*al[m]*(sky0[m]+MC[m]*nm*Ms[o]*.31831f);for(int k=0;k<ns&&bs[k]>=0;k++){const F*e=E+k*3;F g=e[0]+e[1]+e[2];if(g<1e-5f)continue;int z=slot(lb,12,bs[k]);if(z<0)continue;for(int m=0;m<3;m++)lc[z*3+m]+=wt*al[m]*e[m];if(dv)for(int m=0;m<3;m++)dv[m]+=wt*al[m]*g*.33f*d[m];}
  if(c[17]>0){int z=slot(lb,12,(int)c[20]);if(z>=0){for(int m=0;m<3;m++)lc[z*3+m]+=wt*c[17+m];if(dv)for(int m=0;m<3;m++)dv[m]+=wt*c[17]*.6f*d[m];}}break;}return 1;}
static void bounceC(int ci){const F*c=CH+ci*CW;int w=c[14],h=c[15],off=((const int*)c)[16];U s=ci*104729u+91;F tot[12];int cb[12];for(int i=0;i<12;i++){tot[i]=0;cb[i]=-1;}int nt=w*h;F*tmp=calloc(nt*12*3,4);F*sb=calloc(nt*3,4);F ta[3],tb[3];basis(c+9,ta,tb);
 for(int k=0;k<SL;k++)if(Bs[ci*SL+k]>=0)slot(cb,12,Bs[ci*SL+k]);
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){int o=j*w+i,t=off+o;if(!Va[t])continue;if(!Of)for(int m=0;m<3;m++)Dd[t*3+m]=Dv[t*3+m];else for(int m=0;m<3;m++)Dv[t*3+m]=Dd[t*3+m];F p[3];for(int k=0;k<3;k++)p[k]=c[k]+c[3+k]*(i+.5f)/w*c[12]+c[6+k]*(j+.5f)/h*c[13]+c[9+k]*.05f;if(inside(p))for(int k=0;k<3;k++)p[k]+=c[9+k]*.1f;s=s*1664525u+t*2654435761u+1;if(!s)s=1;int N=SPP;F r0=rf(&s),r1=rf(&s);
  for(int q=0;q<N;q++){F x=fmodf((q+.5f)/N+r0,1),y=fmodf(q*.618034f+r1,1),r=sqrtf(x),f=6.283185f*y,z=sqrtf(1-x);F dd[3];for(int m=0;m<3;m++)dd[m]=(ta[m]*cosf(f)+tb[m]*sinf(f))*r+c[9+m]*z;look(p,dd,sb+o*3,tmp+o*36,cb,1.f/N,Dv+t*3,c+9);}}
 for(int o=0;o<nt;o++)for(int k=0;k<SL&&Bs[ci*SL+k]>=0;k++)for(int m=0;m<3;m++)tmp[(o*12+k)*3+m]+=Dr[((off+o)*SL+k)*3+m];
 for(int o=0;o<nt;o++)for(int k=0;k<12;k++){F e=tmp[(o*12+k)*3]+tmp[(o*12+k)*3+1]+tmp[(o*12+k)*3+2];tot[k]+=e+4*e*e;}
 for(int z=0;z<3;z++){int b=-1;F m=1e-5f;for(int k=0;k<12;k++)if(cb[k]>=0&&tot[k]>m){m=tot[k];b=k;}Ob[ci*3+z]=b<0?-1:cb[b];if(b<0){for(int o=0;o<nt;o++)for(int q=0;q<3;q++)Ot[((off+o)*4+1+z)*3+q]=0;continue;}tot[b]=-1;for(int o=0;o<nt;o++)for(int q=0;q<3;q++)Ot[((off+o)*4+1+z)*3+q]=tmp[(o*12+b)*3+q];}
 for(int k=0;k<12;k++)if(cb[k]>=0&&tot[k]>0&&Ob[ci*3]>=0)for(int o=0;o<nt;o++)for(int q=0;q<3;q++)Ot[((off+o)*4+1)*3+q]+=tmp[(o*12+k)*3+q];
 for(int o=0;o<nt;o++)for(int m=0;m<3;m++)Ot[(off+o)*12+m]=Sk[(off+o)*3+m]+sb[o*3+m];free(tmp);free(sb);}
/* points: position. out 20 floats: sky3 skydir3 moon lampA3 lampB3 dir3 blockA blockB open inside */
static F*PT;static F*PO;static int PM;
static void point(int i){F*p=PT+i*3;F*o=PO+i*20;U s=i*2654435761u+77;if(!s)s=5;F q[3];int k=0;for(int m=0;m<3;m++)q[m]=p[m];for(;k<8;k++){const F*b=within(q);if(!b)break;F x=q[0]-b[0],z=q[2]-b[2],L[3]={x*b[6]-z*b[7],q[1]-b[1],x*b[7]+z*b[6]};int ax=0,sg=1;F least=1e9;
  for(int m=0;m<3;m++)for(int e=-1;e<2;e+=2){F g=b[3+m]-e*L[m]+(m==1&&e<0?1.5f:0);if(g>=least)continue;F t[3]={L[0],L[1],L[2]};t[m]=e*(b[3+m]+.12f);F w[3]={b[0]+t[0]*b[6]+t[2]*b[7],b[1]+t[1],b[2]-t[0]*b[7]+t[2]*b[6]};if(within(w))g+=2;if(g<least){least=g;ax=m;sg=e;}}
  L[ax]=sg*(b[3+ax]+.12f);q[0]=b[0]+L[0]*b[6]+L[2]*b[7];q[1]=b[1]+L[1];q[2]=b[2]-L[0]*b[7]+L[2]*b[6];}F far=0;for(int m=0;m<3;m++)far+=(q[m]-p[m])*(q[m]-p[m]);o[19]=k==8||far>(PM?1.f:6.f);if(o[19])return;F lc[36]={0};int lb[12];for(int z=0;z<12;z++)lb[z]=-1;F dv[3]={0,0,0};
 if(PM==0)for(int l=0;l<NL;l++){F d[3];const F*L=LP+l*LW;F e=lampAt(L,q,0,&s,5,d);if(e<=1e-6f)continue;int z=slot(lb,12,(int)L[16]);if(z<0)continue;for(int m=0;m<3;m++){lc[z*3+m]+=e*L[3+m];dv[m]+=d[m];}}
 moon(q,0,&s,o+6);int N=SPP*2;F op=0;F r1=rf(&s);for(int j=0;j<N;j++){F y=1-2*(j+.5f)/N,r=sqrtf(1-y*y),f=j*2.399963f+r1*6.28f;F d[3]={cosf(f)*r,y,sinf(f)*r};F a[3]={0,0,0};if(!look(q,d,a,lc,lb,4.f/N,dv,0)){if(y>-.02f){sky(d,a);for(int m=0;m<3;m++)a[m]*=4.f/N;}op+=1.f/N;}F g=(a[0]+a[1]+a[2])*.3333f;for(int m=0;m<3;m++){o[m]+=a[m];o[3+m]+=g*d[m];}}o[18]=op;
 for(int z=0;z<2;z++){int b=-1;F m=1e-6f;for(int e=0;e<12;e++)if(lb[e]>=0){F g=lc[e*3]+lc[e*3+1]+lc[e*3+2];if(g>m){m=g;b=e;}}o[16+z]=b<0?-1:lb[b];if(b<0)continue;for(int m2=0;m2<3;m2++){o[7+z*3+m2]=lc[b*3+m2];lc[b*3+m2]=-1;}}if(o[16]>=0)for(int e=0;e<36;e++)if(lb[e/3]>=0&&lc[e]>0)o[7+e%3]+=lc[e];for(int m=0;m<3;m++)o[13+m]=dv[m];}
static void*work(void*a){for(;;){int k=J.mode==2?64:1,i=pull(k);if(i>=J.total)return 0;for(int e=i;e<i+k&&e<J.total;e++){if(J.mode==0)directC(e);else if(J.mode==1)bounceC(e);else point(e);}}}
static void run(int mode,int total,int th){J.next=0;J.total=total;J.mode=mode;pthread_mutex_init(&J.m,0);pthread_t t[16];for(int i=0;i<th;i++)pthread_create(t+i,0,work,0);for(int i=0;i<th;i++)pthread_join(t[i],0);}
void charts(const F*c,int nc,int nt,const int*ff,const int*fn,int spp,F*ot,int*ob,F*dv,F*ms,unsigned char*va,int th){CH=c;NC=nc;FF=ff;FN=fn;SPP=spp;Ot=ot;Ob=ob;Dv=dv;Ms=ms;Va=va;Dr=calloc((size_t)nt*SL*3,4);Sk=calloc((size_t)nt*3,4);Bs=malloc(nc*SL*4);for(int i=0;i<nc*SL;i++)Bs[i]=-1;Dd=malloc((size_t)nt*12);run(0,nc,th);
 int full=SPP;SPP=full/3<8?8:full/3;run(1,nc,th);F*cp=malloc((size_t)nt*48);int*cb=malloc(nc*12);memcpy(cp,Ot,(size_t)nt*48);memcpy(cb,Ob,nc*12);Of=cp;Bf=cb;SPP=full;run(1,nc,th);memcpy(cp,Ot,(size_t)nt*48);memcpy(cb,Ob,nc*12);}
void points(F*p,int n,F*o,int mode,int spp,int th){PT=p;PO=o;PM=mode;SPP=spp;run(2,n,th);}
'''

def compile_c():
    d = os.environ.get('CITY_TMP') or tempfile.mkdtemp(); so = os.path.join(d, 'bake_'+hashlib.md5(SRC.encode()).hexdigest()[:10]+'.so')
    if not os.path.exists(so): open(so[:-3]+'.c', 'w').write(SRC); subprocess.run(['gcc', '-O3', '-ffast-math', '-march=native', '-shared', '-fPIC', '-o', so, so[:-3]+'.c', '-lm', '-lpthread'], check=True)
    return C.CDLL(so)
ptr = lambda a, t=C.c_float: a.ctypes.data_as(C.POINTER(t))


class Baker:
    def __init__(s, solids, lamps, moon_dir, moon_col, threads=2):
        s.c = compile_c(); s.th = threads; s.idx = [i for i, b in enumerate(solids) if b['kind'] not in ('sign', 'rail') and not (b['kind'] == 'post' and min(b['h'][0], b['h'][2]) < .12) and not b.get('thin')]
        s.boxes = np.array([[*solids[i]['c'], *solids[i]['h'], np.cos(solids[i]['yaw']), np.sin(solids[i]['yaw'])] for i in s.idx], np.float32); s.c.scene(ptr(s.boxes), len(s.boxes))
        s.lamps = np.array([[*l['p'], *l['color'], l['r'], l['gain'], *l['n'], *l['size'], np.cos(l.get('yaw', 0)), np.sin(l.get('yaw', 0)), l['block'], (l['kind'] in ('sign', 'window') and l['size'][2] < .15)+2*(l['kind'] == 'sign')] for l in lamps], np.float32); m = np.array(moon_dir, np.float32); m /= np.linalg.norm(m); s.md, s.mc = m, np.array(moon_col, np.float32); s.c.lights(ptr(s.lamps), len(s.lamps), ptr(s.md), ptr(s.mc))
    def charts(s, ch, face_first, face_count, spp=48):
        """ch: list of dicts p u v n U V w h emis block albedo box face. returns per texel (sky, slot a, b, c), the blocks, flux direction, moon, valid"""
        a = np.zeros((len(ch), 24), np.float32); off = 0; ai = a.view(np.int32)
        for i, c in enumerate(ch): a[i, :3], a[i, 3:6], a[i, 6:9], a[i, 9:12] = c['p'], c['u'], c['v'], c['n']; a[i, 12:16] = c['U'], c['V'], c['w'], c['h']; ai[i, 16] = off; c['off'] = off; a[i, 17:20] = c['emis']; a[i, 20] = c['block']; a[i, 21:24] = c['albedo']; off += c['w']*c['h']
        ff = np.array(face_first, np.int32)[s.idx].ravel(); fn = np.array(face_count, np.int32)[s.idx].ravel(); ot = np.zeros((off, 4, 3), np.float32); ob = np.full((len(ch), 3), -1, np.int32); dv = np.zeros((off, 3), np.float32); ms = np.zeros(off, np.float32); va = np.zeros(off, np.uint8); s.keep = (a, ff, fn, ot, ob, dv, ms, va)
        s.c.charts(ptr(a), len(ch), off, ptr(ff, C.c_int), ptr(fn, C.c_int), spp, ptr(ot), ptr(ob, C.c_int), ptr(dv), ptr(ms), ptr(va, C.c_ubyte), s.th); return ot, ob, dv, ms, va
    def points(s, p, mode=0, spp=48):
        # rays are cheap next to the charts, so points get many: a probe that flickers against its neighbour shows on people as they walk
        p = np.ascontiguousarray(p, np.float32); o = np.zeros((len(p), 20), np.float32); s.c.points(ptr(p), len(p), ptr(o), mode, spp*(8 if mode else 4), s.th); st = np.where(o[:, 19] > 0)[0]
        if mode == 0 and 0 < len(st) < len(p): from scipy.spatial import cKDTree; good = np.where(o[:, 19] == 0)[0]; o[st, :19] = o[good[cKDTree(p[good]).query(p[st])[1]], :19]      # shut in on all sides: take the light of the nearest open point
        return o
