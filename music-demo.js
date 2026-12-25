// Three short original instrumentals. Render the requested score to a local WAV
// on first play so the homepage needs neither remote audio nor bundled recordings.
const musicDemos = [
  {
    title:'星河漫游', bpm:80, base:0,
    notes:[[76,79,83,81,79],[74,78,81,78,74],[76,79,83,86,83],[81,79,78,74,71]],
    words:['月亮落在安静的湖面','借一颗星，陪我走远','风把夜色吹成了海','我在银河的另一边']
  },
  {
    title:'橘子汽水', bpm:96, base:5,
    notes:[[67,71,74,76,74],[69,74,78,74,69],[67,71,76,74,71],[66,69,74,71,69]],
    words:['玻璃杯贴着夏天的脸','一颗气泡冒出地平线','沿着晚风骑过那条街','回头又是一个晴天']
  },
  {
    title:'末班月台', bpm:64, base:-3,
    notes:[[71,74,76,79,83],[81,78,74,71,69],[72,76,79,76,72],[69,71,74,78,74]],
    words:['列车驶过城市的背面','车窗倒映一盏盏灯','我把耳机分给昨天','听见雨声慢慢停了']
  }
].map((score,index)=>{
  const bar=240/score.bpm, duration=bar*8+2
  return {
    title:score.title, artist:'原创试听曲  ·  纯音乐', duration, demo:index,
    lines:Array.from({length:8},(_,n)=>({time:n*bar,text:score.words[n%4]})),
    makeAudio:()=>renderMusic(score,duration,index)
  }
})

function renderMusic({bpm,base,notes},duration,index){
  const rate=24000, beat=60/bpm, size=Math.ceil(rate*duration)
  const left=new Float32Array(size), right=new Float32Array(size)
  function key(midi,start,level,length,pan,bass=false){
    const origin=Math.round(rate*start), step=2*Math.PI*440*2**((midi+base-69)/12)/rate
    const frames=Math.min(size-origin,Math.floor(length*rate))
    const decay=Math.exp(-5/frames),attack=bass?420:130
    let env=level
    for(let i=0;i<frames;i++){
      const angle=i*step
      const value=env*Math.min(1,i/attack,(frames-i)/300)*
        (Math.sin(angle)+.23*Math.sin(angle*2.001)+.095*Math.sin(angle*3.003)+.07*Math.sin(angle*4.01))
      left[origin+i]+=value*(1-pan)
      right[origin+i]+=value*(1+pan)
      env*=decay
    }
  }
  const chords=[[36,55,59,64,67],[35,54,57,62,66],[33,52,55,60,64],[38,54,57,62,64]]
  const rhythms=[[0,1,1.5,2.5,3],[0,.75,1.5,2,3.5],[0,1,2,2.5,3.5]]
  for(let n=0;n<8;n++){
    const chord=chords[n%4],time=n*4*beat
    key(chord[0],time,.18,beat*5,0,true)
    for(let i=1;i<5;i++){
      key(chord[i],time+i*.024,.088,beat*6,(i%2?1:-1)*.37)
      key(chord[i]+12,time+(i-.5)*beat,.045,beat*2.1,(i%2?1:-1)*.55)
    }
    notes[n%4].forEach((note,i)=>{
      const t=time+rhythms[index][i]*beat
      key(note,t,.18,beat*3.1,.07)
      if(n>=4)key(note-12,t+.04,.053,beat*3,-.17)
    })
  }
  const bytes=new ArrayBuffer(44+size*4), data=new DataView(bytes)
  const tag=(pos,s)=>[...s].forEach((c,i)=>data.setUint8(pos+i,c.charCodeAt(0)))
  const n32=(pos,v)=>data.setUint32(pos,v,true),n16=(pos,v)=>data.setUint16(pos,v,true)
  tag(0,'RIFF'); n32(4,bytes.byteLength-8); tag(8,'WAVEfmt '); n32(16,16)
  n16(20,1); n16(22,2); n32(24,rate); n32(28,rate*4); n16(32,4); n16(34,16)
  tag(36,'data'); n32(40,size*4)
  const delay=Math.round(beat*.75*rate)
  for(let i=0;i<size;i++){
    if(i>=delay){
      left[i]+=.22*right[i-delay]
      right[i]+=.22*left[i-delay]
    }
    const gain=Math.min(1,(size-i)/rate)*28500
    data.setInt16(44+i*4,Math.tanh(left[i]*1.4)*gain,true)
    data.setInt16(46+i*4,Math.tanh(right[i]*1.4)*gain,true)
  }
  return new Blob([bytes],{type:'audio/wav'})
}
