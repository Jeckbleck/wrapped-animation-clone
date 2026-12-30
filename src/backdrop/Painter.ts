import compSource from "./comp.glsl?raw";
import { DEFAULTS, PALETTES, SHAPES, TRANSITIONS, type Backdrop, type PaletteName, type Setting, type Shape, type Transition } from "./look.ts";
import sceneSource from "./scene.glsl?raw";

/** What stands behind a slide: a moving shape, or only the slide's own flat colour. */
export type Scene = { backdrop?: Backdrop; flat: string; theme: PaletteName };

type Program = { id: WebGLProgram; at: (name: string) => WebGLUniformLocation | null; ready: () => boolean };
type Change = { to: Scene; how: Transition; seconds: number; startedAt: number };

/** The numbers that comp.glsl knows the transitions by. */
const JUMP: Record<Transition, number> = { contour: 0, "light speed": 1, fade: 2, plain: 3, morph: 4, melt: 5 };
/** How fast the bands of each shape travel, next to the others. */
const PACE: Partial<Record<Shape, number>> = { zigzag: 0.8, crescents: 0.8 };
const FLUID: Shape[] = ["terrain", "rings", "arcs", "edges"];
const LOOSE: Shape[] = ["blocks", "blades", "light speed"];
const kindOf = ({ backdrop }: Scene) => (!backdrop || LOOSE.includes(backdrop.shape) ? 0 : FLUID.includes(backdrop.shape) ? 1 : 2);
/** Seconds. */
const GLIDE = 1.2;
const mix = (from: number, to: number, t: number) => from + (to - from) * t;

