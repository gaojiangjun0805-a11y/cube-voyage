(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CubeVoyage = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const DIRECTIONS = ['north', 'east', 'south', 'west'];
  const DELTA = { north: [0,-1], east: [1,0], south: [0,1], west: [-1,0] };
  const OPPOSITE = { north: 'south', south: 'north', east: 'west', west: 'east' };
  const BASE = { top: 1, bottom: 6, north: 2, south: 5, east: 3, west: 4 };
  function rotate(o, direction) {
    if (direction === 'north') return {top:o.south,bottom:o.north,north:o.top,south:o.bottom,east:o.east,west:o.west};
    if (direction === 'south') return {top:o.north,bottom:o.south,north:o.bottom,south:o.top,east:o.east,west:o.west};
    if (direction === 'east') return {top:o.west,bottom:o.east,north:o.north,south:o.south,east:o.top,west:o.bottom};
    if (direction === 'west') return {top:o.east,bottom:o.west,north:o.north,south:o.south,east:o.bottom,west:o.top};
    throw new RangeError('无效方向');
  }
  const orientationKey = o => [o.top,o.bottom,o.north,o.south,o.east,o.west].join(',');
  const ORIENTATIONS = [{...BASE}];
  const orientationMap = new Map([[orientationKey(BASE),0]]);
  for (let index=0; index<ORIENTATIONS.length; index++) {
    for (const direction of DIRECTIONS) {
      const next = rotate(ORIENTATIONS[index],direction);
      const key = orientationKey(next);
      if (!orientationMap.has(key)) { orientationMap.set(key, ORIENTATIONS.length); ORIENTATIONS.push(next); }
    }
  }
  const ROLLS = ORIENTATIONS.map(o => Object.fromEntries(DIRECTIONS.map(d => [d,orientationMap.get(orientationKey(rotate(o,d)))])));
  function rollOrientation(index,direction) {
    if (!ROLLS[index] || !DIRECTIONS.includes(direction)) throw new RangeError('无效朝向或方向');
    return ROLLS[index][direction];
  }
  const DIFFICULTIES = [
    {value:'easy',label:'简单',description:'单信标 · 3×3 · 最短 3–7 步'},
    {value:'medium',label:'中等',description:'双信标 · 路线与朝向 · 10–14 步'},
    {value:'hard',label:'难',description:'三信标与障碍 · 19–23 步'},
    {value:'expert',label:'极难',description:'四信标闭环 · 26–32 步'}
  ];
  const LEVELS = [
  {
    "width": 3,
    "height": 3,
    "start": {
      "x": 0,
      "y": 2
    },
    "obstacles": [],
    "beacons": [
      {
        "x": 1,
        "y": 2,
        "top": 4
      }
    ],
    "goal": {
      "x": 2,
      "y": 1,
      "top": 5
    },
    "par": 3,
    "title": "初次点火",
    "brief": "先向右翻滚，观察顶部数字变化。点亮青色信标后，以指定顶面抵达红色终点。",
    "id": "easy-1",
    "difficulty": "easy",
    "geometricLowerBound": 3
  },
  {
    "width": 3,
    "height": 3,
    "start": {
      "x": 0,
      "y": 2
    },
    "obstacles": [],
    "beacons": [
      {
        "x": 2,
        "y": 0,
        "top": 1
      }
    ],
    "goal": {
      "x": 2,
      "y": 1,
      "top": 5
    },
    "par": 5,
    "geometricLowerBound": 5,
    "id": "easy-2",
    "difficulty": "easy",
    "title": "转角校准",
    "brief": "同一个格子，从不同方向进入，顶面也不同。试着先想好最后一步应该朝哪边滚。"
  },
  {
    "width": 3,
    "height": 3,
    "start": {
      "x": 0,
      "y": 2
    },
    "obstacles": [],
    "beacons": [
      {
        "x": 0,
        "y": 0,
        "top": 3
      }
    ],
    "goal": {
      "x": 1,
      "y": 2,
      "top": 5
    },
    "par": 7,
    "geometricLowerBound": 5,
    "id": "easy-3",
    "difficulty": "easy",
    "title": "回路入门",
    "brief": "用短回路调整朝向，再回到信标。观察展开图，预判下一步会朝上的数字。"
  },
  {
    "width": 3,
    "height": 3,
    "start": {
      "x": 0,
      "y": 2
    },
    "obstacles": [],
    "beacons": [
      {
        "x": 1,
        "y": 0,
        "top": 3
      },
      {
        "x": 2,
        "y": 2,
        "top": 1
      }
    ],
    "goal": {
      "x": 2,
      "y": 0,
      "top": 3
    },
    "par": 10,
    "title": "双星接力",
    "brief": "两座信标都要点亮。已点亮的信标会保留，经过它时不必再次对齐。",
    "id": "medium-1",
    "difficulty": "medium",
    "geometricLowerBound": 6
  },
  {
    "width": 4,
    "height": 3,
    "start": {
      "x": 0,
      "y": 2
    },
    "obstacles": [
      {
        "x": 1,
        "y": 1
      }
    ],
    "beacons": [
      {
        "x": 3,
        "y": 2,
        "top": 3
      },
      {
        "x": 3,
        "y": 1,
        "top": 6
      }
    ],
    "goal": {
      "x": 2,
      "y": 2,
      "top": 4
    },
    "par": 10,
    "title": "绕过断层",
    "brief": "斜纹格无法进入。利用开阔区域旋转立方体，再从正确方向进入信标。",
    "id": "medium-2",
    "difficulty": "medium",
    "geometricLowerBound": 6
  },
  {
    "width": 4,
    "height": 4,
    "start": {
      "x": 0,
      "y": 3
    },
    "obstacles": [
      {
        "x": 1,
        "y": 1
      },
      {
        "x": 2,
        "y": 2
      }
    ],
    "beacons": [
      {
        "x": 3,
        "y": 0,
        "top": 3
      },
      {
        "x": 2,
        "y": 0,
        "top": 1
      }
    ],
    "goal": {
      "x": 2,
      "y": 1,
      "top": 3
    },
    "par": 14,
    "title": "折返轨道",
    "brief": "最短的平面路线未必有正确朝向。绕行和折返，可能是归航所需的一部分。",
    "id": "medium-3",
    "difficulty": "medium",
    "geometricLowerBound": 8
  },
  {
    "width": 4,
    "height": 4,
    "start": {
      "x": 0,
      "y": 3
    },
    "obstacles": [
      {
        "x": 1,
        "y": 1
      },
      {
        "x": 2,
        "y": 1
      }
    ],
    "beacons": [
      {
        "x": 0,
        "y": 2,
        "top": 4
      },
      {
        "x": 1,
        "y": 0,
        "top": 6
      },
      {
        "x": 1,
        "y": 2,
        "top": 4
      }
    ],
    "goal": {
      "x": 3,
      "y": 1,
      "top": 4
    },
    "par": 19,
    "title": "三点共振",
    "brief": "三座信标分布在不同通道。安排访问顺序，减少重复调整朝向的步数。",
    "id": "hard-1",
    "difficulty": "hard",
    "geometricLowerBound": 9
  },
  {
    "width": 5,
    "height": 4,
    "start": {
      "x": 0,
      "y": 3
    },
    "obstacles": [
      {
        "x": 1,
        "y": 2
      },
      {
        "x": 3,
        "y": 1
      },
      {
        "x": 3,
        "y": 2
      }
    ],
    "beacons": [
      {
        "x": 4,
        "y": 1,
        "top": 1
      },
      {
        "x": 1,
        "y": 0,
        "top": 2
      },
      {
        "x": 2,
        "y": 1,
        "top": 6
      }
    ],
    "goal": {
      "x": 3,
      "y": 3,
      "top": 2
    },
    "par": 23,
    "title": "长廊迁移",
    "brief": "窄长通道限制进入方向。先规划转角前的顶面，再穿过障碍间的通路。",
    "id": "hard-2",
    "difficulty": "hard",
    "geometricLowerBound": 13
  },
  {
    "width": 5,
    "height": 4,
    "start": {
      "x": 0,
      "y": 3
    },
    "obstacles": [
      {
        "x": 1,
        "y": 1
      },
      {
        "x": 2,
        "y": 1
      },
      {
        "x": 3,
        "y": 2
      }
    ],
    "beacons": [
      {
        "x": 3,
        "y": 0,
        "top": 4
      },
      {
        "x": 0,
        "y": 2,
        "top": 1
      },
      {
        "x": 3,
        "y": 1,
        "top": 6
      }
    ],
    "goal": {
      "x": 1,
      "y": 3,
      "top": 6
    },
    "par": 23,
    "title": "交叉返航",
    "brief": "障碍把棋盘分成相连回路。把位置、朝向和已亮信标一起推演，最后校准终点。",
    "id": "hard-3",
    "difficulty": "hard",
    "geometricLowerBound": 13
  },
  {
    "width": 4,
    "height": 4,
    "start": {
      "x": 0,
      "y": 3
    },
    "obstacles": [
      {
        "x": 1,
        "y": 1
      },
      {
        "x": 2,
        "y": 2
      }
    ],
    "beacons": [
      {
        "x": 0,
        "y": 2,
        "top": 1
      },
      {
        "x": 2,
        "y": 0,
        "top": 1
      },
      {
        "x": 0,
        "y": 1,
        "top": 3
      },
      {
        "x": 1,
        "y": 3,
        "top": 2
      }
    ],
    "goal": {
      "x": 1,
      "y": 2,
      "top": 1
    },
    "par": 26,
    "geometricLowerBound": 12,
    "id": "expert-1",
    "difficulty": "expert",
    "title": "四星闭环",
    "brief": "四座信标挤在紧凑回路里。先规划访问顺序，再用闭环翻滚调整朝向。"
  },
  {
    "width": 5,
    "height": 4,
    "start": {
      "x": 0,
      "y": 3
    },
    "obstacles": [
      {
        "x": 1,
        "y": 2
      },
      {
        "x": 3,
        "y": 1
      },
      {
        "x": 3,
        "y": 2
      }
    ],
    "beacons": [
      {
        "x": 4,
        "y": 3,
        "top": 5
      },
      {
        "x": 2,
        "y": 2,
        "top": 1
      },
      {
        "x": 0,
        "y": 1,
        "top": 3
      },
      {
        "x": 1,
        "y": 0,
        "top": 4
      }
    ],
    "goal": {
      "x": 1,
      "y": 3,
      "top": 3
    },
    "par": 29,
    "geometricLowerBound": 13,
    "id": "expert-2",
    "difficulty": "expert",
    "title": "反向入口",
    "brief": "四座信标必须从合适方向进入。利用窄廊两侧的回路，带着正确顶面折返。"
  },
  {
    "width": 5,
    "height": 4,
    "start": {
      "x": 0,
      "y": 3
    },
    "obstacles": [
      {
        "x": 1,
        "y": 1
      },
      {
        "x": 2,
        "y": 1
      },
      {
        "x": 3,
        "y": 2
      }
    ],
    "beacons": [
      {
        "x": 1,
        "y": 0,
        "top": 5
      },
      {
        "x": 4,
        "y": 0,
        "top": 3
      },
      {
        "x": 2,
        "y": 2,
        "top": 3
      },
      {
        "x": 4,
        "y": 2,
        "top": 3
      }
    ],
    "goal": {
      "x": 0,
      "y": 1,
      "top": 2
    },
    "par": 32,
    "geometricLowerBound": 14,
    "id": "expert-3",
    "difficulty": "expert",
    "title": "终极归航",
    "brief": "每条绕行都会改变后续朝向。点亮四座信标只是第一步，终点还需要准确顶面。"
  }
];
  function levelsFor(difficulty) { return LEVELS.filter(level=>level.difficulty===difficulty); }
  function initialState(level) { return {x:level.start.x,y:level.start.y,orientation:level.start.orientation || 0,lit:0,steps:0}; }
  function isOpen(level,x,y) { return x>=0 && y>=0 && x<level.width && y<level.height && !level.obstacles.some(b => b.x===x && b.y===y); }
  function move(level,state,direction) {
    if (!DIRECTIONS.includes(direction)) return null;
    const [dx,dy] = DELTA[direction];
    const x=state.x+dx, y=state.y+dy;
    if (!isOpen(level,x,y)) return null;
    const orientation=rollOrientation(state.orientation,direction);
    let lit=state.lit;
    level.beacons.forEach((b,index) => { if (b.x===x && b.y===y && b.top===ORIENTATIONS[orientation].top) lit |= 1<<index; });
    return {x,y,orientation,lit,steps:state.steps+1};
  }
  function isWon(level,state) { return state.x===level.goal.x && state.y===level.goal.y && ORIENTATIONS[state.orientation].top===level.goal.top && state.lit===(1<<level.beacons.length)-1; }
  function solveDetailed(level,start=initialState(level)) {
    const stateLimit=level.width*level.height*24*(1<<level.beacons.length);
    if (isWon(level,start)) return {path:[],visited:1,expanded:0,stateLimit};
    const key=s => ((s.lit*24+s.orientation)*level.height+s.y)*level.width+s.x;
    const nodes=[{state:start,parent:-1,direction:null}];
    const visited=new Uint8Array(stateLimit);
    visited[key(start)]=1;
    for(let cursor=0;cursor<nodes.length;cursor++) {
      for(const direction of DIRECTIONS) {
        const state=move(level,nodes[cursor].state,direction);
        if(!state || visited[key(state)]) continue;
        const index=nodes.length;
        visited[key(state)]=1;
        nodes.push({state,parent:cursor,direction});
        if(isWon(level,state)) {
          const path=[];
          let node=index;
          while(nodes[node].parent!==-1) { path.push(nodes[node].direction); node=nodes[node].parent; }
          return {path:path.reverse(),visited:nodes.length,expanded:cursor+1,stateLimit};
        }
      }
    }
    return {path:null,visited:nodes.length,expanded:nodes.length,stateLimit};
  }
  function solve(level,start=initialState(level)) { return solveDetailed(level,start).path; }
  function replay(level,directions,start=initialState(level)) {
    const states=[{...start}];
    for(const direction of directions) { const next=move(level,states[states.length-1],direction); if(!next) return null; states.push(next); }
    return states;
  }
  function undo(history) { return history.length>1 ? history.slice(0,-1) : history.slice(); }
  function score(level,steps,hints) { return Math.max(200,1000-Math.max(0,steps-level.par)*35-hints*70); }
  function matrix(index) {
    const o=ORIENTATIONS[index];
    const vectors={east:[1,0,0],west:[-1,0,0],south:[0,1,0],north:[0,-1,0],top:[0,0,1],bottom:[0,0,-1]};
    const axis=number => vectors[Object.keys(o).find(key=>o[key]===number)];
    const x=axis(3),y=axis(5),z=axis(1);
    return [x[0],x[1],x[2],0,y[0],y[1],y[2],0,z[0],z[1],z[2],0,0,0,0,1];
  }
  return {DIRECTIONS,DELTA,OPPOSITE,BASE,ORIENTATIONS,DIFFICULTIES,LEVELS,levelsFor,rollOrientation,initialState,isOpen,move,isWon,solve,solveDetailed,replay,undo,score,matrix};
});
