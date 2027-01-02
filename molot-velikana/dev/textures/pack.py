# Собирает tex/, tex5/ и sky-*.jpg из исходников CC0. Запускать из папки, где лежат распакованные исходники (см. CLAUDE.md).
# Нужны: pip install opencv-python numpy
import cv2,numpy as np,os,json,math
M='sample-assets-main/sources/materials/ambientcg/';T='Terrain3D-main/project/demo/assets/textures/';G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','')
# имя, слой, что делать: n - обесцветить и выровнять яркость (будет краситься), b - сгладить крупные пятна
L=[('pan','Concrete046','nb'),('rub','Concrete036',''),('cast','Concrete048','b'),('brr','Bricks094',''),('bry','Bricks105',''),('stu','Plaster007','n'),('peel','PaintedPlaster006',''),('pav','PavingStones136',''),('cob','PavingStones138',''),('asp','Asphalt031',''),('grs','@ground037','b'),('rft','RoofingTiles014A',''),('stl','CorrugatedSteel005','nb'),('plk','Planks039','n'),('sid','WoodSiding009','n'),('rock','@rock023',''),('fan','PavingStones150',''),('pla','Plaster001','n'),('bro','Bricks085',''),('tile','Tiles107',''),('fac','Facade018A',''),('off','Facade006','')]
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
srgb=lambda a:np.where(a<=.0031308,a*12.92,1.055*np.clip(a,1e-6,None)**(1/2.4)-.055)
S0=[cv2.IMWRITE_JPEG_QUALITY,84];SN=[cv2.IMWRITE_JPEG_QUALITY,86,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]
for d in('tex','tex5'):os.makedirs(G+d,exist_ok=True)
tot=[0,0];mean={}
for n,src,op in L:
    if src[0]=='@':
        c=cv2.imread(T+src[1:]+'_alb_ht.png',-1)[:,:,:3];q=cv2.imread(T+src[1:]+'_nrm_rgh.png',-1);nr=q[:,:,:3];ro=q[:,:,3] if q.shape[2]>3 else np.full(q.shape[:2],220,np.uint8);ao=None
    else:
        p=M+f'{src}/{src}_1K-JPG_';c=cv2.imread(p+'Color.jpg');nr=cv2.imread(p+'NormalGL.jpg');r=cv2.imread(p+'Roughness.jpg',0);ro=r if r is not None else np.full(c.shape[:2],200,np.uint8);ao=cv2.imread(p+'AmbientOcclusion.jpg',0)
    f=lin(c.astype(np.float32)/255)
    if ao is not None: f*=(.35+.65*cv2.resize(ao,(c.shape[1],c.shape[0]))[...,None]/255.)
    if 'b' in op: # крупные пятна делают повтор заметным
        lo=cv2.GaussianBlur(np.tile(f,(3,3,1)),(0,0),c.shape[1]/9)[f.shape[0]:2*f.shape[0],f.shape[1]:2*f.shape[1]];f=f*(f.mean((0,1))/lo)**.75
    if 'n' in op:
        y=f.mean(2,keepdims=True);f=y+(f-y)*.45;f*=.35/f.mean((0,1))
    f=np.clip(f,0,1);mean[n]=[round(float(v),3) for v in f.mean((0,1))[::-1]]
    c=(srgb(f)*255).clip(0,255).astype(np.uint8)
    k=np.dstack([ro,nr[:,:,1],nr[:,:,2]]) # R=nx G=ny B=шероховатость
    for d,s,i in(('tex',1024,0),('tex5',512,1)):
        cc=cv2.resize(c,(s,s),interpolation=cv2.INTER_AREA);kk=cv2.resize(k,(s,s),interpolation=cv2.INTER_AREA)
        cv2.imwrite(f'{G}{d}/{n}.jpg',cc,S0);cv2.imwrite(f'{G}{d}/{n}_n.jpg',kk,SN if s==1024 else [cv2.IMWRITE_JPEG_QUALITY,82]);tot[i]+=os.path.getsize(f'{G}{d}/{n}.jpg')+os.path.getsize(f'{G}{d}/{n}_n.jpg')
