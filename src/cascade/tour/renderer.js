function renderer(gl,compact) {
  const target=gl.TEXTURE_2D,fb=gl.FRAMEBUFFER,canvas=gl.canvas;
  function program(v,f){
    const p=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(p,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    gl.useProgram(p);
    const loc={};
    for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
      const {name}=gl.getActiveUniform(p,i);
      loc[name]=gl.getUniformLocation(p,name);
    }
    for(const [i,name] of ['grainTex','brushTex','leafTex','shadeTex','mirrorTex','sceneTex','depthTex'].entries()){
      if(loc[name])gl.uniform1i(loc[name],i);
    }
    return {p,...loc};
  }
  const view=program(vertex,fragment),sky=program(screen,skyShader),finish=program(screen,silkShader);
  function bind(unit,t){
    gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(target,t);
  }
  function texture(unit,filter=gl.LINEAR,wrap=gl.CLAMP_TO_EDGE){
    const t=gl.createTexture();bind(unit,t);
    gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,filter);
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,filter);
    gl.texParameteri(target,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(target,gl.TEXTURE_WRAP_T,wrap);
    return t;
  }
  for(const [i,img] of paintTiles().entries()){
    if (i===1) {
      gl.activeTexture(gl.TEXTURE1);
      makeBrushwork(gl);
      continue;
    }
    texture(i,gl.LINEAR,i===2?gl.CLAMP_TO_EDGE:gl.REPEAT);
    gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    gl.generateMipmap(target);
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  }
  function buffer(data,which){
    const {verts,index}=data;
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
    const batch = which===0 ? SceneChunks.partition(verts,index,10,19) : {count:index.length};
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(index),gl.STATIC_DRAW);
    verts.length=index.length=0;
    [3,3,4].forEach((n,i)=>{
      gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,40,12*i);
    });
    const mesh={vao,...batch,idxType:gl.UNSIGNED_INT};
    return frustum=>SceneChunks.draw(gl,mesh,frustum);
  }
  const [mountains,water,spray]=scenery().map(buffer);
  function depthMap(compare){
    const t=texture(7,compare?gl.LINEAR:gl.NEAREST);
    if(compare){
      gl.texParameteri(target,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
      gl.texParameteri(target,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
    }
    return t;
  }
  function allocateDepth(w,h){
    gl.texImage2D(target,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  }
  function layer(shadow=false) {
    const fbo=gl.createFramebuffer();
    gl.bindFramebuffer(fb,fbo);
    const depth=depthMap(shadow);
    gl.framebufferTexture2D(fb,gl.DEPTH_ATTACHMENT,target,depth,0);
    const color=shadow?null:texture(7);
    if(shadow){gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
    else gl.framebufferTexture2D(fb,gl.COLOR_ATTACHMENT0,target,color,0);
    let width=0,height=0;
    function open(w,h) {
      gl.bindFramebuffer(fb,fbo);gl.viewport(0,0,w,h);
      if(width!==w||height!==h){
        width=w;height=h;
        bind(7,depth);allocateDepth(w,h);
        if(color){bind(7,color);gl.texImage2D(target,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)}
        if(gl.checkFramebufferStatus(fb)!==gl.FRAMEBUFFER_COMPLETE)throw Error('帧缓冲不可用');
      }
      gl.clear(gl.DEPTH_BUFFER_BIT);
    }
    return {open,depth,color};
  }
  const shade=layer(true),reflected=layer(),scene=layer();
  // 固定山影只画一次。用独立的一像素深度纹理避免同时读写同一张阴影图。
  const dummy=depthMap(true);allocateDepth(1,1);bind(3,dummy);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.enable(gl.DEPTH_TEST);
  const size=compact?1024:2048;
  shade.open(size,size);
  gl.useProgram(view.p);gl.uniform1i(view.pass,2);gl.uniform3fv(view.axle,wheel);mountains();
  gl.deleteTexture(dummy);bind(3,shade.depth);
  let mirror;
  function draw(cam,time,quality){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const scale=quality*min(devicePixelRatio,compact?1.68:1.5,sqrt((compact?1100000:2750000)/(w*h)));
    const width=max(2,Math.round(w*scale)),height=max(2,Math.round(h*scale));
    if(width!==canvas.width||height!==canvas.height){
      mirror=null;
      canvas.width=width;canvas.height=height;
    }
    const {x,y,z,yaw,pitch,fov}=cam;
    const dir=[sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)];
    const side=[cos(yaw),0,sin(yaw)],vertical=cross(side,dir);
    const k=1/Math.tan(fov*.5)/min(1,max(.69,sqrt(w/h)));
    function prepare(p,pass){
      gl.useProgram(p.p);
      gl.uniform2f(p.lens,k*h/w,k);
      gl.uniform3fv(p.forward,dir);gl.uniform3fv(p.right,side);gl.uniform3fv(p.up,vertical);
      gl.uniform1f(p.time,time);gl.uniform1i(p.pass,pass);
    }
    function render(pass){
      gl.enable(gl.DEPTH_TEST);
      prepare(view,pass);gl.uniform3f(view.eye,x,y,z);
      mountains(SceneChunks.fromCamera([x,y,z],dir,side,vertical,k*h/w,k,pass===1));
      if(pass===0){
        gl.uniform3fv(view.lastEye,mirror.eye);
        gl.uniform3fv(view.lastRight,mirror.right);
        gl.uniform3fv(view.lastUp,mirror.up);
        gl.uniform3fv(view.lastForward,mirror.dir);
        water();
      }
      gl.bindVertexArray(null);
      prepare(sky,pass);gl.drawArrays(gl.TRIANGLES,0,3);
      if(pass===0){
        gl.useProgram(view.p);
        gl.depthMask(false);gl.enable(gl.BLEND);spray();gl.disable(gl.BLEND);gl.depthMask(true);
      }
    }
    // Water occupies a small fraction of most views. Reuse the mirror for
    // nearby frames only, reprojecting every surface sample in its old lens.
    const interval=quality<.78?.105:.034;
    if(!mirror || time<mirror.time || time-mirror.time>=interval || abs(mirror.k-k)>.012 ||
       abs(mirror.pitch-pitch)+abs(mirror.yaw-yaw)>.029 ||
       hypot(x-mirror.eye[0],y-mirror.eye[1],z-mirror.eye[2])>.6){
      mirror={time,k,eye:[x,y,z],dir,right:mul(side,k*h/w),up:mul(vertical,k),pitch,yaw};
      bind(4,null);reflected.open(width>>1,height>>1);render(1);
    }
    bind(4,reflected.color);scene.open(width,height);render(0);
    gl.bindFramebuffer(fb,null);gl.viewport(0,0,width,height);
    gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);
    gl.useProgram(finish.p);gl.uniform2f(finish.resolution,width,height);
    bind(5,scene.color);bind(6,scene.depth);gl.drawArrays(gl.TRIANGLES,0,3);
  }
  return draw;
}
