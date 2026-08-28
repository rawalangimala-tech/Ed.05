const $ = id => document.getElementById(id);

const state = {
  manualPace:false,
  distanceByProgram:{
    "LONG RUN":21.1,
    "SPEED SESSION":10,
    "EASY RUN":10,
    "RACE DAY":21.1,
    "STRENGTH TRAINING":5,
    "RUNNING DRILL":5
  },
  photo:{scale:1,x:0,y:0,dragging:false,sx:0,sy:0,ox:0,oy:0},
  pbSrc:"",
};

function pad(n){return String(n).padStart(2,"0")}
function calcPace(){
  if(state.manualPace)return;
  const h=Number($("hh").value)||0,m=Number($("mm").value)||0,s=Number($("ss").value)||0;
  const km=state.distanceByProgram[$("runningProgram").value]||21.1;
  const total=h*3600+m*60+s, sec=Math.round(total/km);
  $("pace").value=`${Math.floor(sec/60)}:${pad(sec%60)} /km`;
}
function update(){
  calcPace();
  const name=($("runnerName").value||"Your Name").trim().toUpperCase();
  const words=name.split(/\s+/);
  const cut=Math.max(1,Math.ceil(words.length/2));
  $("nameOut").innerHTML=words.slice(0,cut).join(" ")+(words.length>1?"<br>"+words.slice(cut).join(" "):"");
  $("programOut").textContent=$("runningProgram").value;
  $("timeOut").textContent=`${pad($("hh").value||0)}:${pad($("mm").value||0)}:${pad($("ss").value||0)}`;
  $("paceOut").textContent=($("pace").value||"5:38 /km").replace(/\/km/i,"/KM").toUpperCase();

  const type=$("secondaryType").value, val=$("secondaryValue").value;
  if(type==="hr"){
    $("secondaryLabel").textContent="AVG HEART RATE";$("secondaryOutLabel").textContent="AVG HEART RATE";
    $("secondaryValue").type="number";$("secondaryUnit").textContent="bpm";$("secondaryOut").textContent=`${val||150} BPM`;
  }else if(type==="elevasi"){
    $("secondaryLabel").textContent="ELEVASI";$("secondaryOutLabel").textContent="ELEVASI";
    $("secondaryValue").type="number";$("secondaryUnit").textContent="m";$("secondaryOut").textContent=`${val||320} M`;
  }else{
    $("secondaryLabel").textContent="KALORI";$("secondaryOutLabel").textContent="KALORI";
    $("secondaryValue").type="number";$("secondaryUnit").textContent="kcal";$("secondaryOut").textContent=`${val||850} KCAL`;
  }
  $("pbMark").style.display=$("pbToggle").checked?"block":"none";
}
["runnerName","runningProgram","hh","mm","ss","secondaryValue","secondaryType","pbToggle"].forEach(id=>{
  $(id).addEventListener("input",()=>{state.manualPace=false;update()});
  $(id).addEventListener("change",()=>{state.manualPace=false;update()});
});
$("pace").addEventListener("input",()=>{state.manualPace=true;update()});

function applyPhoto(){
  $("runnerPhoto").style.transform=`translate(${state.photo.x}px,${state.photo.y}px) scale(${state.photo.scale})`;
}
$("photoInput").addEventListener("change",e=>{
  const file=e.target.files?.[0];if(!file)return;
  $("runnerPhoto").src=URL.createObjectURL(file);$("runnerPhoto").style.display="block";
  state.photo={scale:1,x:0,y:0,dragging:false,sx:0,sy:0,ox:0,oy:0};applyPhoto();
});
$("recenter").onclick=()=>{state.photo.scale=1;state.photo.x=0;state.photo.y=0;applyPhoto()};
$("removePhoto").onclick=()=>{$("runnerPhoto").removeAttribute("src");$("runnerPhoto").style.display="none";$("photoInput").value=""};
$("photoStage").addEventListener("wheel",e=>{
  if(!$("runnerPhoto").src)return;e.preventDefault();
  state.photo.scale=Math.max(.4,Math.min(3,state.photo.scale+(e.deltaY<0?.08:-.08)));applyPhoto();
},{passive:false});
$("photoStage").addEventListener("pointerdown",e=>{
  if(!$("runnerPhoto").src)return;
  state.photo.dragging=true;state.photo.sx=e.clientX;state.photo.sy=e.clientY;state.photo.ox=state.photo.x;state.photo.oy=state.photo.y;
  e.currentTarget.setPointerCapture(e.pointerId);
});
$("photoStage").addEventListener("pointermove",e=>{
  if(!state.photo.dragging)return;
  state.photo.x=state.photo.ox+(e.clientX-state.photo.sx);state.photo.y=state.photo.oy+(e.clientY-state.photo.sy);applyPhoto();
});
$("photoStage").addEventListener("pointerup",()=>state.photo.dragging=false);

async function removeLightBackground(file){
  const bitmap=await createImageBitmap(file);
  const max=1400, ratio=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
  const c=document.createElement("canvas");c.width=Math.round(bitmap.width*ratio);c.height=Math.round(bitmap.height*ratio);
  const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(bitmap,0,0,c.width,c.height);
  const img=ctx.getImageData(0,0,c.width,c.height), d=img.data;
  for(let i=0;i<d.length;i+=4){
    const r=d[i],g=d[i+1],b=d[i+2], maxc=Math.max(r,g,b), minc=Math.min(r,g,b);
    const nearWhite=minc>220 && (maxc-minc)<28;
    const lightNeutral=minc>185 && (maxc-minc)<22;
    if(nearWhite)d[i+3]=0;
    else if(lightNeutral)d[i+3]=Math.max(0,Math.round((220-minc)*4));
  }
  ctx.putImageData(img,0,0);
  return c.toDataURL("image/png");
}
$("pbInput").addEventListener("change",async e=>{
  const file=e.target.files?.[0];if(!file)return;
  try{
    state.pbSrc=await removeLightBackground(file);
    $("pbImage").src=state.pbSrc;$("pbImage").style.display="block";$("pbImage").style.mixBlendMode="normal";
    $("pbMark").querySelector(".default-medal").style.display="none";
    $("pbToggle").checked=true;update();
  }catch(err){console.error(err)}
});
$("removePB").onclick=()=>{$("pbImage").src="assets/personal-best.png";$("pbImage").style.display="block";$("pbMark").querySelector(".default-medal").style.display="none";$("pbInput").value=""};


update();