const VERTEX = "#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}";

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (from: number, to: number, x: number) => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const easeInOut = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2);
const rgb = (hex: string) => {
  const long = hex.length === 4 ? hex.replace(/[^#]/g, "$&$&") : hex;
  return [1, 3, 5].map((i) => parseInt(long.slice(i, i + 2), 16) / 255);
};
const groundOf = ({ backdrop, flat }: Scene) => rgb(backdrop ? PALETTES[backdrop.theme][0] : flat);
const tintOf = ({ backdrop, theme }: Scene) => PALETTES[backdrop?.theme ?? theme].flatMap(rgb);
const sameShape = (a: Scene, b: Scene) =>
  a.backdrop?.shape === b.backdrop?.shape && a.backdrop?.theme === b.backdrop?.theme && (!!a.backdrop || a.flat === b.flat);

/** Draws the backdrops and the transitions between them on one canvas behind all slides. */
export class Painter {
  private gl: WebGL2RenderingContext;
  private parallel: { COMPLETION_STATUS_KHR: number } | null;
  private programs = new Map<Shape, Program>();
  private comp: Program;
  /** The old and the new slide, then the same two as maps for a morph. */
  private layers: { texture: WebGLTexture; buffer: WebGLFramebuffer }[];
  private canMorph: boolean;
  private size = "";
  private wanted: Shape[] = [];
  private change: Change | null = null;
  private frame = 0;
  private last = 0;
  private time = 0;
  private flow = 0;
  private rush = 0;

  constructor(private canvas: HTMLCanvasElement, private scene: Scene, private still: boolean, private onFail: (error: unknown) => void) {
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
    if (!gl) throw new Error("WebGL 2 is not available");
    this.gl = gl;
    this.parallel = gl.getExtension("KHR_parallel_shader_compile");
    this.comp = this.compile(`#version 300 es\n${compSource}`);
    gl.bindVertexArray(gl.createVertexArray());
    this.canMorph = !!gl.getExtension("EXT_color_buffer_float");
    this.layers = (this.canMorph ? [0, 1, 2, 3] : [0, 1]).map(() => ({ texture: gl.createTexture(), buffer: gl.createFramebuffer() }));
    canvas.addEventListener("webglcontextlost", this.lost);
    this.run();
  }

  /** Shapes to get ready before they are needed, one at a time. */
  prepare(shapes: Shape[]) {
    this.wanted = shapes;
    this.run();
  }

  /** Moves to another slide's scene. */
  go(to: Scene, how: Transition) {
    if (this.change) this.scene = this.progress(this.change) > 0.5 ? this.change.to : this.scene;
    if (how === "morph" && !this.canMorph) how = "fade";
    // The same shape with other settings glides over behind the new text, instead of rushing to keep up with it.
    const glides = how === "plain" && !this.still && !!to.backdrop && this.scene.backdrop?.shape === to.backdrop.shape;
    this.change = { to, how, seconds: glides ? GLIDE : TRANSITIONS[how], startedAt: performance.now() };
    this.run();
  }

  /** The same slide with other settings: sliders show at once, another shape or theme fades in. */
  adjust(to: Scene) {
    const current = this.change?.to ?? this.scene;
    if (!sameShape(current, to)) return this.go(to, this.still ? "plain" : "fade");
    if (this.change) this.change.to = to;
    else this.scene = to;
    this.run();
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.canvas.removeEventListener("webglcontextlost", this.lost);
    for (const { id } of [this.comp, ...this.programs.values()]) this.gl.deleteProgram(id);
    for (const { texture, buffer } of this.layers) {
      this.gl.deleteTexture(texture);
      this.gl.deleteFramebuffer(buffer);
    }
  }

  private lost = () => this.fail(new Error("The graphics card stopped responding"));

  private fail(error: unknown) {
    cancelAnimationFrame(this.frame);
    this.onFail(error);
  }

  private run() {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(this.draw);
  }

  private progress({ seconds, startedAt }: Change) {
    return clamp((performance.now() - startedAt) / 1000 / seconds);
  }

  // Each shape is its own small program, compiled in the background. One large program can freeze
  // the page for a long time on Windows, where the browser has to translate it first.
  private compile(source: string): Program {
    const { gl, parallel } = this;
    const id = gl.createProgram();
    const parts = ([[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, source]] as const).map(([type, text]) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(id, shader);
      return shader;
    });
    gl.linkProgram(id);
    const places = new Map<string, WebGLUniformLocation | null>();
    let done = false;
    return {
      id,
      at: (name) => {
        if (!places.has(name)) places.set(name, gl.getUniformLocation(id, name));
        return places.get(name)!;
      },
      ready: () => {
        if (done) return true;
        if (parallel && !gl.getProgramParameter(id, parallel.COMPLETION_STATUS_KHR)) return false;
        if (!gl.getProgramParameter(id, gl.LINK_STATUS)) {
          throw new Error(parts.map((shader) => gl.getShaderInfoLog(shader)).join("") + gl.getProgramInfoLog(id));
        }
        for (const shader of parts) gl.deleteShader(shader);
        return (done = true);
      },
    };
  }

  private program(shape: Shape) {
    let program = this.programs.get(shape);
    if (!program) {
      program = this.compile(`#version 300 es\n#define SHAPE ${SHAPES[shape]}\n${sceneSource}`);
      this.programs.set(shape, program);
    }
    return program;
  }

  private isReady = ({ backdrop }: Scene) => !backdrop || this.program(backdrop.shape).ready();

  private resize() {
    const { gl, canvas } = this;
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    const width = Math.max(1, Math.round(canvas.clientWidth * scale));
    const height = Math.max(1, Math.round(canvas.clientHeight * scale));
    gl.viewport(0, 0, width, height);
    if (this.size === `${width}x${height}`) return;
    this.size = `${width}x${height}`;
    canvas.width = width;
    canvas.height = height;
    this.layers.forEach(({ texture, buffer }, i) => {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      if (i < 2) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, width, height, 0, gl.RGBA, gl.FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    });
  }

  private fill(scene: Scene) {
    const [r, g, b] = groundOf(scene);
    this.gl.clearColor(r, g, b, 1);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT);
  }

  private use({ id, at }: Program, numbers: Record<string, number>) {
    this.gl.useProgram(id);
    this.gl.uniform2f(at("res"), this.canvas.width, this.canvas.height);
    for (const name in numbers) this.gl.uniform1f(at(name), numbers[name]);
  }

  /** `colours` and `mapping` are only for slides on their way to another one. */
  private paint(layer: number, scene: Scene, { zoom = 1, showing = 1, leaving = false, mapping = false, colours = tintOf(scene) } = {}) {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.layers[layer].buffer);
    const { backdrop } = scene;
    if (!backdrop) {
      if (!mapping) return this.fill(scene);
      gl.clearColor(0, 0, 0, 0);
      return gl.clear(gl.COLOR_BUFFER_BIT);
    }
    const program = this.program(backdrop.shape);
    this.use(program, {
      ...this.clock(), zoom, showing, shift: this.shiftOf(scene),
      bands: 1.5 + backdrop.bands * 0.06, warp: backdrop.warp * 0.013,
      soft: backdrop.softness / 100, calm: backdrop.calm / 100, trail: backdrop.trail / 100,
    });
    gl.uniform1i(program.at("leaving"), leaving ? 1 : 0);
    gl.uniform1i(program.at("mapping"), mapping ? 1 : 0);
    gl.uniform3fv(program.at("pal"), colours);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  private shiftOf({ backdrop }: Scene) {
    return backdrop ? (this.flow * (PACE[backdrop.shape] ?? 1)) % 1 : 0;
  }

  /** The shapes can also move to music. Until they are given some, they breathe slowly. */
  private clock() {
    return { time: this.time, flow: this.flow, bass: this.still ? 0 : 0.22 + 0.18 * Math.sin(this.time * 1.7), mid: 0.4, treble: 0 };
  }

  private draw = () => {
    const now = performance.now();
    const passed = this.still ? 0 : Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    try {
      const { gl, change } = this;
      this.resize();

      const next = this.wanted.find((shape) => !this.programs.has(shape));
      const waiting = [...this.programs.values()].filter((program) => !program.ready()).length > 0;
      if (next && !waiting) this.program(next);

      this.time += passed;
      this.flow += passed * (0.1 + this.clock().bass * 0.75);
      const ready = this.comp.ready() && this.isReady(this.scene);
      // A shape that is still being prepared holds the change back.
      if (change && !(this.isReady(change.to) && this.comp.ready())) change.startedAt = now;
      const p = change ? this.progress(change) : 0;

      if (!ready || (!change && !this.scene.backdrop)) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        this.fill(this.scene);
      } else this.compose(p, passed);

      if (change && p >= 1) {
        this.scene = change.to;
        this.change = null;
      }
      // A flat colour does not move, so nothing has to be drawn again.
      if (this.change || this.scene.backdrop || next || waiting) this.frame = requestAnimationFrame(this.draw);
    } catch (error) {
      this.fail(error);
    }
  };

  private compose(p: number, passed: number) {
    const { gl, comp, scene } = this;
    const to = this.change?.to ?? scene;
    const how = this.change?.how ?? "plain";
    const push = p > 0 && how === "light speed" ? smooth(0, 1, 1 - Math.abs(p * 2 - 1)) : 0;
    const fading = p > 0 && how === "fade";
    this.rush += passed * (0.5 + 2.6 * Math.sin(Math.PI * p));

    const morphing = p > 0 && how === "morph";
    const from = scene.backdrop;
    const into = to.backdrop;
    // The same shape on both sides never leaves the screen. Only its settings and colours move over.
    const stays = how === "plain" && p > 0 && from && into && from.shape === into.shape;

    if (stays) {
      const t = smooth(0, 1, p);
      const between = { ...into };
      for (const name of Object.keys(DEFAULTS) as Setting[]) between[name] = mix(from[name], into[name], t);
      const end = tintOf(to);
      this.paint(0, { ...to, backdrop: between }, { colours: tintOf(scene).map((colour, i) => mix(colour, end[i], t)) });
    } else {
      if (morphing) {
        this.paint(2, scene, { mapping: true });
        this.paint(3, to, { mapping: true });
      }
      const hidesOld = p >= (morphing ? 0.14 : push ? 0.5 : 1);
      const hidesNew = p <= (morphing ? 0.84 : push ? 0.4999 : 0);
      if (!hidesOld || p === 0) this.paint(0, scene, { zoom: 1 / (1 + push * 2.2), showing: fading ? 1 - smooth(0, 0.92, p) : 1, leaving: fading });
      if (!hidesNew) this.paint(1, to, { zoom: 1 + push * 0.5, showing: fading ? smooth(-0.12, 0.9, p) * smooth(0, 0.12, p) : 1 });
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    // Flat colours have no grain, so it comes and goes with the shapes.
    const grain = ((scene.backdrop?.grain ?? 0) * (1 - p) + (to.backdrop?.grain ?? 0) * p) / 100;
    this.use(comp, {
      ...this.clock(), grain, rush: this.rush, progress: stays ? 0 : how === "contour" ? easeInOut(p) : p,
      shiftA: this.shiftOf(scene), shiftB: this.shiftOf(to), softA: (from?.softness ?? 0) / 100, softB: (into?.softness ?? 0) / 100,
      bands: 4.5, warp: 0.5, soft: 0.45, calm: 0.9, trail: 0.55,
    });
    gl.uniform1i(comp.at("jump"), JUMP[how]);
    gl.uniform1i(comp.at("kindA"), kindOf(scene));
    gl.uniform1i(comp.at("kindB"), kindOf(to));
    gl.uniform3fv(comp.at("groundA"), groundOf(scene));
    gl.uniform3fv(comp.at("groundB"), groundOf(to));
    gl.uniform3fv(comp.at("tintA"), tintOf(scene));
    gl.uniform3fv(comp.at("tintB"), tintOf(to));
    this.layers.forEach(({ texture }, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(comp.at(["sceneA", "sceneB", "mapA", "mapB"][i]), i);
    });
    gl.activeTexture(gl.TEXTURE0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