print([round(t/1e6,1) for t in tot],json.dumps(mean))
# небо
H='3d-demo-data-main/hdri/';K='sample-assets-main/sources/hdri/polyhaven/kloofendal_48d_partly_cloudy_puresky/kloofendal_48d_partly_cloudy_puresky_2k.hdr'
def sh(img,rot,grd):
    h,w=img.shape[:2];el=(.5-(np.arange(h*2)+.5)/(h*2))*math.pi;ph=((np.arange(w)+.5)/w-rot)*2*math.pi;E,P=np.meshgrid(el,ph,indexing='ij');x,y,z=np.cos(E)*np.cos(P),np.sin(E),np.cos(E)*np.sin(P);full=np.zeros((h*2,w,3),np.float32);full[:h]=np.minimum(img,2.6);full[h:]=grd;dw=np.cos(E)*(math.pi/(h*2))*(2*math.pi/w)
    Y=[.282095+0*x,.488603*y,.488603*z,.488603*x,1.092548*x*y,1.092548*y*z,.315392*(3*z*z-1),1.092548*x*z,.546274*(x*x-y*y)];A=[1,2/3,2/3,2/3,.25,.25,.25,.25,.25]
    return [[round(float(((full[...,c]*b)*dw).sum()*a),4) for c in range(3)] for a,b in zip(A,Y)]
out={}
for n,f,sun,mean_t,ov in(('day',K,(-.62,.66,.44),.46,0),('sunset',H+'wasteland_clouds_puresky_2k.hdr',(-.84,.27,.47),.40,0),('rain',H+'aristea_wreck_puresky_2k.hdr',(-.40,.84,.36),.50,1)):
    a=cv2.imread(f,-1)[:,:,:3][:,:,::-1].astype(np.float32);h,w=a.shape[:2];a=a[:h//2];l=a.mean(2);y,x=np.unravel_index(np.argmax(cv2.GaussianBlur(np.minimum(l,1e3),(0,0),4)),l.shape)
    if ov: # пасмурно: облачный слой без солнца и синевы
        g=np.minimum(l,np.percentile(l,70));lo=cv2.GaussianBlur(np.tile(g,(1,3)),(0,0),70)[:,w:2*w];d=np.clip(g/lo,.55,1.5);v=np.linspace(.92,1.06,h//2)[:,None];a=(d**.8*v)[...,None]*np.array([.93,.985,1.06],np.float32);a=a.astype(np.float32)
    else: a[-6:]=a[-7]
    cosw=np.cos((.5-(np.arange(h//2)+.5)/h)*math.pi)[:,None,None];m=(np.minimum(a,np.percentile(a,99))*cosw).sum()/(cosw.sum()*w*3);a*=mean_t/m
    s=np.array(sun)/np.linalg.norm(sun);u0=(math.atan2(s[2],s[0])/(2*math.pi))%1;rot=((x+.5)/w-u0)%1
    grd=np.array([.150,.130,.105]) if n!='sunset' else np.array([.125,.095,.08])
    out[n]=dict(rot=round(rot,4),sh=sh(a,rot,grd),hor=[round(float(v),3) for v in a[int(h*.47):].mean((0,1))],zen=[round(float(v),3) for v in a[:h//8].mean((0,1))])
    e=np.sqrt(np.clip(a/4,0,1));e=(e*255+.5).astype(np.uint8)[:,:,::-1];cv2.imwrite(f'{G}sky-{n}.jpg',cv2.resize(e,(2048,512)),[cv2.IMWRITE_JPEG_QUALITY,90]);print(n,os.path.getsize(f'{G}sky-{n}.jpg'),out[n]['hor'],out[n]['zen'],rot,out[n]['sh'][0])
json.dump(out,open('sky.json','w'))
