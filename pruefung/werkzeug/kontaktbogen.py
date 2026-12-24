import sys
from PIL import Image
ziel,w,sp=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);b=[Image.open(n).convert('RGB') for n in sys.argv[4:]];b=[x.resize((w,round(x.height*w/x.width))) for x in b];h=max(x.height for x in b);z=(len(b)+sp-1)//sp
o=Image.new('RGB',(w*sp+8*(sp-1),h*z+8*(z-1)),'white')
for i,x in enumerate(b):o.paste(x,((i%sp)*(w+8),(i//sp)*(h+8)))
o.save(ziel)
