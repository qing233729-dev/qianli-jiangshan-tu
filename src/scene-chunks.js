// Both viewers draw the land twice, with different view frusta. Partition the
// *index* stream only. Neighbouring tiles keep shared vertices and normals.
const SceneChunks = (() => {
  function partition(points, indices, stride, size) {
    const cells = new Map();
    for (let i=0; i<indices.length; i+=3) {
      const a = indices[i]*stride, b = indices[i+1]*stride, c = indices[i+2]*stride;
      const kind = stride===10 ? points[a+8] : 0;
      const x = points[a], z = points[a+2];
      const key = kind===8 ? Infinity : Math.floor(z/size)*8192 + Math.floor(x/size);
      if (points[a+1]<-.38 && points[b+1]<-.38 && points[c+1]<-.38 &&
          (kind===0 || kind===1 || kind===2)) continue;
      let cell = cells.get(key);
      if (!cell) {
        cell = { key, lo:[Infinity,Infinity,Infinity], hi:[-Infinity,-Infinity,-Infinity], ids:[] };
        cells.set(key,cell);
      }
      // Include all three vertices, including any which cross a tile boundary.
      for(let j=i; j<i+3; j++) {
        const v=indices[j]*stride;
        const pad=kind===3 ? Math.hypot(points[v+6],points[v+7])+.18 :
          kind===6 ? 6 : kind===8 ? 64 : .24;
        for(let k=0;k<3;k++) {
          cell.lo[k]=Math.min(cell.lo[k],points[v+k]-pad);
          cell.hi[k]=Math.max(cell.hi[k],points[v+k]+pad);
        }
        cell.ids.push(indices[j]);
      }
    }
    // The approach from the river faces north. Submit nearby banks before
    // the overlapping ranges so depth rejection can save fragment work.
    const tiles = [...cells.values()].sort((a,b)=>b.key-a.key);
    let end=0;
    for(const tile of tiles) {
      tile.first=end;
      for(let i=0;i<tile.ids.length;i++) indices[end++]=tile.ids[i];
      tile.end=end;
      tile.ids=null;
    }
    return {tiles,count:end};
  }

  // Homogeneous clip half-spaces w ± x, w ± y and w. Near/far are left to GL.
  function planes(w,x,y) {
    const out=[w];
    for(const row of [x,y]) for(const sign of [-1,1])
      out.push(w.map((v,i)=>v+sign*row[i]));
    return out;
  }
  function fromMatrix(m) {
    const row=i=>[m[i],m[4+i],m[8+i],m[12+i]];
    return planes(row(3),row(0),row(1));
  }
  function fromCamera(eye,dir,right,up,hx,hy,mirror) {
    function row([a,b,c],scale) {
      return [scale*a,scale*(mirror?-b:b),scale*c,-scale*(eye[0]*a+eye[1]*b+eye[2]*c)];
    }
    return planes(row(dir,1),row(right,hx),row(up,hy));
  }
  function visible(tile,frustum) {
    const {lo,hi}=tile;
    for(let i=0;i<frustum.length;i++){
      const p=frustum[i];
      const d=p[0]*(p[0]<0?lo[0]:hi[0])+p[1]*(p[1]<0?lo[1]:hi[1])
        +p[2]*(p[2]<0?lo[2]:hi[2])+p[3];
      if (d<-.001) return false;
    }
    return true;
  }
  function draw(gl,mesh,frustum) {
    gl.bindVertexArray(mesh.vao);
    if (!mesh.tiles || !frustum) {
      gl.drawElements(gl.TRIANGLES,mesh.count,mesh.idxType,0);
      return;
    }
    const bytes=mesh.idxType===gl.UNSIGNED_INT ? 4 : 2;
    let start=0,end=0;
    for(const tile of mesh.tiles) {
      if(!visible(tile,frustum)) continue;
      // A very small hidden strip costs less than another driver call.
      if(tile.first-end>540) {
        if(end>start) gl.drawElements(gl.TRIANGLES,end-start,mesh.idxType,start*bytes);
        start=tile.first;
      }
      end=tile.end;
    }
    if(end>start) gl.drawElements(gl.TRIANGLES,end-start,mesh.idxType,start*bytes);
  }
  return {partition, fromMatrix, fromCamera, draw};
})();
