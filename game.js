(function () {
  'use strict';
  const R = window.CubeVoyage;
  const $ = id => document.getElementById(id);
  const directions = {north:'北',east:'东',south:'南',west:'西'};
  const arrows = {north:'↑',east:'→',south:'↓',west:'←'};
  const nodes = {world:$('boardWorld'),tiles:$('boardTiles'),cube:$('cubeHolder'),body:$('cubeBody'),shadow:$('cubeShadow'),scene:$('scene'),status:$('moveStatus')};
  const requestedDifficulty=new URLSearchParams(window.location.search).get('difficulty');
  let difficulty=R.DIFFICULTIES.some(item=>item.value===requestedDifficulty)?requestedDifficulty:'easy';
  let boardSize=0;
  let levelIndex=R.LEVELS.findIndex(item=>item.difficulty===difficulty),level=R.LEVELS[levelIndex],history=[],route=[],state=null;
  let started=false,busy=false,solved=false,epoch=0,frame=0,winTimer=0,cell=64,hints=0;
  const scores=R.LEVELS.map(()=>0);
  const coordinate=(x,y)=>String.fromCharCode(65+x)+(y+1);
  const popcount=n=>n.toString(2).replaceAll('0','').length;
  const matrix=index=>'matrix3d('+R.matrix(index).join(',')+')';
  const tierInfo=()=>R.DIFFICULTIES.find(item=>item.value===difficulty);
  const tierIndices=()=>R.LEVELS.map((item,index)=>item.difficulty===difficulty?index:-1).filter(index=>index>=0);
  const tierPosition=()=>tierIndices().indexOf(levelIndex);
  const blocked=()=>!started||busy||solved||$('gameMain').inert||!!document.querySelector('.office-modal');
  function status(text,type='') { nodes.status.textContent=text;nodes.status.className='move-status '+type; }
  function clearHint() { OfficeGame.clearHint();document.querySelectorAll('.hinted').forEach(n=>n.classList.remove('hinted')); }
  function cancelAnimation() { epoch++;cancelAnimationFrame(frame);clearTimeout(winTimer);busy=false;nodes.scene.classList.remove('shake');clearHint(); }
  function placeCube(s) {
    nodes.cube.style.transform=`translate3d(${(s.x+.5)*cell}px,${(s.y+.5)*cell}px,${cell/2}px)`;
    nodes.body.style.transform=matrix(s.orientation);
    nodes.shadow.style.transform=`translate3d(${s.x*cell}px,${s.y*cell}px,3px)`;
  }
  function updateSize() {
    const width=nodes.scene.clientWidth;
    const next=Math.max(18,Math.min(74,(width-76)/(level.width*1.10)));
    const cellChanged=Math.abs(next-cell)>=.3;
    if(cellChanged&&busy) {cancelAnimation();status('显示已调整，可继续翻滚。');}
    cell=next;
    nodes.world.style.setProperty('--cell',cell+'px');nodes.world.style.setProperty('--half',cell/2+'px');
    nodes.world.style.setProperty('--board-w',level.width*cell+'px');nodes.world.style.setProperty('--board-h',level.height*cell+'px');
    $('pathLayer').setAttribute('width',level.width*cell);$('pathLayer').setAttribute('height',level.height*cell);
    $('pathLayer').setAttribute('viewBox',`0 0 ${level.width*cell} ${level.height*cell}`);
    Array.from(nodes.tiles.children).forEach(tile=>{tile.style.left=Number(tile.dataset.x)*cell+'px';tile.style.top=Number(tile.dataset.y)*cell+'px';});
    if(state){placeCube(state);renderPath();updateControls();}
  }
  function renderBoard() {
    nodes.tiles.replaceChildren();
    for(let y=0;y<level.height;y++)for(let x=0;x<level.width;x++) {
      const tile=document.createElement('div');tile.className='tile';tile.dataset.x=x;tile.dataset.y=y;
      tile.style.left=x*cell+'px';tile.style.top=y*cell+'px';
      const beacon=level.beacons.findIndex(b=>b.x===x&&b.y===y);
      const isGoal=level.goal.x===x&&level.goal.y===y;
      if(!R.isOpen(level,x,y)) {tile.classList.add('obstacle');tile.setAttribute('aria-label',coordinate(x,y)+' 障碍');}
      else if(beacon!==-1) {tile.classList.add('beacon');tile.dataset.beacon=beacon;tile.innerHTML=`<span class="tile-number">${level.beacons[beacon].top}</span>`;tile.setAttribute('aria-label',`${coordinate(x,y)} 信标，顶面 ${level.beacons[beacon].top}`);}
      else if(isGoal) {tile.classList.add('goal');tile.innerHTML=`<span class="tile-number">${level.goal.top}</span>`;tile.setAttribute('aria-label',`${coordinate(x,y)} 终点，顶面 ${level.goal.top}`);}
      else if(level.start.x===x&&level.start.y===y)tile.innerHTML='<span class="start-marker">START</span>';
      const coord=document.createElement('span');coord.className='tile-coordinate';coord.textContent=coordinate(x,y);tile.append(coord);
      tile.addEventListener('click',()=>{if(blocked())return;const direction=R.DIRECTIONS.find(d=>state.x+R.DELTA[d][0]===x&&state.y+R.DELTA[d][1]===y);if(direction)roll(direction);});
      nodes.tiles.append(tile);
    }
    $('beaconList').innerHTML=level.beacons.map((b,i)=>`<div class="beacon-item" data-beacon-row="${i}"><strong><b>${b.top}</b>${coordinate(b.x,b.y)} 信标</strong><span>待点亮</span></div>`).join('');
    $('beaconList').dataset.count=String(level.beacons.length);
    $('goalSummary').innerHTML=`<span>终点 ${coordinate(level.goal.x,level.goal.y)} · 顶面 <b>${level.goal.top}</b></span><span class="goal-meta">等待所有信标</span>`;
    updateSize();
  }
  function renderPath() {
    $('pathLine').setAttribute('points',history.map(s=>`${(s.x+.5)*cell},${(s.y+.5)*cell}`).join(' '));
    const html=route.slice(-60).map(d=>`<span class="route-step" title="向${directions[d]}">${arrows[d]}</span>`).join('');
    $('routeHistory').innerHTML=html||'<span class="empty-route">翻滚后，路线会记录在这里。</span>';
    $('routeHistory').scrollTop=$('routeHistory').scrollHeight;
    $('routeLength').textContent=route.length?`${route.length} 步${route.length>60?' · 最近 60 步':''}`:'等待出发';
  }
  function updateControls() {
    document.querySelectorAll('[data-direction]').forEach(button=>{button.disabled=!started||busy||solved;button.setAttribute('aria-disabled',String(button.disabled));});
    $('undoButton').disabled=!started||(!busy&&history.length<2)||solved;
    $('resetButton').disabled=!started;
    $('hintButton').disabled=!started||busy||solved;
    $('levelSelect').disabled=!started;
    $('difficultySelect').disabled=!started;
  }
  function updateProgress() {
    const completed=tierIndices().filter(index=>scores[index]>0).length;
    $('difficultyProgress').textContent=`${tierInfo().label} · 已完成 ${completed} / 3`;
    $('completionCount').textContent=`总计 ${scores.filter(Boolean).length} / ${R.LEVELS.length} 题`;
  }
  function renderState() {
    placeCube(state);const orientation=R.ORIENTATIONS[state.orientation];
    $('topNumber').textContent=orientation.top;$('stepCount').textContent=state.steps;$('beaconCount').textContent=`${popcount(state.lit)} / ${level.beacons.length}`;
    $('coordinate').textContent=`坐标 ${coordinate(state.x,state.y)}`;
    document.querySelectorAll('[data-face]').forEach(node=>node.textContent=orientation[node.dataset.face]);
    level.beacons.forEach((beacon,index)=>{
      const lit=!!(state.lit&(1<<index));
      nodes.tiles.querySelector(`[data-beacon="${index}"]`).classList.toggle('lit',lit);
      const row=$('beaconList').querySelector(`[data-beacon-row="${index}"]`);row.classList.toggle('lit',lit);row.querySelector('span').textContent=lit?'✓ 已点亮':'待点亮';
    });
    const all=state.lit===(1<<level.beacons.length)-1;
    nodes.tiles.querySelector('.goal').classList.toggle('ready',all);
    $('goalSummary').querySelector('.goal-meta').textContent=all?'信标齐全，可归航':'等待所有信标';
    updateProgress();
    renderPath();updateControls();
  }
  function loadLevel(index) {
    if(!R.LEVELS[index])return;
    cancelAnimation();levelIndex=index;level=R.LEVELS[index];if(boardSize){level={...level,width:boardSize,height:boardSize};level.par=R.solve(level).length;}difficulty=level.difficulty;state=R.initialState(level);history=[{...state}];route=[];hints=0;solved=false;
    nodes.scene.classList.remove('won');
    $('difficultySelect').value=difficulty;
    $('levelSelect').replaceChildren();
    tierIndices().forEach((globalIndex,localIndex)=>{const option=document.createElement('option');option.value=globalIndex;option.textContent=`${localIndex+1}/3 ${R.LEVELS[globalIndex].title}`;$('levelSelect').append(option);});
    $('missionEyebrow').textContent=`${tierInfo().label} · 第 ${tierPosition()+1} / 3 题 · 空间推演`;
    $('missionTitle').textContent=String(tierPosition()+1).padStart(2,'0')+' / '+level.title;
    $('missionBrief').textContent=level.brief;$('levelSelect').value=String(index);$('boardSize').textContent=`${level.width} × ${level.height}`;$('parCount').textContent=level.par;
    OfficeGame.setLevel(tierPosition()+1,3);renderBoard();renderState();
    status(!started?`已预览${tierInfo().label}题目，点击“开始挑战”后才能翻滚。`:index===0?'先向东（右）翻滚：西面 4 会变成顶面，点亮第一个信标。':'点亮全部青色信标，再以指定顶面进入红色终点。');
  }
  function setDifficulty(value) {
    if(!R.DIFFICULTIES.some(item=>item.value===value))return;
    difficulty=value;
    loadLevel(R.LEVELS.findIndex(item=>item.difficulty===value));
    const url=new URL(window.location.href);url.searchParams.set('difficulty',value);
    window.history.replaceState(null,'',url);
  }
  function landed(previous) {
    const newBits=state.lit&~previous.lit;
    if(newBits) {
      const index=level.beacons.findIndex((_,i)=>newBits&(1<<i));
      const tile=nodes.tiles.querySelector(`[data-beacon="${index}"]`);tile.classList.remove('pulse-beacon');void tile.offsetWidth;tile.classList.add('pulse-beacon');
      OfficeGame.sound('success');status(`${coordinate(state.x,state.y)} 信标点亮！顶部 ${R.ORIENTATIONS[state.orientation].top} 与目标一致。`,'success');
    } else {
      OfficeGame.sound('tap');
      const beacon=level.beacons.find((b,i)=>b.x===state.x&&b.y===state.y&&!(state.lit&(1<<i)));
      if(beacon)status(`信标需要顶面 ${beacon.top}，当前是 ${R.ORIENTATIONS[state.orientation].top}。继续翻滚调整朝向后再回来。`,'notice');
      else if(state.x===level.goal.x&&state.y===level.goal.y) {
        const missing=level.beacons.length-popcount(state.lit);
        if(missing)status(`已到终点，但还有 ${missing} 座信标未点亮。可以继续走。`,'notice');
        else if(R.ORIENTATIONS[state.orientation].top!==level.goal.top)status(`所有信标已亮。终点需要顶面 ${level.goal.top}，调整朝向后再返回。`,'notice');
      } else status(`已向${directions[route.at(-1)]}翻滚 · 顶面 ${R.ORIENTATIONS[state.orientation].top} · ${coordinate(state.x,state.y)}`);
    }
    if(R.isWon(level,state))finish();
  }
  function roll(direction) {
    if(blocked())return;
    const next=R.move(level,state,direction);
    if(!next) {OfficeGame.sound('error');status('这个方向是障碍或棋盘边缘，换一个方向。','notice');nodes.scene.classList.remove('shake');void nodes.scene.offsetWidth;nodes.scene.classList.add('shake');return;}
    clearHint();busy=true;updateControls();status(`向${directions[direction]}翻滚中…`);
    const previous=state,currentEpoch=++epoch;
    const duration=window.matchMedia('(prefers-reduced-motion: reduce)').matches?120:360;
    const [dx,dy]=R.DELTA[direction];const start=performance.now();
    function tick(now) {
      if(currentEpoch!==epoch)return;
      const t=Math.min(1,(now-start)/duration);
      const ease=t*t*(3-2*t);const angle=ease*Math.PI/2;
      const travel=cell*.5*(1-Math.cos(angle)+Math.sin(angle));
      const height=cell*.5*(Math.cos(angle)+Math.sin(angle));
      nodes.cube.style.transform=`translate3d(${(previous.x+.5)*cell+dx*travel}px,${(previous.y+.5)*cell+dy*travel}px,${height}px)`;
      const rotation=direction==='east'?`rotateY(${ease*90}deg)`:direction==='west'?`rotateY(${-ease*90}deg)`:direction==='north'?`rotateX(${ease*90}deg)`:`rotateX(${-ease*90}deg)`;
      nodes.body.style.transform=rotation+' '+matrix(previous.orientation);
      nodes.shadow.style.transform=`translate3d(${previous.x*cell+dx*travel}px,${previous.y*cell+dy*travel}px,3px)`;
      if(t<1)frame=requestAnimationFrame(tick);
      else {state=next;history.push({...state});route.push(direction);busy=false;renderState();landed(previous);}
    }
    frame=requestAnimationFrame(tick);
  }
  function finish() {
    solved=true;clearHint();nodes.scene.classList.add('won');updateControls();
    const earned=R.score(level,state.steps,hints);scores[levelIndex]=Math.max(scores[levelIndex],earned);
    const total=scores.reduce((a,b)=>a+b,0);OfficeGame.saveBest(total);
    updateProgress();
    status('归航成功。全部信标已点亮，位置与顶面都已对齐。','success');
    const currentEpoch=epoch;const finishedAll=scores.every(Boolean);
    winTimer=setTimeout(()=>{
      if(currentEpoch!==epoch||!solved)return;
      const indices=tierIndices(),tierComplete=indices.every(index=>scores[index]>0);
      const nextIndex=indices.slice(tierPosition()+1).find(index=>!scores[index])??indices.find(index=>!scores[index]);
      const currentTier=R.DIFFICULTIES.findIndex(item=>item.value===difficulty);
      const nextTier=R.DIFFICULTIES[currentTier+1]||R.DIFFICULTIES.find(item=>R.LEVELS.some((candidate,index)=>candidate.difficulty===item.value&&!scores[index]))||R.DIFFICULTIES[0];
      OfficeGame.complete({
        title:finishedAll?'四档归航全部完成':tierComplete?tierInfo().label+' · 三题完成':level.title+' · 归航成功',
        text:`${tierInfo().label}第 ${tierPosition()+1}/3 题：${state.steps} 步 / 最少 ${level.par} 步，使用 ${hints} 次提示。${finishedAll?'十二条轨道全部点亮！总得分 '+total+'。':'本题得分 '+earned+'，累计 '+total+'。'}`,
        score:finishedAll?total:earned,
        nextLabel:finishedAll?'重新挑战简单档':tierComplete?'进入'+nextTier.label+'档':'继续本档下一题',
        onNext:()=>{if(finishedAll)setDifficulty('easy');else if(tierComplete)setDifficulty(nextTier.value);else loadLevel(nextIndex);}
      });
    },550);
  }
  function undo() {
    if(!started||solved||$('gameMain').inert)return;
    const wasRolling=busy;
    cancelAnimation();
    if(wasRolling){renderState();status('已取消本次翻滚，回到刚才的位置。');return;}
    if(history.length<2){placeCube(state);updateControls();status('已经回到起点。');return;}
    history=R.undo(history);state={...history.at(-1)};route.pop();renderState();OfficeGame.sound('tap');status('已撤销一步，位置、朝向和信标同步回退。');
  }
  function hint() {
    if(blocked())return;
    const path=R.solve(level,state);
    if(!path||!path.length){status('当前已完成归航。');return;}
    hints++;clearHint();const direction=path[0];const next=R.move(level,state,direction);
    const button=document.querySelector(`[data-direction="${direction}"]`);button.classList.add('hinted');OfficeGame.hint(button);
    status(`建议向${directions[direction]}翻滚：顶面会变为 ${R.ORIENTATIONS[next.orientation].top}。从当前位置最少还需 ${path.length} 步。`);
    button.scrollIntoView({block:'nearest',behavior:'smooth'});
  }
  R.DIFFICULTIES.forEach(item=>{const option=document.createElement('option');option.value=item.value;option.textContent=item.label;$('difficultySelect').append(option);});
  document.querySelectorAll('[data-direction]').forEach(button=>button.addEventListener('click',()=>roll(button.dataset.direction)));
  $('undoButton').addEventListener('click',undo);
  $('resetButton').addEventListener('click',()=>{if(started&&!$('gameMain').inert){OfficeGame.sound('tap');loadLevel(levelIndex);}});
  $('hintButton').addEventListener('click',hint);
  $('levelSelect').addEventListener('change',event=>{if(started&&!$('gameMain').inert)loadLevel(Number(event.target.value));});
  $('boardSizeSelect').addEventListener('change',event=>{boardSize=Number(event.target.value);loadLevel(levelIndex);});
  $('difficultySelect').addEventListener('change',event=>{if(started&&!$('gameMain').inert)setDifficulty(event.target.value);});
  document.addEventListener('keydown',event=>{
    if(blocked()||event.repeat||event.ctrlKey||event.altKey||event.metaKey||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;
    const keys={ArrowUp:'north',w:'north',W:'north',ArrowRight:'east',d:'east',D:'east',ArrowDown:'south',s:'south',S:'south',ArrowLeft:'west',a:'west',A:'west'};
    if(keys[event.key]){event.preventDefault();roll(keys[event.key]);}
    else if(event.key==='z'||event.key==='Z'){event.preventDefault();undo();}
  });
  new ResizeObserver(updateSize).observe(nodes.scene);
  loadLevel(levelIndex);
  OfficeGame.init({id:'cube-voyage',title:'立方归航',kicker:'项目组办公室 · 空间与朝向',intro:'每一次翻滚都改变你的位置，也改变朝上的数字。四档各三题，从单信标短路径，到四信标与朝向闭环。',steps:['用方向键、WASD 或控制盘，每次翻滚 90° 前进一格。','顶面数字与青色信标一致时点亮；不匹配可以继续调整。','全部点亮后，以终点要求的顶面归航。支持撤销和下一步提示。'],difficultyPicker:{value:difficulty,onChange:setDifficulty,options:R.DIFFICULTIES},onStart:()=>{started=true;loadLevel(levelIndex);}});
  function addModePicker(container, isModal) {
    const label=document.createElement('label'); label.textContent='游戏人数 '; label.style.cssText=isModal?'display:block;margin:16px auto;color:#b5e8fa;text-align:center':'color:#b5e8fa';
    const select=document.createElement('select'); select.setAttribute('aria-label','游戏人数'); select.style.cssText='padding:8px;background:#142b3d;color:white;border:1px solid #42627b;border-radius:6px';
    for(let n=1;n<=4;n++){const option=document.createElement('option');option.value=n;option.textContent=n+' 人'+(n===1?'（单人）':'（合作）');select.append(option);}
    select.addEventListener('change',()=>{if(select.value!=='1')location.href='coop.html?players='+select.value;}); label.append(select);if(isModal)container.insertBefore(label,container.querySelector('.office-difficulty'));else container.append(label);
  }
  addModePicker(document.querySelector('.office-modal-card'),true);
  addModePicker(document.querySelector('.office-nav'),false);
  const sizeLabel=document.createElement('label');
  sizeLabel.textContent='棋盘大小 ';
  sizeLabel.style.cssText='display:block;margin:12px auto;color:#b5e8fa;text-align:center';
  const startSize=$('boardSizeSelect').cloneNode(true);
  startSize.id='startBoardSizeSelect';
  startSize.setAttribute('aria-label','开始前选择棋盘大小');
  startSize.style.cssText='padding:8px;background:#142b3d;color:white;border:1px solid #42627b;border-radius:6px';
  startSize.addEventListener('change',()=>{ $('boardSizeSelect').value=startSize.value; $('boardSizeSelect').dispatchEvent(new Event('change')); });
  sizeLabel.append(startSize);
  const startCard=document.querySelector('.office-modal-card');
  startCard.insertBefore(sizeLabel,startCard.querySelector('.office-difficulty'));
  OfficeGame.setLevel(tierPosition()+1,3);
})();
