precision highp float;
out vec4 frag;
float bandOf(float x, float soft){
  float f = fract(x), rise = mix(.035,.13,soft);
  return smoothstep(0., rise, f)*(1.-smoothstep(.2, mix(.5,.86,soft), f));
}
float fluidOf(float x, float soft){ return smoothstep(.5-.42*soft, .94, .5-.5*cos(6.28318*x)); }
uniform vec2 res;
uniform float time, flow, bass, mid, treble, bands, warp, soft, calm, trail;
uniform float progress, rush, grain; uniform int jump; // ground: what is left when a shape has faded away. tint: the colours of the streaks and lines.
uniform vec3 groundA, groundB, tintA[4], tintB[4]; uniform sampler2D sceneA, sceneB;
float hash(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float hash1(float n){ return fract(sin(n*127.1+3.7)*43758.5453); }
float noise(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){ return .62*noise(p) + .27*noise(p*2.03+7.) + .11*noise(p*4.1+13.); }

// Sparse streaks flying out of a vanishing point. The middle stays empty for text.
float streaks(vec2 p, float speed, float stretch){
  float tr = trail*(1.+.5*stretch), r = length(p) + 1e-4, a = atan(p.y, p.x)/6.28318 + .5, v = 0.;
  for (int k = 0; k < 2; k++) {
    float fk = float(k), n = floor(12. + bands*3.5 + fk*9.);
    float x = a*n + fk*.37, id = mod(floor(x), n), h = hash1(id + fk*71.);
    if (h > .5) continue;
    float across = abs(fract(x) - .5 - (hash1(id+fk*13.+5.)-.5)*.5)/n*6.28318*r;
    float wide = (.0016 + .013*r)*(.55 + h)*(1.+bass*.35);
    float along = fract(log(r)*mix(.62,.3,stretch) - speed*(.7+h*.7) + hash1(id+fk*29.));
    float len = min(.94, mix(.4,.78,stretch) + tr*.3);
    // Smear: a blurred core inside a wide faint glow, a head that melts away and a long tail.
    float head = 1.-mix(.06,.3,tr), body = smoothstep(1.-len, head, along)*(1.-smoothstep(head, 1., along));
    float blur = wide*mix(.7,1.5,tr), glow = wide*mix(1.6,4.2,tr);
    float core = exp(-across*across/(blur*blur)), halo = exp(-across*across/(glow*glow));
    v = max(v, body*(core*mix(1.,.8,tr) + halo*mix(.12,.34,tr)));
  }
  return v*smoothstep(.1, .5, r)*(.8+.3*bass);
}

vec3 ramp(float v, vec3 c[4]){
  vec3 k = mix(c[0], c[1], smoothstep(0.,.36,v));
  k = mix(k, c[2], smoothstep(.3,.66,v)); return mix(k, c[3], smoothstep(.6,.98,v));
}
// For a morph. kind: 0 loose pieces or nothing, 1 fluid, 2 banded.
uniform highp sampler2D mapA, mapB; uniform int kindA, kindB; uniform float shiftA, shiftB, softA, softB;
float profile(int kind, float phase, float soft){ return kind == 1 ? fluidOf(phase, soft) : bandOf(phase, soft); }
float light(int kind, vec4 m, float shift, float soft){ return kind == 0 ? m.w : profile(kind, m.x - shift, soft)*m.y; }
vec4 pick(highp sampler2D map, vec2 p){ return texelFetch(map, ivec2(clamp(p*res.x + .5*res, vec2(0.), res - 1.)), 0); }
// The slide pulled sideways into streaks, by how far. Mirrored at the edges, so no gap is dragged in.
vec3 smear(sampler2D slide, float far, float start){
  vec3 sum = vec3(0.), top = vec3(0.); float total = 0.;
  for (int i = 0; i < 16; i++) {
    float o = (float(i) + start)/16.;
    // Once it is stretched, a point stops counting where it came from. Its old outline would stay visible.
    float weight = (1. - .7*o)*mix(1., smoothstep(0., .4, o), min(1., far*4.));
    float x = mod(gl_FragCoord.x + o*far*res.x, 2.*res.x);
    vec3 c = texelFetch(slide, ivec2(clamp(x < res.x ? x : 2.*res.x - x, 0., res.x - 1.), gl_FragCoord.y), 0).rgb;
    sum += c*weight; total += weight; top = max(top, c*weight);
  }
  return mix(sum/total, top, .45*min(1., far*3.)); // some of the brightest colour, or long streaks would turn grey
}
void main(){
  vec2 p = (gl_FragCoord.xy - .5*res)/res.x; ivec2 at = ivec2(gl_FragCoord.xy);
  vec3 a = texelFetch(sceneA, at, 0).rgb, b = texelFetch(sceneB, at, 0).rgb, col = a;
  if (progress > 0. && jump == 1) { // light speed
    float push = smoothstep(0.,1.,1.-abs(progress*2.-1.)), side = smoothstep(.35,.65,progress);
    col = mix(progress < .5 ? a : b, mix(tintA[0], tintB[0], side), smoothstep(.35,.95,push));
    float s = streaks(p, rush, .35+push*.65)*smoothstep(.05,.6,push)*1.1;
    vec3 tint[4] = vec3[4](mix(tintA[0],tintB[0],side), mix(tintA[1],tintB[1],side), mix(tintA[2],tintB[2],side), mix(tintA[3],tintB[3],side));
    col = max(col, ramp(clamp(s,0.,1.), tint)*smoothstep(0.,.7,s));
    float push2 = push*push; col += tintB[3]*exp(-dot(p,p)*9.)*push2*push2*push2*.35;
  } else if (progress > 0. && jump == 2) { // fade
    vec3 x = a - groundA, y = b - groundB;
    col = mix(groundA, groundB, smoothstep(.1,.9,progress)) + x + y*(1.-clamp(x,0.,1.));
  } else if (progress > 0. && jump == 3) { // plain
    col = mix(a, b, progress);
  } else if (progress > 0. && jump == 4) { // morph: the shape itself bends into the next one, the middle first
    float t = smoothstep(0., 1., clamp(progress*1.3 - length(p)*.3, 0., 1.)), v, seen;
    if (kindA > 0 && kindB > 0) {
      // Both are made of bands, so each point only has to travel from its place in one to its place in the other.
      vec4 from = texelFetch(mapA, at, 0), to = texelFetch(mapB, at, 0);
      float turn = shiftB - shiftA; turn -= floor(turn + .5);
      float phase = mix(from.x, to.x, t) - shiftA - turn*t;
      v = mix(profile(kindA, phase, softA)*from.y, profile(kindB, phase, softB)*to.y, t); seen = mix(from.z, to.z, t);
    } else {
      // Loose pieces have no bands to follow, so they melt together like drops and part again.
      vec2 pull = (vec2(fbm(vec3(p*2.6+30., time*.1)), fbm(vec3(p*2.6+50., time*.1)))-.5)*.75;
      vec4 from = pick(mapA, p + pull*t), to = pick(mapB, p - pull*(1.-t));
      float halfway = 4.*t*(1.-t); v = mix(light(kindA, from, shiftA, softA), light(kindB, to, shiftB, softB), t);
      v = mix(v, smoothstep(.08, .6, v), halfway*.8); seen = mix(from.z, to.z, t);
    }
    vec3 tint[4] = vec3[4](mix(groundA,groundB,t), mix(tintA[1],tintB[1],t), mix(tintA[2],tintB[2],t), mix(tintA[3],tintB[3],t));
    col = ramp(clamp(v,0.,1.)*seen, tint);
    col = mix(mix(a, col, smoothstep(0., .14, progress)), b, smoothstep(.84, 1., progress));
  } else if (progress > 0. && jump == 5) { // melt: smeared out sideways, and back together as the next slide
    float row = noise(vec3(p.y*11., 3., time*.25))*.65 + noise(vec3(p.y*37., 8., time*.25))*.35;
    float start = hash(vec3(gl_FragCoord.xy, 5.)), local = clamp(progress*1.5 - row*.5, 0., 1.);
    float out1 = smoothstep(0., .6, local), in1 = 1.-smoothstep(.4, 1., local);
    col = mix(smear(sceneA, out1*(.35+row*.75), start), smear(sceneB, in1*(.35+row*.75), start), smoothstep(.36, .64, local));
  } else if (progress > 0.) { // contour
    float d = length(p*vec2(1.,.75)) + (fbm(vec3(p*2.4+40., time*.1))-.5)*.75;
    float edge = mix(-.45, 1.35, progress) - d, e1 = edge/.022, e2 = (edge+.09)/.013, e3 = (edge+.16)/.008;
    col = mix(a, b, smoothstep(-.006,.006,edge));
    col = mix(col, tintB[3], clamp(exp(-e1*e1)+.8*exp(-e2*e2)+.55*exp(-e3*e3),0.,1.));
  }
  float g = hash(vec3(gl_FragCoord.xy*.731, mod(floor(time*24.),64.)))-.5;
  frag = vec4(col + g*grain*.24, 1.);
}
