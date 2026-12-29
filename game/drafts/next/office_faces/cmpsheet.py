"""cmpsheet.py : pw/cmp_old.png and pw/cmp_new.png -> sheets with old directly above new"""
from PIL import Image, ImageDraw, ImageFont
O='$WORK/ofaces/pw/'; a=Image.open(O+'cmp_old.png').convert('RGB'); b=Image.open(O+'cmp_new.png').convert('RGB'); W,H=280,330; ids='iris chief pax sol dex juniper noor theo amara'.split(); F=ImageFont.load_default(16)
def sheet(name, rows, cols):
    s=Image.new('RGB',(W*len(cols)+92,H*2*len(rows)+22),(24,24,24)); d=ImageDraw.Draw(s)
    for j,(r,t) in enumerate(rows):
        for k,(im,v) in enumerate(((a,'office 12'),(b,'new'))):
            y=22+(j*2+k)*H; d.text((6,y+140),v+'\n'+t,fill=(255,255,255),font=F)
            for i,c in enumerate(cols):
                if (c+1)*W<=im.width: s.paste(im.crop((c*W,r*H,(c+1)*W,(r+1)*H)),(92+i*W,y))
                else: d.text((112+i*W,y+140),'not in office 12',fill=(150,150,150),font=F)
    for i,c in enumerate(cols): d.text((98+i*W,2),ids[c],fill=(255,255,255),font=F)
    s.save(O+name); print(O+name,s.size)
sheet('A_talk_1.png',[(0,'talking\ndistance')],[0,1,2,3,4]); sheet('A_talk_2.png',[(0,'talking\ndistance')],[5,6,7,8]); sheet('A_mouth.png',[(1,'mouth\nopen')],[0,1,2,3,4,5,6]); sheet('A_eyes.png',[(2,'eyes\nclosed')],[0,1,2,3,4,5,6]); sheet('A_room.png',[(3,'4 metres')],[0,1,2,3,4,5,6]); sheet('faces_old_new.png',[(0,'talking\ndistance'),(1,'mouth\nopen'),(2,'eyes\nclosed'),(3,'4 metres')],list(range(9)))
