import sharp from 'sharp'

// Fixed seeds keep the print reproducible. The back always uses the same plate.
export function random(seed) {
  let x = seed
  return () => {
    x = (Math.imul(x,1664525) + 1013904223) >>> 0
    return x / 4294967296
  }
}
const clamp = n => Math.max(0,Math.min(255,Math.round(n)))
const sq = x=>x*x
const wave = x=>Math.cos(2*Math.PI*x)
const w=600, h=900
const raw={width:w,height:h,channels:4}

function fibres(width,height,density,length,seed) {
  const rand=random(seed)
  const map=new Float32Array(width*height)
  for(let j=0;j<density*width*height;j++) {
    const x=rand()*width,y=rand()*height, angle=rand()*Math.PI
    const dx=Math.cos(angle), dy=Math.sin(angle), size=2+rand()*length
    const luminance=(rand()-.46)*26
    for(let k=0;k<size;k++){
      const xx=Math.floor(x+k*dx),yy=Math.floor(y+k*dy)
      if(xx>=0 && xx<width && yy<height)map[yy*width+xx]+=luminance*Math.sin(Math.PI*k/size)
    }
  }
  return map
}
const paper=fibres(w,h,.05,9,345)
const relief=new Float32Array(w*h)
const gloss=new Float32Array(w*h)
for(let i=0;i<relief.length;i++){
  const x=i%w,y=Math.floor(i/w)
  // Embossed linen and a grazing reflection across the upper left.
  const warp=wave((x+.18*y+.5*Math.sin(.07*y))/5.4)
  const weft=wave((y-.18*x+.4*Math.sin(.09*x))/5.7)
  const light=Math.exp(-sq((y+.68*x-332)/176))
  const edge=43-Math.hypot(Math.max(Math.abs(x-299.5)-256,0),Math.max(Math.abs(y-449.5)-406,0))
  relief[i]=paper[i]+(warp-weft+warp*weft)*(3.8+light*2.6)
    -17*Math.exp(-Math.max(0,edge)*.56)+4*Math.sin(y/183)-6*y/h
  gloss[i]=.118*light + .018*Math.exp(-sq((y+.68*x-1100)/72))
}
export async function printCard(art,seed) {
  const rand=random(seed)
  const pixels=await sharp(art,{density:144}).resize(w,h).ensureAlpha().raw().toBuffer()
  for(let i=0;i<w*h;i++){
    const grain=relief[i]+(rand()+rand()+rand()-1.5)*12
    const white=gloss[i]+(rand()<.002?rand()*.5:0)
    for(let c=4*i;c<4*i+3;c++){
      const value=pixels[c]
      pixels[c]=clamp(value+(255-value)*white+grain)
    }
  }
  return sharp(pixels,{raw}).webp({quality:93,effort:5,smartSubsample:true}).toBuffer()
}
export function felt(width,height) {
  const rand=random(1408)
  const raw={width,height,channels:3}
  const pixels=Buffer.alloc(width*height*3)
  const pile=fibres(width,height,.33,6,542)
  for(let i=0;i<width*height;i++) {
    const x=(i%width)/width,y=Math.floor(i/width)/height
    const light=.57+.56*Math.exp(-sq((x-.55)/.53)-sq((y-.26)/.8))
    const nap=(pile[i]+(rand()+rand()-1)*25)*.76
    const mottle=3*wave(x*7+y*3)*wave(y*6-x*4)+2*wave(y*30+x*8)*wave(x*18-y*33)
    const tone=nap+mottle
    pixels[3*i]=clamp(7*light+tone*.66)
    pixels[3*i+1]=clamp(87*light+tone)
    pixels[3*i+2]=clamp(68*light+tone*.83)
  }
  return sharp(pixels,{raw})
}
