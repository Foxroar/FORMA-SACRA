// Section parameters run from zero to one on a line, circle, or circular arc.
const SectionGeometry = (() => {
  const tau = 2 * Math.PI, eps = 1e-9;
  const wrap = t => ((t % 1) + 1) % 1;
  const clamp = t => Math.max(0, Math.min(1, t));
  const cross = (a, b) => a.x*b.y - a.y*b.x;
  const sub = (a, b) => ({x: a.x-b.x, y: a.y-b.y});
  const dot = (a, b) => a.x*b.x + a.y*b.y;
  const distance = (a, b) => Math.hypot(a.x-b.x, a.y-b.y);
  const angle = (c, p) => Math.atan2(p.y-c.y, p.x-c.x);

  function arc(shape) {
    if (shape.type === 'circle') return {c: shape.c, r: shape.r, start: 0, sweep: tau, loop: true};
    if (shape.type !== 'path' || ![1, -1].includes(shape.arcDirection) || !(shape.r > 0) || !shape.c || !(shape.points?.length >= 2)) return null;
    const start = angle(shape.c, shape.points[0]), end = angle(shape.c, shape.points.at(-1));
    const sign = Math.sign(shape.arcDirection);
    return {c: shape.c, r: shape.r, start, sweep: sign*tau*wrap(sign*(end-start)/tau)};
  }
  function at(edge, t) {
    if (!edge.c) return {x: edge.a.x+(edge.b.x-edge.a.x)*t, y: edge.a.y+(edge.b.y-edge.a.y)*t};
    const a = edge.start + edge.sweep*t;
    return {x: edge.c.x+edge.r*Math.cos(a), y: edge.c.y+edge.r*Math.sin(a)};
  }
  function parameter(edge, p) {
    if (edge.c) {
      const f = wrap(Math.sign(edge.sweep)*(angle(edge.c,p)-edge.start)/tau);
      return (f > 1-eps ? 0 : f)*tau/Math.abs(edge.sweep);
    }
    const v = sub(edge.b,edge.a);
    return dot(sub(p,edge.a),v)/(dot(v,v) || 1);
  }
  function nearest(edge, p) {
    let t = parameter(edge,p);
    if (edge.c && t > 1) t = distance(p,at(edge,0)) < distance(p,at(edge,1)) ? 0 : 1;
    t = clamp(t);
    return {t, distance: distance(p,at(edge,t))};
  }
  function crossings(e, f) {
    let points;
    if (e.c && f.c) {
      const d = distance(e.c,f.c);
      if (!d || d > e.r+f.r || d < Math.abs(e.r-f.r)) {
        points = !d && e.r === f.r && !(e.loop && f.loop)
          ? [e, f].filter(edge => !edge.loop).flatMap(edge => [at(edge, 0), at(edge, 1)]) : [];
      } else {
        const u = (f.c.x-e.c.x)/d, v = (f.c.y-e.c.y)/d;
        const a = (d + (e.r-f.r)*(e.r+f.r)/d)/2;
        const h = Math.sqrt(Math.max(0,(e.r-a)*(e.r+a)));
        const x = e.c.x+a*u, y = e.c.y+a*v;
        points = [{x:x-h*v,y:y+h*u},{x:x+h*v,y:y-h*u}];
      }
    } else if (e.c || f.c) {
      const circle=e.c?e:f, line=e.c?f:e, v=sub(line.b,line.a), len=Math.hypot(v.x,v.y);
      if (!len) return [];
      const delta=sub(circle.c,line.a), perp=cross(delta,v)/len;
      if (Math.abs(perp)>circle.r) return [];
      const mid=dot(delta,v)/(len*len), half=Math.sqrt(Math.max(0,(circle.r-perp)*(circle.r+perp)))/len;
      points=[at(line,mid-half),at(line,mid+half)];
    } else {
      const u=sub(e.b,e.a), v=sub(f.b,f.a), delta=sub(f.a,e.a), det=cross(u,v);
      if (!dot(u,u) || !dot(v,v)) return [];
      if (Math.abs(det)<=1e-12*Math.hypot(u.x,u.y)*Math.hypot(v.x,v.y)) {
        if (Math.abs(cross(delta,u))>eps*Math.max(1,dot(u,u))) return [];
        points=[e.a,e.b,f.a,f.b];
      } else points=[at(e,cross(delta,v)/det)];
    }
    return points.filter(p => [e,f].every(edge => {
      const t=parameter(edge,p); return Number.isFinite(t) && t>=-eps && t<=1+eps;
    }));
  }
  function sectionAt(edge, t, others) {
    const values = edge.loop ? [] : [0,1];
    for (const other of others) {
      if (other === edge) continue;
      for (const p of crossings(edge,other)) values.push(clamp(parameter(edge,p)));
    }
    values.sort((a,b)=>a-b);
    const cuts = values.filter((v,i)=>!i || v-values[i-1]>eps);
    if (cuts.length<2) return [0,1];
    const next = cuts.findIndex(v=>v>t+eps);
    if (next>0) return [cuts[next-1],cuts[next]];
    if (edge.loop) return [cuts.at(-1),cuts[0]+1];
    return next===0 ? [cuts[0],cuts[1]] : cuts.slice(-2);
  }
  function complement(intervals, loop) {
    const runs=intervals.flatMap(([a,b])=>b>1 ? [[a,1],[0,b-1]] : [[a,b]]).sort((a,b)=>a[0]-b[0]);
    const gaps=[]; let start=0;
    for (const [a,b] of runs) {
      if (a>start+eps) gaps.push([start,a]);
      start=Math.max(start,b);
    }
    if (start<1-eps) gaps.push([start,1]);
    if (loop && gaps.length>1 && gaps[0][0]===0 && gaps.at(-1)[1]===1) {
      const first=gaps.shift(); gaps.at(-1)[1]=1+first[1];
    }
    return gaps;
  }
  function piece(edge, a, b, shape) {
    const style={layerId:shape.layerId, color:shape.color, width:shape.width};
    if (!edge.c) return {...style,type:shape.type==='measure'?'measure':'line',a:at(edge,a),b:at(edge,b)};
    if (edge.loop && Math.abs(b-a)>=1-eps) return {...style,type:'circle',c:{...edge.c},r:edge.r};
    const steps=Math.max(2,Math.ceil(Math.abs((b-a)*edge.sweep)/(Math.PI/60)));
    return {...style,type:'path',name:'Circular arc',closed:false,c:{...edge.c},r:edge.r,arcDirection:Math.sign((b-a)*edge.sweep),
      points:Array.from({length:steps+1},(_,i)=>at(edge,a+(b-a)*i/steps))};
  }
  function lens(a,b) {
    const ea=arc(a), eb=arc(b), d=distance(a.c,b.c);
    if (!(d>Math.abs(a.r-b.r) && d<a.r+b.r)) return null;
    const [p,q]=crossings(ea,eb);
    if (!q || distance(p,q)<=eps*Math.max(a.r,b.r)) return null;
    return [[ea,q,p],[eb,p,q]].map(([edge,from,to])=>{
      const start=parameter(edge,from), end=parameter(edge,to);
      return [start,end<=start?end+1:end];
    });
  }
  function extrema(edge) {
    const points = [at(edge, 0), at(edge, 1)];
    for (let quarter = 0; quarter < 4; quarter++) {
      const theta = quarter * Math.PI / 2;
      const point = { x: edge.c.x + edge.r * Math.cos(theta), y: edge.c.y + edge.r * Math.sin(theta) };
      if (parameter(edge, point) <= 1 + eps) points.push(point);
    }
    return points;
  }
  function cubics(edge) {
    const count = Math.ceil(Math.abs(edge.sweep) / (Math.PI / 12));
    const step = edge.sweep / count;
    const factor = 4 / 3 * Math.tan(step / 4) * edge.r;
    return Array.from({ length: count }, (_, i) => {
      const start = edge.start + step * i, end = start + step;
      const a = at(edge, i / count), b = at(edge, (i + 1) / count);
      return [{ x: a.x - factor * Math.sin(start), y: a.y + factor * Math.cos(start) },
        { x: b.x + factor * Math.sin(end), y: b.y - factor * Math.cos(end) }, b];
    });
  }
  function boundedFace(edges, cursor) {
    const candidates = [], nodes = new Map(), halfEdges = [];
    const key = p => `${Math.round(p.x * 1e7)},${Math.round(p.y * 1e7)}`;
    const cuts = edges.map(edge => edge.loop ? [] : [0, 1]);
    for (let i = 0; i < edges.length; i++) {
      for (let j = i + 1; j < edges.length; j++) {
        for (const p of crossings(edges[i], edges[j])) {
          cuts[i].push(clamp(parameter(edges[i], p)));
          cuts[j].push(clamp(parameter(edges[j], p)));
        }
      }
    }
    const unique = new Set();
    edges.forEach((edge, i) => {
      const values = cuts[i].sort((a,b)=>a-b).filter((v,j,all)=>!j || v-all[j-1]>eps);
      if (edge.loop && values.length < 2) {
        if (distance(edge.c,cursor) < edge.r) candidates.push({ area:Math.PI*edge.r**2, runs:[{edge,a:0,b:1}] });
        return;
      }
      if (edge.loop) values.push(values[0]+1);
      for (let j=1; j<values.length; j++) {
        const a=values[j-1], b=values[j], ka=key(at(edge,a)), kb=key(at(edge,b));
        const id=[...[ka,kb].sort(),key(at(edge,(a+b)/2))].join('/');
        if (ka===kb || unique.has(id)) continue;
        unique.add(id);
        const make = (from,to,lo,hi) => {
          const start=at(edge,lo);
          const direction=edge.c ? edge.start+edge.sweep*lo+Math.sign((hi-lo)*edge.sweep)*Math.PI/2
            : angle(start,at(edge,hi));
          const half={edge,a:lo,b:hi,from,to,angle:Math.atan2(Math.sin(direction),Math.cos(direction))};
          if (!nodes.has(from)) nodes.set(from,[]);
          nodes.get(from).push(half);
          halfEdges.push(half);
          return half;
        };
        const first=make(ka,kb,a,b), second=make(kb,ka,b,a);
        first.twin=second; second.twin=first;
      }
    });
    for (const group of nodes.values()) group.sort((a,b)=>a.angle-b.angle);
    const seen = new Set();
    for (const first of halfEdges) {
      if (seen.has(first)) continue;
      const runs=[], polygon=[];
      let current=first, area=0;
      do {
        seen.add(current); runs.push(current);
        const {edge,a,b}=current, p=at(edge,a), q=at(edge,b);
        const sweep=edge.c ? edge.sweep*(b-a) : 0;
        area += cross(p,q)/2 + (edge.c ? edge.r**2*(sweep-Math.sin(sweep))/2 : 0);
        const steps=Math.max(1,Math.ceil(Math.abs(sweep)/(Math.PI/120)));
        for (let j=0;j<steps;j++) polygon.push(at(edge,a+(b-a)*j/steps));
        const outgoing=nodes.get(current.to);
        current=outgoing[(outgoing.indexOf(current.twin)+outgoing.length-1)%outgoing.length];
      } while (!seen.has(current));
      if (current!==first || area<=1e-8) continue;
      let inside=false;
      for (let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
        const a=polygon[i],b=polygon[j];
        if ((a.y>cursor.y)!==(b.y>cursor.y) && cursor.x < a.x+(cursor.y-a.y)*(b.x-a.x)/(b.y-a.y)) inside=!inside;
      }
      if (inside) candidates.push({area,runs});
    }
    return candidates.sort((a,b)=>a.area-b.area)[0]?.runs || [];
  }
  function nearGaps(points, tolerance) {
    const cells = new Map(), pairs = [];
    const cell = (x,y) => `${x},${y}`;
    for (const point of points) {
      const x=Math.floor(point.x/tolerance), y=Math.floor(point.y/tolerance);
      let nearest;
      for (let col=x-1;col<=x+1;col++) for (let row=y-1;row<=y+1;row++) {
        for (const other of cells.get(cell(col,row)) || []) {
          const size=distance(point,other);
          if (size>1e-5 && size<=tolerance && (!nearest || size<nearest.size)) nearest={a:point,b:other,size};
        }
      }
      if (nearest) pairs.push(nearest);
      const id=cell(x,y);
      if (!cells.has(id)) cells.set(id,[]);
      cells.get(id).push(point);
    }
    return pairs.sort((a,b)=>a.size-b.size);
  }
  function cutFindings(groups) {
    const edges=groups.flatMap((list,i)=>list.map(edge=>({edge,owner:i})));
    const overlaps=[], selfCrossings=[];
    if (edges.length>1500) return {overlaps,selfCrossings,limited:true};
    for (let i=0;i<edges.length;i++) for (let j=i+1;j<edges.length;j++) {
      const {edge:a,owner}=edges[i], {edge:b}=edges[j];
      if (!a.c && !b.c) {
        const ux=a.b.x-a.a.x, uy=a.b.y-a.a.y, vx=b.b.x-b.a.x, vy=b.b.y-b.a.y;
        const lengths=Math.hypot(ux,uy)*Math.hypot(vx,vy);
        if (lengths && Math.abs(ux*vy-uy*vx)<=lengths*1e-12) {
          const shared=crossings(a,b).filter((p,i,all)=>all.findIndex(q=>distance(p,q)<1e-8)===i);
          if (shared.length>1 && distance(shared[0],shared[1])>1e-7) {
            const p=at(a,.5), q=at(b,.5);
            const same=distance(p,q)<1e-7 && Math.abs(Math.hypot(ux,uy)-Math.hypot(vx,vy))<1e-7;
            if (!same) overlaps.push({a:shared[0],b:shared[1]});
          }
          continue;
        }
      }
      if (owner!==edges[j].owner) continue;
      for (const p of crossings(a,b)) {
        const t=parameter(a,p), u=parameter(b,p);
        if (t>eps && t<1-eps && u>eps && u<1-eps) selfCrossings.push(p);
      }
    }
    return {overlaps,selfCrossings,limited:false};
  }
  function joinPaths(paths, tolerance = 1e-8) {
    if (paths.length < 2 || paths.some(points=>points.length < 2)) return null;
    const nodes = [], entries = [];
    function nodeFor(point) {
      let index=nodes.findIndex(node=>distance(node.point,point)<=tolerance);
      if (index<0) { index=nodes.length; nodes.push({point,edges:[]}); }
      return index;
    }
    for (const points of paths) {
      const a=nodeFor(points[0]), b=nodeFor(points.at(-1)), edge={a,b,points};
      if (a===b) return null;
      entries.push(edge); nodes[a].edges.push(edge); nodes[b].edges.push(edge);
    }
    const ends=nodes.flatMap((node,i)=>node.edges.length===1?[i]:[]);
    if (nodes.some(n=>n.edges.length>2) || (ends.length!==0 && ends.length!==2)) return null;
    let node=ends[0] ?? entries[0].a;
    const visited=new Set(), points=[nodes[node].point];
    while (visited.size<entries.length) {
      const edge=nodes[node].edges.find(e=>!visited.has(e));
      if (!edge) return null;
      visited.add(edge);
      const forward=edge.a===node;
      node=forward?edge.b:edge.a;
      const run=forward?edge.points:[...edge.points].reverse();
      points.push(...run.slice(1,-1),nodes[node].point);
    }
    if (!ends.length) points.pop();
    return { points, closed:!ends.length };
  }
  return {arc, at, nearest, sectionAt, complement, piece, lens, crossings, extrema, cubics, boundedFace, nearGaps, cutFindings, joinPaths};
})();
if (typeof module !== 'undefined') module.exports = SectionGeometry;
