(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./rules.js'):root.CubeVoyage);if(typeof module==='object'&&module.exports)module.exports=api;else root.CoopVoyage=api;})(typeof globalThis!=='undefined'?globalThis:this,function(R){
'use strict';
const colors=['青色','红色','紫色','金色'];
function create(count, size=10) {
  if(!Number.isInteger(size)||size<10||size>12) throw new RangeError('棋盘尺寸须为 10 至 12');
  if(!Number.isInteger(count)||count<2||count>4) throw new RangeError('人数须为 2 至 4');
  const last=size-1;
  const corners=count===2?[[0,0],[last,last]]:count===3?[[0,0],[last,0],[last,last]]:[[0,0],[last,0],[0,last],[last,last]];
  const localRoute=['east','east','south','south','west','south','east','east','south','east'];
  const players=[],beacons=[];
  corners.forEach(([startX,startY],i)=>{
    let p={x:startX,y:startY,orientation:0};
    players.push({...p,goal:null});
    localRoute.forEach((direction,step)=>{
      if(startX===last)direction=direction==='east'?'west':direction==='west'?'east':direction;
      if(startY===last&&direction==='south')direction='north';
      p={x:p.x+R.DELTA[direction][0],y:p.y+R.DELTA[direction][1],orientation:R.rollOrientation(p.orientation,direction)};
      if([0,2,4,6,8].includes(step))beacons.push({x:p.x,y:p.y,top:R.ORIENTATIONS[p.orientation].top,owner:i,lit:false});
      if([1,5,7].includes(step))beacons.push({x:p.x,y:p.y,top:R.ORIENTATIONS[p.orientation].top,owner:null,lit:false});
    });
    players[i].goal={x:p.x,y:p.y,top:R.ORIENTATIONS[p.orientation].top};
  });
  return {size,players,beacons,steps:0,won:false};
}
function move(state,index,direction){if(state.won||!state.players[index]||!R.DELTA[direction])return null;const next=structuredClone(state),p=next.players[index],d=R.DELTA[direction],x=p.x+d[0],y=p.y+d[1];if(x<0||x>=state.size||y<0||y>=state.size||next.players.some((other,i)=>i!==index&&other.x===x&&other.y===y))return null;p.x=x;p.y=y;p.orientation=R.rollOrientation(p.orientation,direction);next.steps++;for(const b of next.beacons)if(b.x===x&&b.y===y&&b.top===R.ORIENTATIONS[p.orientation].top&&(b.owner===null||b.owner===index))b.lit=true;next.won=next.beacons.every(b=>b.lit)&&next.players.every(q=>q.x===q.goal.x&&q.y===q.goal.y&&R.ORIENTATIONS[q.orientation].top===q.goal.top);return next;}
return {create,move,colors};});
