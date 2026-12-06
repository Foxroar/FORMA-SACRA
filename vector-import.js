const VectorImport = (() => {
  const tau = 2 * Math.PI;
  const point = (x, y) => ({ x, y });
  const finite = (...values) => values.every(Number.isFinite);
  function arc(c, r, start, sweep) {
    if (!finite(c.x, c.y, r, start, sweep) || r <= 0 || !sweep) return null;
    return SectionGeometry.piece({ c, r, start, sweep }, 0, 1, {});
  }
  function dxf(text, fallbackUnit) {
    const lines = text.replace(/^\uFEFF/, '').trimEnd().split(/\r?\n/);
    if (lines.length % 2 || lines[0].trim() !== '0') throw new Error('Choose an ASCII DXF file.');
    const records = [];
    let current;
    for (let i = 0; i < lines.length; i += 2) {
      const code = Number(lines[i].trim()), value = lines[i + 1].trim();
      if (code === 0) { current = { type: value, tags: [] }; records.push(current); }
      else current?.tags.push([code, value]);
    }
    const sourceUnit = records.flatMap(r => r.tags);
    const unitIndex = sourceUnit.findIndex(([code,value]) => code === 9 && value === '$INSUNITS');
    const unit = unitIndex < 0 ? 0 : Number(sourceUnit[unitIndex + 1]?.[1]);
    const inches = { 1: 1, 2: 12, 4: 1 / 25.4, 5: 1 / 2.54, 6: 1000 / 25.4 };
    const factor = 96 * (inches[unit] ?? inches[fallbackUnit]);
    if (!factor || (unit && !inches[unit])) throw new Error('Unsupported or missing DXF units.');
    const shapes = []; let skipped = 0, entities = false;
    for (const r of records) {
      if (r.type === 'SECTION') entities = r.tags.some(([code, v]) => code === 2 && v === 'ENTITIES');
      if (r.type === 'ENDSEC') entities = false;
      if (!entities || ['SECTION', 'EOF'].includes(r.type)) continue;
      const nonPlanar = r.tags.some(([code,value]) => ([30,31,38,210,220].includes(code) && Number(value) !== 0)
        || (code === 230 && Number(value) !== 1));
      if (nonPlanar) { skipped++; continue; }
      const field = code => Number(r.tags.find(([c]) => c === code)?.[1]);
      const c = point(field(10) * factor, -field(20) * factor), radius = field(40) * factor;
      let shape;
      if (r.type === 'LINE') shape = { type: 'line', a: c, b: point(field(11)*factor, -field(21)*factor) };
      if (r.type === 'CIRCLE' && radius > 0) shape = { type: 'circle', c, r: radius };
      if (r.type === 'ARC') {
        const a = field(50) * Math.PI / 180, b = field(51) * Math.PI / 180;
        shape = arc(c, radius, -b, ((b - a) % tau + tau) % tau);
      }
      if (r.type === 'LWPOLYLINE' && !r.tags.some(([code,v]) => code === 42 && Number(v))) {
        const xs = r.tags.filter(([code]) => code === 10), ys = r.tags.filter(([code]) => code === 20);
        shape = { type: 'path', points: xs.map(([,x],i) => point(Number(x)*factor,-Number(ys[i]?.[1])*factor)),
          closed: Boolean(field(70) & 1) };
      }
      const points = shape?.points || (shape?.a ? [shape.a,shape.b] : shape?.c ? [shape.c] : []);
      if (points.length && points.every(p => finite(p.x,p.y)) && (shape.type !== 'path' || points.length >= 2)) shapes.push(shape);
      else skipped++;
    }
    return { shapes, skipped, units: unit ? 'DXF header units' : 'assumed ' + (fallbackUnit === 4 ? 'mm' : 'in') };
  }
  function svg(text) {
    const root = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
    if (root.localName !== 'svg') throw new Error('Choose a valid SVG file.');
    const number = '[-+]?(?:[0-9]*\\.[0-9]+|[0-9]+\\.?[0-9]*)(?:[eE][-+]?[0-9]+)?';
    const nums = s => (s?.match(new RegExp(number, 'g')) || []).map(Number);
    const length = s => {
      const m = s?.trim().match(new RegExp('^(' + number + ')(px|in|mm|cm|pt)?$'));
      return m ? Number(m[1]) * ({ in:96, mm:96/25.4, cm:96/2.54, pt:96/72 }[m[2]] || 1) : null;
    };
    const view = nums(root.getAttribute('viewBox'));
    const width = length(root.getAttribute('width')), height = length(root.getAttribute('height'));
    const sx = view[2] > 0 && width ? width/view[2] : view[3] > 0 && height ? height/view[3] : 1;
    const sy = view[3] > 0 && height ? height/view[3] : sx;
    const uniform = root.getAttribute('preserveAspectRatio') !== 'none';
    const scaleX = uniform ? Math.min(sx,sy) : sx, scaleY = uniform ? scaleX : sy;
    const convert = (x,y) => point((x-(view[0] || 0))*scaleX, (y-(view[1] || 0))*scaleY);
    function straightPath(data) {
      const token = new RegExp(number + '|[a-zA-Z]', 'g');
      const tokens = data.match(token) || [];
      if (data.replace(token,'').replace(/[\s,]/g,'') || !/^[Mm]$/.test(tokens[0] || '')) return null;
      let i=0, x=0, y=0, command, closed=false;
      const points=[];
      while (i<tokens.length) {
        if (/^[a-zA-Z]$/.test(tokens[i])) command=tokens[i++];
        const op=command?.toUpperCase(), relative=command!==op;
        if (op==='Z' && i===tokens.length) { closed=true; break; }
        if (!['M','L','H','V'].includes(op) || op==='M' && points.length) return null;
        const size=op==='M'||op==='L'?2:1, values=tokens.slice(i,i+size).map(Number);
        if (values.length!==size || !finite(...values)) return null;
        i+=size;
        if (op!=='V') x=(relative?x:0)+values[0];
        if (op!=='H') y=(relative?y:0)+values[size-1];
        points.push(convert(x,y));
        if (op==='M') command=relative?'l':'L';
      }
      return points.length>=2 ? {type:'path',points,closed} : null;
    }
    const shapes = []; let skipped = 0;
    for (const node of root.querySelectorAll('line,circle,polyline,polygon,rect,path,ellipse,use,text,image')) {
      const tag = node.localName;
      if (node.closest('defs,clipPath,mask,pattern,symbol')) continue;
      let unsupported = false;
      for (let parent=node; parent && parent!==root.parentElement; parent=parent.parentElement) {
        if (parent.hasAttribute('transform') || parent.hasAttribute('clip-path') || parent.hasAttribute('mask') ||
            parent.getAttribute('display') === 'none' || parent.getAttribute('visibility') === 'hidden' ||
            (parent !== root && parent.localName === 'svg')) unsupported = true;
      }
      if (unsupported) { skipped++; continue; }
      const n = (key, fallback=0) => node.hasAttribute(key) ? length(node.getAttribute(key)) ?? NaN : fallback;
      let shape;
      if (tag === 'line') shape = { type:'line', a:convert(n('x1'),n('y1')), b:convert(n('x2'),n('y2')) };
      if (tag === 'circle' && n('r') > 0 && Math.abs(scaleX-scaleY)<1e-10) shape = { type:'circle', c:convert(n('cx'),n('cy')), r:n('r')*scaleX };
      if (tag === 'rect' && !n('rx') && !n('ry') && n('width')>0 && n('height')>0) {
        const x=n('x'), y=n('y'), w=n('width'), h=n('height');
        shape={type:'path',closed:true,points:[convert(x,y),convert(x+w,y),convert(x+w,y+h),convert(x,y+h)]};
      }
      if (tag === 'polygon' || tag === 'polyline') {
        const coordinates=nums(node.getAttribute('points'));
        if (coordinates.length%2===0 && coordinates.length>=4) shape={type:'path',closed:tag==='polygon',
          points:Array.from({length:coordinates.length/2},(_,i)=>convert(coordinates[2*i],coordinates[2*i+1]))};
      }
      if (tag === 'path') {
        const data=node.getAttribute('d') || '';
        shape=straightPath(data);
        const m=data.replace(/,/g,' ').match(new RegExp('^\\s*M\\s*('+number+')\\s+('+number+')\\s+A\\s+('+number+')\\s+('+number+')\\s+0\\s+([01])\\s+([01])\\s+('+number+')\\s+('+number+')\\s*$'));
        if (m && Number(m[3]) === Number(m[4]) && Math.abs(scaleX-scaleY)<1e-10) {
          const a=convert(Number(m[1]),Number(m[2])), b=convert(Number(m[7]),Number(m[8])), r=Number(m[3])*scaleX;
          const dx=(b.x-a.x)/2, dy=(b.y-a.y)/2, half=Math.hypot(dx,dy);
          if (half && r >= half*(1-1e-12)) {
            const f=(m[5]===m[6]?-1:1)*Math.sqrt(Math.max(0,r*r-half*half))/half;
            const c=point((a.x+b.x)/2-f*dy,(a.y+b.y)/2+f*dx);
            const start=Math.atan2(a.y-c.y,a.x-c.x), end=Math.atan2(b.y-c.y,b.x-c.x), sign=m[6]==='1'?1:-1;
            shape=arc(c,r,start,sign*((sign*(end-start)%tau+tau)%tau));
          }
        }
      }
      const points = shape?.points || (shape?.a ? [shape.a, shape.b] : shape?.c ? [shape.c] : []);
      if (points.length && points.every(p => finite(p.x,p.y))) {
        const color = node.getAttribute('stroke');
        if (/^#[0-9a-f]{6}$/i.test(color || '')) shape.color = color;
        shapes.push(shape);
      } else skipped++;
    }
    return { shapes, skipped, units: width || height ? 'SVG page units' : '96 SVG px per inch' };
  }
  return { dxf, svg };
})();
if (typeof module !== 'undefined') module.exports = VectorImport;
