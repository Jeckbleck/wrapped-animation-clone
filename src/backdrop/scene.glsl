precision highp float;
out vec4 frag;
float bandOf(float x, float soft){
  float f = fract(x), rise = mix(.035,.13,soft);
  return smoothstep(0., rise, f)*(1.-smoothstep(.2, mix(.5,.86,soft), f));
}
float fluidOf(float x, float soft){ return smoothstep(.5-.42*soft, .94, .5-.5*cos(6.28318*x)); }
uniform vec2 res;
uniform float time, flow, bass, mid, treble, bands, warp, soft, calm, trail;
uniform float zoom, showing, shift; uniform bool mapping; uniform bool leaving; uniform vec3 pal[4];
// Fading. order: when this point takes part, 0 first and 1 last. Each shape sets its own.
// showing: 1 fully there. leaving: the fade is taking the shape away.
float order = 0.;
float fade(){
  const float w = .7; float a = leaving ? 1.-showing : showing;
  float x = smoothstep(0., 1., (a*(1.+w) - clamp(order,0.,1.))/w);
  return leaving ? 1.-x : x;
}
float hash(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float hash1(float n){ return fract(sin(n*127.1+3.7)*43758.5453); }
float noise(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){ return .62*noise(p) + .27*noise(p*2.03+7.) + .11*noise(p*4.1+13.); }

// Lays the drawing on a tilted surface. z is how close that point is to the viewer.
vec3 tilt(vec2 p, float turn, float lean, float squash){
  float c = cos(turn), s = sin(turn);
  vec2 q = mat2(c,-s,s,c)*p; float z = max(.42, 1. + q.x*lean);
  return vec3(q.x/z, q.y*squash/z, z);
}
// One band: a crisp edge on one side, a long soft fade on the other.
float band(float x){ return bandOf(x, soft); }
float fluid(float x){ return fluidOf(x, soft); }
// Brightness that travels outward, so each shape lights up as a pulse passes.
float pulse(float r){ return .66 + .34*cos(6.28318*(r*1.15 - time*.28)) + bass*.3; }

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

// Where a point is in the bands, and how bright. A morph mixes these instead of the finished colours.
vec2 place = vec2(0.);
float banded(float phase, float light){ place = vec2(phase, light); return band(phase - shift)*light; }
float draw(vec2 p){
  order = length(p)*.95;
#if SHAPE == 13
  return streaks(p, flow*1.1, .25);
#endif
#if SHAPE < 4
  { // the fluid shapes from the first version
    vec2 w = vec2(fbm(vec3(p*1.5, time*.09)), fbm(vec3(p*1.5+9., time*.09))) - .5;
    vec2 q = p + w*warp*(.75 + mid*.6); float h;
    if (SHAPE == 0) h = fbm(vec3(q*1.15+3., time*.05))*1.5;
    else if (SHAPE == 1) h = length((q-vec2(.05))*vec2(1.,.86))*.85;
    else if (SHAPE == 2) h = length((q-vec2(0.,1.12))*vec2(1.25,.8))*.75;
    else { vec2 d = abs(q)/vec2(.5,.889); h = pow(pow(d.x,3.)+pow(d.y,3.)+.02, 1./3.)*.5; }
    order = SHAPE == 0 ? smoothstep(.35,1.15,h) : SHAPE == 1 ? h*1.1 : SHAPE == 2 ? (h-.1)*.75 : h*1.6; // peaks last, rings outward, arcs downward
    h += treble*.022*sin(p.y*34. + p.x*21. + time*7.);
    place = vec2(h*bands, .88+.2*bass);
    return fluid(place.x - shift)*place.y;
  }
#endif
  float sway = sin(time*.23)*.1, b = bands*.62, r;
#if SHAPE == 4
  { // discs
    vec3 q = tilt(p-vec2(-.08,.1), .5+sway, .42, 1.6); r = length(q.xy);
    order = r*.95; return banded(r*b*1.5, pulse(r));
  }
#endif
#if SHAPE == 5
  { // frames
    vec3 q = tilt(p-vec2(.04,-.02), .95+sway, .45, 1.2); r = max(abs(q.x),abs(q.y));
    order = r*1.1; return banded(r*b*1.7, pulse(r));
  }
#endif
#if SHAPE == 6
  { // zigzag
    vec3 q = tilt(p, -1.15+sway, .7, 1.); float tri = abs(fract(q.y*1.35+.2)-.5)*2.;
    r = q.x + tri*.34; order = .4 + r*.5; /* sweeps across */ return banded(r*b*.95, pulse(r*.8));
  }
#endif
#if SHAPE == 7
  { // prism
    vec3 q = tilt(p-vec2(-.02,-.06), .35-sway, .55, 1.1);
    r = max(-q.y, max(dot(q.xy,vec2(.866,.5)), dot(q.xy,vec2(-.866,.5))));
    order = r*1.4; return banded(r*b*2., pulse(r*1.4));
  }
#endif
#if SHAPE == 8
  { // blocks
    vec3 q = tilt(p, .18+sway*.5, .5, 1.); vec2 g = q.xy*vec2(b*.95, b*1.25) + vec2(-flow*.35, .5);
    vec2 id = floor(g), f = fract(g); float k = hash1(id.x*17.3+id.y*41.7); order = hash1(k*57.+2.); // one by one, in no order
    float lit = smoothstep(.2,.7, .5+.5*sin(time*(.5+k*.6)+k*40.)+bass*.25)*step(k,.8);
    float tall = .3+.6*hash1(k*91.);
    float y = 1.-smoothstep(tall*.5-.05-.08*soft, tall*.5, abs(f.y-.5));
    return smoothstep(.02,.02+mix(.03,.1,soft),f.x)*pow(1.-f.x, mix(.7,1.5,soft))*y*lit*1.5;
  }
#endif
#if SHAPE == 9
  { // blades
    vec3 q = tilt(p, .62+sway*.5, .35, 1.); order = .5 + q.x*.65; float x = q.x*b*2.6 - flow*.5, i = floor(x), f = fract(x)-.5;
    float len = .3+.24*sin(i*.9 - time*1.1)+bass*.12, y = q.y - .1*sin(i*.7+time*.4);
    len *= .25+.75*fade(); // blades grow and shrink
    float w = .46*sqrt(max(0., 1.-y*y/(len*len))); if (w < .02) return 0.;
    float d = (f+w)/(2.*w); // 0 at the crisp edge, 1 at the soft edge
    return smoothstep(0.,.14,d)*(1.-smoothstep(.3,1.,d))*(.55+.6*(1.-abs(y)/len));
  }
#endif
#if SHAPE == 10
  { // crescents
    vec3 q = tilt(p-vec2(.1,.34), .4+sway, .2, 1.); float c = .72, m = 1.-c*c;
    r = (c*q.y + sqrt(c*c*q.y*q.y + m*dot(q.xy,q.xy)))/m;
    order = r*.36; return banded(r*b*.62, pulse(r*.5));
  }
#endif
#if SHAPE == 11
  { // swirl
    vec3 q = tilt(p, -.75+sway, .45, 1.); q.y += (.5*sin(q.x*2.6+time*.2))*(.35+warp*.5);
    r = length(q.xy*vec2(.8,2.1)); order = r*.55; return banded(r*b*1.15, pulse(r*.6));
  }
#endif
#if SHAPE == 12
  vec3 q = tilt(p-vec2(0.,.12), -.22+sway, .5, 1.); // arches
  r = q.y > 0. ? max(abs(q.x), q.y*.8) : abs(q.x);
  order = r*1.1; return banded(r*b*1.9, pulse(r)*smoothstep(-.95,-.1,q.y));
#endif
  return 0.;
}
float field(vec2 p){ float v = draw(p); return showing < 1. ? v*fade() : v; }
// How much colour is allowed here. Leaves a quiet area behind the text.
float presence(vec2 p){
  float wob = (fbm(vec3(p*2.2+20., time*.08))-.5)*.3;
  float r = length(p*vec2(1.5,.86)) + wob + bass*.06;
  if (SHAPE == 2) r = smoothstep(-.55,.95,p.y)*1.15 + wob*.8 + bass*.07;
  // Up to 1 the middle clears. From there to 2 the pattern also draws back towards the corners and dims.
  float clear = min(1., calm), away = max(0., calm-1.);
  return mix(1., smoothstep(mix(.4,.66,away), mix(.94,1.2,away), r)*mix(.93,.85,away) + .07*(1.-away), clear);
}
vec3 ramp(float v, vec3 c[4]){
  vec3 k = mix(c[0], c[1], smoothstep(0.,.36,v));
  k = mix(k, c[2], smoothstep(.3,.66,v)); return mix(k, c[3], smoothstep(.6,.98,v));
}
vec3 paint(vec2 p, vec3 c[4]){
  float v = field(p);
  if (trail > 0. && SHAPE > 3 && SHAPE < 13) { // sideways smear, dim enough to stay in the first colour
    float j = hash(vec3(gl_FragCoord.xy, 3.)), s = 0.;
    for (int i = 0; i < 5; i++) { float o = (float(i)+j)/5.; s += field(p+vec2(o*.3,0.))*(1.-o); }
    float rough = smoothstep(.3,.75, noise(vec3(p.y*15., p.x*1.5, time*.2)));
    v = max(v, s/2.5*trail*.75*rough*(1.-.8*max(0., calm-1.))); // fewer details when calm
  }
  return ramp(clamp(v,0.,1.)*presence(p), c);
}
void main(){
  vec2 p = (gl_FragCoord.xy - .5*res)/res.x*zoom;
  if (mapping) { float v = draw(p); frag = vec4(place, presence(p), v); }
  else frag = vec4(paint(p, pal), 1.);
}
