/**
 * StackedVideoPlayer:
 * 使用 WebGL 將 Stacked Alpha MP4（上半部 RGB、下半部 Alpha 遮罩）即時去背合成至透明 <canvas>，
 * 並以雙 <video> 緩衝槽實現切換動作時 0 閃爍、0 黑屏。
 */
export class StackedVideoPlayer {
  constructor(canvasEl) {
    this.canvas = canvasEl;
    this.videos = [this.#createVideoEl(), this.#createVideoEl()];
    this.activeIdx = 0;
    this.activeMeta = null;
    this.rafId = null;
    this.switchToken = 0;

    this.gl = this.#initWebGL();
    this.ctx2d = this.gl ? null : this.canvas.getContext('2d', { willReadFrequently: true });
    if (!this.gl && this.ctx2d) {
      this.offscreen = document.createElement('canvas');
      this.offCtx = this.offscreen.getContext('2d', { willReadFrequently: true });
    }
  }

  #createVideoEl() {
    const v = document.createElement('video');
    v.muted = true;
    v.loop = true;
    v.autoplay = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.preload = 'auto';
    return v;
  }

  #initWebGL() {
    const gl =
      this.canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false }) ||
      this.canvas.getContext('experimental-webgl', { alpha: true, premultipliedAlpha: false });
    if (!gl) return null;

    const vsSource = `
      attribute vec2 a_pos;
      varying vec2 v_uv;
      void main() {
        v_uv = a_pos * 0.5 + 0.5;
        v_uv.y = 1.0 - v_uv.y;
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;
    const fsSource = `
      precision mediump float;
      uniform sampler2D u_tex;
      varying vec2 v_uv;
      void main() {
        vec3 rgb = texture2D(u_tex, vec2(v_uv.x, v_uv.y * 0.5)).rgb;
        float a = texture2D(u_tex, vec2(v_uv.x, 0.5 + v_uv.y * 0.5)).r;
        a = smoothstep(0.08, 0.92, a);
        gl_FragColor = vec4(rgb, a);
      }
    `;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };

    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSource));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSource));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    return gl;
  }

  async play(blobUrl, width, height) {
    if (!blobUrl) return false;
    const token = ++this.switchToken;
    const nextIdx = 1 - this.activeIdx;
    const nextVideo = this.videos[nextIdx];
    const prevVideo = this.videos[this.activeIdx];

    if (nextVideo.src !== blobUrl) {
      nextVideo.src = blobUrl;
      nextVideo.load();
    }

    await new Promise((resolve) => {
      if (nextVideo.readyState >= 2) {
        resolve();
        return;
      }
      const onReady = () => {
        nextVideo.removeEventListener('loadeddata', onReady);
        nextVideo.removeEventListener('error', onReady);
        resolve();
      };
      nextVideo.addEventListener('loadeddata', onReady, { once: true });
      nextVideo.addEventListener('error', onReady, { once: true });
    });

    if (token !== this.switchToken) return false;

    nextVideo.currentTime = 0;
    try {
      await nextVideo.play();
    } catch {
      // iOS 若尚未有互動手勢可能延遲，將於下次點擊解鎖
    }

    if (token !== this.switchToken) return false;

    this.activeIdx = nextIdx;
    this.activeMeta = { width, height };
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }

    if (prevVideo !== nextVideo && !prevVideo.paused) {
      prevVideo.pause();
    }

    this.#ensureLoop();
    return true;
  }

  resumeIfNeeded() {
    const active = this.videos[this.activeIdx];
    if (active && active.src && active.paused) {
      active.play().catch(() => {});
    }
  }

  #ensureLoop() {
    if (this.rafId !== null) return;
    const render = () => {
      this.rafId = requestAnimationFrame(render);
      const video = this.videos[this.activeIdx];
      if (!video || video.readyState < 2 || !this.activeMeta) return;

      const { width, height } = this.activeMeta;
      if (this.gl) {
        const gl = this.gl;
        gl.viewport(0, 0, width, height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      } else if (this.ctx2d && this.offCtx) {
        this.offscreen.width = width;
        this.offscreen.height = height * 2;
        this.offCtx.drawImage(video, 0, 0, width, height * 2);
        const rgbData = this.offCtx.getImageData(0, 0, width, height);
        const alphaData = this.offCtx.getImageData(0, height, width, height);
        const dst = rgbData.data;
        const aSrc = alphaData.data;
        for (let i = 0; i < dst.length; i += 4) {
          dst[i + 3] = aSrc[i];
        }
        this.ctx2d.putImageData(rgbData, 0, 0);
      }
    };
    this.rafId = requestAnimationFrame(render);
  }
}
