import sys; from PIL import Image
I=[Image.open(f).convert('RGB') for f in sys.argv[3:]]; n=min(len(I),int(sys.argv[2])); w,h=I[0].size; o=Image.new('RGB',(n*w,((len(I)+n-1)//n)*h))
for i,im in enumerate(I): o.paste(im,(i%n*w,i//n*h))
o.save(sys.argv[1])
