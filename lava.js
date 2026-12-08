// پس‌زمینه‌ی مذاب روی زمینه‌ی سفید (WebGL). نیازی به هیچ کتابخانه‌ای ندارد.
(() => {
  const cv = document.getElementById('powder'); if (!cv) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) { cv.style.display = 'none'; return; }
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 res;uniform float t;
vec3 col(float i){
  if(i<.5)return vec3(.043,.361,.678);
  if(i<1.5)return vec3(.122,.639,.847);
  if(i<2.5)return vec3(.949,.694,.204);
  if(i<3.5)return vec3(.949,.416,.106);
  if(i<4.5)return vec3(.122,.608,.690);
  if(i<5.5)return vec3(.070,.200,.500);
  return vec3(.850,.300,.080);
}
void main(){
  vec2 uv=gl_FragCoord.xy/res;
  float asp=res.x/res.y;
  vec2 p=(uv-.5)*vec2(asp,1.)*2.;
  vec2 q=p;
  for(int j=0;j<3;j++){
    float f=float(j);
    q+=.12/(1.+f)*vec2(sin(q.y*2.7+t*.3+f*1.7),cos(q.x*2.3-t*.27+f*2.1));
  }
  float rmax=length(vec2(asp,1.))+.5;
  float F=0.;vec3 acc=vec3(0.);float W=0.;
  for(int k=0;k<7;k++){
    float i=float(k);
    float sp=.032+.012*fract(i*.37+.11);
    float u=t*sp+i*.143+fract(i*.61)*.3;
    float r=mix(.2,rmax,.5+.5*cos(6.2831*u));
    float rad=(.30+.1*sin(i*2.3+t*.1))*clamp(asp*.9,.55,1.);
    float ang=i*.8976+.45*sin(i*3.1)+.55*sin(6.2831*u*.5+i)+t*.02*(mod(i,2.)*2.-1.);
    vec2 c=r*vec2(cos(ang),sin(ang));
    vec2 d=q-c;
    float f=rad*rad/(dot(d,d)+.003);
    F+=f;acc+=col(i)*f*f;W+=f*f;
  }
  vec3 m=acc/max(W,1e-4);
  float core=clamp((F-1.)/3.,0.,1.);
  m*=mix(1.1,.74,core);
  float mask=smoothstep(.88,1.02,F);
  float rim=smoothstep(1.,1.12,F)*(1.-smoothstep(1.12,1.5,F));
  m=mix(m,vec3(1.),rim*.22);
  m=mix(m,m*(.9+.1*sin(q.x*7.+q.y*6.+F*2.+t*.5)),.8);
  vec3 bg=mix(vec3(1.),m,.16*smoothstep(.25,.95,F));
  gl_FragColor=vec4(mix(bg,m,mask),1.);
}`;
  function sh(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  }
  const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) { cv.style.display = 'none'; return; }
  const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.style.display = 'none'; return; }
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(pr, 'res'), uT = gl.getUniformLocation(pr, 't');
  let T = 9, raf = 0, last = 0;
  function draw() { gl.uniform1f(uT, T); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function size() {
    const s = .6;
    cv.width = Math.max(2, Math.round(innerWidth * s));
    cv.height = Math.max(2, Math.round(innerHeight * s));
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(uRes, cv.width, cv.height);
    draw();
  }
  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    T += dt; draw(); raf = requestAnimationFrame(loop);
  }
  function go() {
    cancelAnimationFrame(raf); raf = 0;
    if (reduce || document.hidden) return;
    last = performance.now(); raf = requestAnimationFrame(loop);
  }
  addEventListener('resize', size);
  document.addEventListener('visibilitychange', go);
  size(); go();
})();
