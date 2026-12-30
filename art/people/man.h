#pragma once
#include "../parts.h"

namespace osmund {
const V VIO = rgb(0x9a58ff);
struct Frame { V o, x, y, z; V at(float a, float b, float c) const { return o + x * a + y * b + z * c; } };
inline Frame frameOf(V o, V x, V y) { Frame f; f.o = o; f.y = norm(y); f.z = norm(cross(x, f.y)); f.x = cross(f.y, f.z); return f; }
// Ridges that wander the way creases in cloth do, 0 to 1.
inline float crease(float u, float v, float seed) { auto one = [&](float k, float s) { float n = 1 - std::min(1.f, std::fabs(noise({u * k, v * k, s})) * 2.6f); return n * n * (3 - 2 * n); }; return .72f * one(1, seed) + .28f * one(2.1f, seed + 4.3f); }

// The bottles light him from below. The tracer has no lamps down there, so that light is painted: every fold, finger and thread is a cone whose glow
// rises along `u`, and `reach` works out how much a surface at p facing n would catch.
struct Kit {
  Sculpt& S; V eye, trayAt, trayUp; struct Spot { V at; float w, r; }; std::vector<Spot> spots;
  float reach(V p, V n, float k = 1) const {
    float s = 0, over = smooth(-.03f, .05f, dot(p - trayAt, trayUp));
    for (size_t i = 0; i < spots.size(); i++) { auto& l = spots[i]; V d = l.at - p; float L = len(d) + 1e-4f, c = std::max(0.f, dot(n, d) / L); s += l.w * (.04f + .96f * c * c) / (1 + L * L / (l.r * l.r)) * (i > 1 ? 1 : over); }
    return std::pow(clamp(s * k), 1 / 2.2f);
  }
  void rod(int m, V a, V b, float r0, float r1, V n, float flat = 1) { S.cone(m, a, b, r0, r1, reach(a, n), reach(b, n), flat, n); }
  void plain(int m, V a, V b, float r0, float r1, float flat = 1, V n = {0, 0, 1}) { S.cone(m, a, b, r0, r1, 0, 0, flat, n); }
  // A cord or a flat strip through points; n is the way it faces at each of them.
  void strand(int m, const std::vector<V>& p, const std::vector<V>& n, float r0, float r1, int seg, float flat = 1) {
    for (int i = 0; i < seg; i++) { float a = float(i) / seg, b = float(i + 1) / seg; V pa = Sculpt::curve(p, a), pb = Sculpt::curve(p, b), na = norm(Sculpt::curve(n, a)), nb = norm(Sculpt::curve(n, b)); S.cone(m, pa, pb, mix(r0, r1, a), mix(r0, r1, b), reach(pa, na), reach(pb, nb), flat, na + nb); }
  }
  // One turn of a ribbed scarf round a centre: ribs follow the roll of the cloth.
  void wrap(int m, int fill, V c, V up, V fwd, float rx, float rz, float h, float b, int ribs, float a0, float a1, int seg, float ph) {
    up = norm(up); V sd = norm(cross(fwd, up)); fwd = cross(up, sd);
    auto out = [&](float a) { return norm(fwd * (std::cos(a) / rx) + sd * (std::sin(a) / rz)); };
    auto at = [&](float a) { return c + fwd * (std::cos(a) * rx) + sd * (std::sin(a) * rz) + up * (.007f * std::sin(2.1f * a + ph)); };
    auto tall = [&](float a) { return h * (1 + .22f * std::sin(1.9f * a + ph * 2.3f)) * mix(1.f, .62f, smooth(.5f, 1.4f, a)); };
    for (int i = 0; i < seg; i++) {
      float a = mix(a0, a1, float(i) / seg), a2 = mix(a0, a1, float(i + 1) / seg); S.cone(fill, at(a), at(a2), h * .86f, h * .86f, 0, 0, b / h * .72f, out(a));
      for (int j = 0; j < ribs; j++) {
        auto rib = [&](float q, V& n) { float t = mix(-1.35f, 1.3f, (j + .5f) / ribs) + .1f * std::sin(q * 2.7f + ph + j * .4f); n = norm(out(q) * (std::cos(t) * tall(q)) + up * (std::sin(t) * b)); return at(q) + out(q) * (b * std::cos(t)) + up * (tall(q) * std::sin(t)); };
        V n0, n1, p0 = rib(a, n0), p1 = rib(a2, n1); S.cone(m, p0, p1, h * 1.15f / ribs, h * 1.15f / ribs, reach(p0, n0), reach(p1, n1));
      }
    }
  }
  // Cloth whose surface is any function of two numbers: strips side by side, each facing the way the folds turn it there.
  template <class F> V facing(F& at, float a, float t, float side) const { const float e = .02f; return norm(cross(at(a + e, t) - at(a - e, t), at(a, t + e) - at(a, t - e))) * side; }
  template <class F> void cloth(int m, F at, float a0, float a1, int strips, float t0, float t1, int seg, float w, float side = 1, float flat = 1, float k = 1) {
    for (int i = 0; i < strips; i++) { float a = mix(a0, a1, (i + .5f) / strips); for (int j = 0; j < seg; j++) {
      float u = mix(t0, t1, float(j) / seg), v = mix(t0, t1, float(j + 1) / seg); V n0 = facing(at, a, u, side), n1 = facing(at, a, v, side), p0 = at(a, u) - n0 * (w * flat), p1 = at(a, v) - n1 * (w * flat); S.cone(m, p0, p1, w, w, reach(p0, n0, k), reach(p1, n1, k), flat, n0 + n1); } }
  }
  // One soft fold lying on a surface from (a0, t0) to (a1, t1): thin at both ends, its lit flank turned to the bottles.
  template <class F> void fold(int m, F at, float a0, float t0, float a1, float t1, float bow, float r, int seg, float side = 1, float k = 1) {
    V p0; float r0 = 0, u0 = 0;
    for (int i = 0; i <= seg; i++) { float s = float(i) / seg, a = mix(a0, a1, s) + bow * std::sin(PI * s), t = mix(t0, t1, s); V n = facing(at, a, t, side), p = at(a, t) - n * (r * .5f); float w = r * (.25f + .75f * std::pow(std::sin(PI * clamp(s, .04f, .96f)), .7f)); V l = spots[0].at - p; l = norm(l - n * dot(l, n)); float u = reach(p, norm(n + l * .7f), k); if (i) S.cone(m, p0, p, r0, w, u0, u); p0 = p; r0 = w; u0 = u; }
  }
  // Small stitches along (slant 9) or across (slant 0) the line from (a0, t0) to (a1, t1) of a surface.
  template <class F> void stitch(int m, F at, float a0, float t0, float a1, float t1, int n, float L, float side = 1, float slant = .35f, float r = .0013f) {
    for (int i = 0; i < n; i++) { float s = (i + .5f) / n, a = mix(a0, a1, s), t = mix(t0, t1, s); V f = facing(at, a, t, side), p = at(a, t) + f * (r * .5f + .0009f), d = norm(at(mix(a0, a1, s + .02f), mix(t0, t1, s + .02f)) - at(a, t)), c = norm(cross(f, d) + d * slant); rod(m, p - c * (L * .5f), p + c * (L * .5f), r, r, f); }
  }
  // A horn button with a raised rim and two holes, its lower half in the light.
  void button(int m, int hole, V p, V n, float r) {
    n = norm(n); V l = trayAt - p; l = norm(l - n * dot(l, n)); V x = cross(l, n); float u = reach(p, norm(n + l * .8f)); S.cone(m, p - l * (r * .35f), p + l * (r * .35f), r * .9f, r * .9f, u * .3f, u, .3f, n);
    S.ring(m, p + n * (r * .2f), n, r * .9f, r * .15f); for (float s : {-1.f, 1.f}) S.ell(hole, p + n * (r * .28f) + x * (r * .26f * s), {r * .15f, r * .15f, r * .15f});
  }
  // A long thin hand in a fingerless glove. w = wrist, arm = the way the forearm points, f = towards the knuckles, n = out of the palm, side = 1 for a right hand.
  // bend = how far each finger folds at its three joints, fan = how far it leans towards the thumb (degrees); thumb = the directions of its three bones along f, n and the thumb's side.
  void hand(V w, V arm, V f, V n, float side, const float (&bend)[4][3], const float (&fan)[4], const V (&thumb)[3], int skinM, int gloveM, int nailM, float s = 1) {
    f = norm(f); arm = norm(arm); n = norm(n - f * dot(n, f)); V t = cross(f, n) * side; const float D = PI / 180;
    const float bf[4]{.088f, .093f, .088f, .079f}, bt[4]{.029f, .0095f, -.0105f, -.029f}, bn[4]{.002f, -.003f, -.001f, .005f}, L[4][3]{{.053f, .034f, .027f}, {.058f, .038f, .028f}, {.054f, .036f, .028f}, {.043f, .027f, .024f}}, R[4]{.0086f, .0088f, .0083f, .0074f};
    auto W = [&](float a, float b, float c) { return w + (f * a + n * b + t * c) * s; };
    auto face = [&](V p, V d) { V to{}; float best = 0; for (auto& l : spots) { V q = l.at - p; float k = l.w / (1 + dot2(q) / (l.r * l.r)); if (k > best) best = k, to = q; } return norm(to - d * dot(to, d)); }; // the side of a bone that the light falls on
    auto bone = [&](int m, V a, V b, float r0, float r1, bool two = true) { V d = norm(b - a), v = norm(eye - d * dot(eye, d)), l = face(mix(a, b, .5f), d); S.cone(m, a, b, r0, r1, reach(a, norm(v + l * .2f), .8f), reach(b, norm(v + l * .2f), .8f)); if (two) { V h = norm(l + v * .8f); a += l * (r0 * .24f); b += l * (r1 * .24f); S.cone(m, a, b, r0 * .86f, r1 * .86f, reach(a, h), reach(b, h)); } };
    S.group(.009f * s); // the palm, inside the glove
    auto palm = [&](float a, float q) { float hw = mix(.02f, .0365f, smooth(-.1f, .8f, a)), hn = .0135f + .0014f * std::cos(q * 7) * a; return W(.006f + .084f * a, std::sin(q) * hn + .004f * (1 - a), std::cos(q) * hw + (q > PI || q < 0 ? 0 : .004f * std::sin(q))); };
    float qe = std::atan2(dot(eye, n), dot(eye, t)); cloth(gloveM, palm, 0, 1, 6, qe - 1.8f, qe + 1.8f, 6, .0088f * s, side); V nv = norm(eye * .8f + n * .6f); rod(gloveM, W(.01f, 0, 0), W(.08f, 0, 0), .0105f * s, .0105f * s, nv);
    rod(gloveM, W(.012f, .012f, .012f), W(.05f, .013f, .026f), .014f * s, .012f * s, nv);
    std::vector<V> wr{w - arm * (.085f * s), w - arm * (.03f * s), W(.018f, 0, 0)}; V top = norm(eye + V{0, .3f, 0}); strand(gloveM, wr, {top, top, top}, .0205f * s, .019f * s, 4, .8f); { std::vector<V> low = wr; for (auto& q : low) q += n * (.0055f * s); strand(gloveM, low, {n, n, n}, .0165f * s, .0155f * s, 4, .8f); }
    V c0 = W(.022f, .013f, .021f), c1 = c0 + norm(f * thumb[0].x + n * thumb[0].y + t * thumb[0].z) * (.046f * s), c2 = c1 + norm(f * thumb[1].x + n * thumb[1].y + t * thumb[1].z) * (.038f * s), c3 = c2 + norm(f * thumb[2].x + n * thumb[2].y + t * thumb[2].z) * (.03f * s);
    bone(gloveM, c0, c1, .0135f * s, .0118f * s, false); bone(gloveM, c1, mix(c1, c2, .5f), .0118f * s, .0112f * s, false);
    V P[4][4], B[4]; for (int i = 0; i < 4; i++) { V d0 = f * std::cos(fan[i] * D) + t * std::sin(fan[i] * D); float g = 0; P[i][0] = W(bf[i], bn[i], bt[i]); for (int j = 0; j < 3; j++) { g += bend[i][j] * D; P[i][j + 1] = P[i][j] + (d0 * std::cos(g) + n * std::sin(g)) * (L[i][j] * s); } B[i] = d0 * std::sin(g) - n * std::cos(g); bone(gloveM, P[i][0], mix(P[i][0], P[i][1], .6f), (R[i] + .0028f) * s, (R[i] + .002f) * s, false); }
    S.group(.0012f); for (int i = 0; i < 4; i++) S.ring(gloveM, mix(P[i][0], P[i][1], .62f), P[i][1] - P[i][0], (R[i] + .0004f) * s, .0022f * s); S.ring(gloveM, mix(c1, c2, .53f), c2 - c1, .0096f * s, .0024f * s);
    for (int i = 0; i < 8; i++) { float q = .04f + i * .095f; V a = Sculpt::curve(wr, q), d = Sculpt::curve(wr, q + .02f) - a; S.ring(gloveM, a, d, .0222f * s, .0032f * s); } // the ribbed cuff
    S.group(.007f * s); // bare bony fingers
    for (int i = 0; i < 4; i++) { float r = R[i] * s; V k = mix(P[i][0], P[i][1], .5f); bone(skinM, k, P[i][1], r * .95f, r * .92f); bone(skinM, P[i][1], P[i][2], r * .88f, r * .8f); bone(skinM, P[i][2], P[i][3], r * .78f, r * .6f); }
    bone(skinM, mix(c1, c2, .4f), c2, .0098f * s, .0096f * s); bone(skinM, c2, c3, .0094f * s, .0072f * s);
    S.group(.0006f); for (int i = 0; i < 4; i++) { V d = norm(P[i][3] - P[i][2]); S.ell(nailM, mix(P[i][2], P[i][3], .88f) + B[i] * (R[i] * .46f * s), V{.0075f, .002f, .0046f} * s, d, B[i]); }
  }
};
}

inline void man(Sculpt& S, Shot& sh, int) {
  using namespace osmund;
  sh.low = .91f; sh.high = 1.95f; sh.mid = 0; sh.yaw = 66; sh.pitch = 0; sh.dx = -.1f;
  sh.key = {.42f, .44f, .5f}; sh.rimA = {1.7f, 2.1f, 2.8f}; sh.rimB = {.2f, .2f, .5f};
  if (getenv("MAN_BRIGHT")) sh.key = {1.8f, 1.8f, 1.8f};
  if (const char* z = getenv("MAN_ZOOM")) { float a, b, c; sscanf(z, "%f,%f,%f", &a, &b, &c); sh.low = a; sh.high = b; sh.dx = -c / ((b - a) * .5f); if (c < 0) sh.dx = c / ((b - a) * .5f); if (c > 0) sh.dx = c / ((b - a) * .5f); }
  const V eye{.914f, 0, -.407f}; // towards the viewer

  int felt = S.mat(skin(0x26231f, 0x100e0f, CLOTH, .004f, 4, .8f, .8f)), under = S.mat(lit(skin(0x1c191b, 0x0c0b0d, CLOTH, .003f, 4, .85f, .6f), VIO * .5f, 0, 5, 0, 1)), ribbon = S.mat(skin(0x4d444a, 0x2a2529, CLOTH, .001f, 12, .5f, .7f));
  int coat = S.mat(lit(skin(0x332c29, 0x171314, CLOTH, .003f, 6, .78f, .9f), VIO * .26f, 0, 5, 0, 1)), patch = S.mat(lit(skin(0x4a4138, 0x2a231f, CLOTH, .002f, 11, .85f, .8f), VIO * .26f, 0, 5, 0, 1)), thread = S.mat(lit(skin(0x7b7064, 0x544b41, CLOTH, 0, 1, .8f), VIO * .6f, 0, 5, 0, 1)), dark = S.mat(skin(0x0a090a, 0x050405, SMOOTH, 0, 1, .9f));
  int wool = S.mat(lit(skin(0x6b625c, 0x35302f, CLOTH, .002f, 9, .8f, .9f), VIO * .42f, 0, 5, 0, 1)), woolIn = S.mat(skin(0x1a1716, 0x0c0b0b, CLOTH, .002f, 6, .9f)), hair = S.mat(skin(0x6f6b69, 0x3f3b3a, SMOOTH, 0, 1, .6f, .5f));
  int rust = S.mat(lit(skin(0x8a4c2a, 0x4c2716, CLOTH, .002f, 9, .8f, .9f), VIO * .2f, 0, 5, 0, 1)), horn = S.mat(lit(skin(0x75634e, 0x3c3127, SMOOTH, 0, 1, .28f), VIO * .8f, 0, 5, 0, 1)), paper = S.mat(skin(0x9c8e72, 0x6f6048, SMOOTH, 0, 1, .7f));
  int twig = S.mat(skin(0x6d6046, 0x3d3524, BARK, 0, 1, .7f)), pod = S.mat(skin(0x908a74, 0x5b5645, SMOOTH, 0, 1, .4f, .3f)); S.mats[pod].through = .45f;
  int skinM = S.mat(lit(skin(0x86776c, 0x4c403a, HIDE, .0008f, 14, .5f), VIO * 1.1f, 0, 5, 0, 1)), glove = S.mat(lit(skin(0x4d4546, 0x2a2526, CLOTH, .002f, 12, .85f, 1), VIO * .55f, 0, 5, 0, 1)), nail = S.mat(skin(0x9a897a, 0x6a5848, SMOOTH, 0, 1, .3f));
  int wood = S.mat(skin(0x4c3828, 0x1e140e, BARK, .003f, 5, .55f)), strap = S.mat(lit(skin(0x3a2a1e, 0x1a120d, HIDE, .001f, 9, .5f), VIO * .3f, 0, 5, 0, 1)), iron = S.mat(steel(0x7d7060, 0x3a322a, .5f)), twine = S.mat(lit(skin(0x8a7a5c, 0x4c412d, CLOTH, 0, 1, .8f), VIO * .5f, 0, 5, 0, 1));
  S.mats[iron].metal = .45f; int glass = S.mat(lit(skin(0x0c0a13, 0x040307, SMOOTH, 0, 1, .1f), VIO * .8f, .8f, 26, 0, .32f)), glassH = S.mat(lit(skin(0x0c0a13, 0x040307, SMOOTH, 0, 1, .1f), VIO, .8f, 24, 0, .5f)), cork = S.mat(skin(0x7c6248, 0x40301f, BARK, .0015f, 9, .8f));

  Frame T = frameOf({.3f, 1.125f, 0}, {.97f, -.24f, -.08f}, {.24f, .97f, 0}); // the tray
  V wF{.17f, 1.435f, .2f}, fF = norm({.55f, .12f, .8f}), nF = norm(V{.07f, -.99f, .1f}), tF = cross(fF, nF), pinch = wF + fF * .1015f + nF * .096f + tF * .029f, drop = pinch - V{0, .118f, 0};
  Kit K{S, eye, T.o, T.y, {{T.at(-.05f, .02f, .07f), .9f, .1f}, {T.at(-.05f, .02f, -.09f), .9f, .1f}, {drop + V{0, .03f, 0}, .7f, .045f}}};

  // the coat: a thin stooped body leaning back from the light
  V hip{-.04f, .88f, 0}, chest{-.06f, 1.24f, -.03f}, neck{-.04f, 1.42f, -.055f}, sN{-.07f, 1.4f, -.222f}, sF{-.05f, 1.415f, .105f}, eN{-.045f, 1.135f, -.265f}, wN{.25f, 1.205f, -.225f}, eF{.05f, 1.215f, .135f};
  auto body = [&](float a, float t) { V c = Sculpt::curve(std::vector<V>{neck + V{-.01f, 0, 0}, chest + V{0, .07f, 0}, {-.055f, 1.13f, -.02f}, {-.05f, 1.0f, 0}, hip}, t); float r = Sculpt::curve(std::vector<float>{.075f, .112f, .12f, .125f, .15f}, t) + .02f * (crease(a * 2.2f, t * 1.1f, 3) - .4f) * smooth(0, .3f, t) + (a > -.25f ? .006f : 0); return c + V{std::cos(a) * r, 0, std::sin(a) * r * 1.35f}; };
  S.group(.012f); K.cloth(coat, body, -2.1f, 1.5f, 19, 0, 1, 5, .0185f, 1, 1, .6f); K.plain(dark, neck, chest, .06f, .1f); K.plain(dark, chest, hip, .1f, .12f); K.plain(dark, chest + V{0, 0, -.05f}, hip + V{0, 0, -.05f}, .09f, .11f); K.plain(dark, chest + V{0, 0, .05f}, hip + V{0, 0, .05f}, .09f, .11f);
  S.group(.03f); K.plain(coat, neck + V{-.03f, .01f, 0}, sN, .055f, .056f); K.plain(coat, neck + V{-.03f, .01f, 0}, sF, .055f, .054f); S.ell(coat, {-.12f, 1.38f, -.06f}, {.09f, .11f, .13f}); S.ell(coat, sN, {.062f, .056f, .06f}); S.ell(coat, sF, {.06f, .055f, .058f}); K.plain(coat, sN, mix(sN, eN, .5f), .058f, .055f); K.plain(coat, sF, mix(sF, eF, .5f), .055f, .052f);
  // his left lapel lies open under the scarf; its edge is worn and stitched
  auto on = [&](float a, float t, float d) { return body(a, t) + K.facing(body, a, t, 1) * d; };
  auto lapel = [&](float k, float s) { float a = mix(mix(-.85f, .08f, s), mix(-1.2f, .0f, s), k), t = mix(mix(.07f, .35f, s), mix(.2f, .38f, s) + .035f * std::sin(PI * s), k); return on(a, t, .007f + .012f * std::sin(k * 2.5f)); };
  S.group(.003f); K.cloth(coat, lapel, 0, 1, 5, 0, 1, 5, .0105f, -1, .4f, .9f);
  { std::vector<V> p, n; for (int i = 0; i <= 8; i++) { float s = i / 8.f; V f = K.facing(lapel, .97f, s, -1), d = norm(lapel(1, s) - lapel(.8f, s)); p.push_back(lapel(1.02f, s)); n.push_back(norm(f * .5f + d)); } S.group(.001f); K.strand(patch, p, n, .0032f, .0032f, 10); K.stitch(thread, lapel, .84f, .02f, .84f, .98f, 15, .0065f, -1, 9); }
  // sleeves: a plain tube of cloth, sagging underneath, with the folds laid on it one by one
  auto sleeve = [&](V a, V b, float r0, float r1, float sag) { V d = norm(b - a), x = norm(eye - d * dot(eye, d)), z = cross(d, x); return [=](float q, float t) { V o = x * std::cos(q) + z * std::sin(q); return a + (b - a) * t + o * (mix(r0, r1, t) + sag * std::max(0.f, -o.y) * smooth(0, .8f, t)); }; };
  V cN = mix(eN, wN, .82f), cF = mix(eF, wF, .72f);
  auto lF = sleeve(eF, cF, .052f, .046f, .014f); S.group(.012f); K.plain(dark, eF, cF, .036f, .032f); K.cloth(coat, lF, -2.f, 2.f, 10, 0, 1, 3, .0165f, 1, 1, .7f);
  K.fold(coat, lF, -1.6f, .0f, 1.2f, .24f, .1f, .015f, 6, 1, .75f); K.fold(coat, lF, -.9f, .16f, 1.7f, .56f, .2f, .013f, 6, 1, .8f); K.fold(coat, lF, -1.7f, .5f, .3f, .4f, .0f, .013f, 5, 1, .75f); K.fold(coat, lF, .0f, .52f, 1.7f, .9f, .0f, .01f, 5, 1, .8f); K.fold(coat, lF, -1.6f, .7f, .2f, .84f, .0f, .009f, 4, 1, .8f);
  auto uN = sleeve(sN, eN, .06f, .053f, 0), lN = sleeve(eN, cN, .053f, .046f, .012f); const V under_{.5f, -.6f, .5f};
  auto tube = [&](V a, V b, float r0, float r1, float sag) { S.cone(coat, a, b, r0, r1, K.reach(a, under_, .5f), K.reach(b, under_, .5f)); if (sag > 0) { V m = mix(a, b, .4f) - V{0, sag, 0}, e = b - V{0, sag * .8f, 0}; S.cone(coat, m, e, mix(r0, r1, .5f) * .96f, r1 * .96f, K.reach(m, under_, .5f), K.reach(e, under_, .5f)); } };
  auto uF = sleeve(sF, eF, .057f, .052f, 0); S.group(.016f); tube(sF, eF, .057f, .052f, 0); K.fold(coat, uF, -1.2f, .1f, 1.0f, .55f, .2f, .013f, 5); K.fold(coat, uF, -1.3f, .42f, 1.1f, .95f, .1f, .014f, 5);
  S.group(.014f); K.plain(dark, sN, eN, .044f, .04f); K.cloth(coat, uN, -2.f, 2.f, 10, 0, 1, 3, .019f, 1, 1, .7f); tube(eN, mix(eN, wN, .62f), .053f, .047f, .012f); S.group(); K.plain(dark, mix(eN, wN, .6f), mix(eN, wN, .72f), .049f, .034f); S.group(.016f);
  K.fold(coat, uN, -1.2f, .02f, .9f, .46f, .2f, .013f, 6, 1, .8f); K.fold(coat, uN, -1.3f, .25f, 1.3f, .82f, .2f, .015f, 6, 1, .8f); K.fold(coat, uN, -.9f, .6f, 1.4f, 1.02f, .1f, .014f, 6, 1, .8f); K.fold(coat, uN, -1.4f, .8f, .5f, 1.05f, .0f, .013f, 5); K.fold(coat, uN, .3f, .06f, 1.5f, .56f, .1f, .012f, 5, 1, .8f);
  K.fold(coat, lN, -1.2f, .1f, 1.3f, .16f, .0f, .014f, 6); K.fold(coat, lN, -1.4f, .3f, 1.0f, .36f, .1f, .013f, 6); K.fold(coat, lN, -.9f, .52f, 1.4f, .5f, .0f, .012f, 5); K.fold(coat, lN, -1.3f, .7f, .7f, .78f, .0f, .01f, 5);
  { auto pat = [&](float q, float t) { return uN(q, t) + K.facing(uN, q, t, 1) * (.0085f + .002f * std::sin(q * 7 + t * 9)); }; S.group(.002f); K.cloth(patch, pat, -.72f, .42f, 5, .46f, .8f, 2, .0074f, 1, .5f, .8f); S.group(); for (int i : {0, 1}) { K.stitch(thread, pat, -.72f, i ? .8f : .46f, .42f, i ? .8f : .46f, 6, .009f); K.stitch(thread, pat, i ? .42f : -.72f, .46f, i ? .42f : -.72f, .8f, 7, .009f); } }
  // turned-back cuffs
  auto cuff = [&](V a, V b, float r, float flare) { auto at = sleeve(a, b, r, r + flare, .006f); S.group(.004f); K.cloth(patch, at, -PI, PI, 15, 0, 1, 2, .0135f, 1, .26f, .6f); return at; };
  { auto at = cuff(mix(eN, wN, .62f), mix(eN, wN, .85f), .052f, .004f); S.group(.0006f); for (float t : {.26f, .72f}) K.button(horn, dark, at(-.25f, t) + K.facing(at, -.25f, t, 1) * .002f, K.facing(at, -.25f, t, 1), .0105f); }
  cuff(mix(eF, wF, .56f), mix(eF, wF, .79f), .052f, .005f);

  // hands: one holds a bottle out by a thread, the other lies on his chest over the end of the scarf
  { const float bend[4][3]{{50, 45, 20}, {38, 40, 18}, {24, 32, 16}, {10, 28, 14}}, fan[4]{0, -3, -8, -15}; const V th[3]{{.62f, .7f, .3f}, {.7f, .71f, 0}, {.55f, .78f, -.25f}}; K.hand(wF, wF - eF, fF, nF, 1, bend, fan, th, skinM, glove, nail); }
  { const float bend[4][3]{{4, 50, 28}, {6, 52, 28}, {8, 50, 28}, {12, 46, 26}}, fan[4]{7, 1, -5, -12}; const V th[3]{{.75f, .15f, .6f}, {.9f, .3f, .25f}, {.85f, .5f, 0}}; K.hand(wN, wN - eN, {.93f, -.33f, .12f}, {-.33f, -.94f, 0}, -1, bend, fan, th, skinM, glove, nail); }

  // the head: only dark, between the brim and the scarf
  V hd{.02f, 1.565f, -.062f}; S.group(.02f); S.ell(dark, hd, {.092f, .115f, .074f}, {1, -.2f, 0}); K.plain(dark, neck, hd, .055f, .06f);
  // the scarf
  S.group(.003f);
  K.wrap(wool, woolIn, {-.004f, 1.398f, -.05f}, {.3f, 1, .2f}, {1, 0, 0}, .134f, .15f, .037f, .026f, 6, -2.1f, 1.75f, 12, .3f);
  K.wrap(wool, woolIn, {.0f, 1.447f, -.06f}, {.02f, 1, -.24f}, {1, 0, 0}, .116f, .12f, .03f, .022f, 5, -2.1f, 1.7f, 11, 1.9f);
  K.wrap(wool, woolIn, {.012f, 1.487f, -.062f}, {.2f, 1, .16f}, {1, 0, 0}, .11f, .106f, .028f, .02f, 5, -2.1f, 1.7f, 11, 3.4f);
  K.wrap(wool, woolIn, {.02f, 1.534f, -.062f}, {-.12f, 1, -.08f}, {1, 0, 0}, .112f, .092f, .036f, .015f, 7, -2.1f, 1.7f, 10, 5.1f);
  // its loose end, with a fringe, hangs into the light
  { auto tail = [&](float a, float t) { return V{.082f + .008f * std::sin(a * 9 + t * 4) + .012f * t, 1.385f - .145f * t, .034f + a * (1 + .25f * t) - .01f * std::sin(t * 3)}; };
    S.group(.002f); K.cloth(wool, tail, -.034f, .034f, 7, 0, .6f, 3, .0056f); K.cloth(rust, tail, -.034f, .034f, 7, .6f, .8f, 1, .0056f); K.cloth(wool, tail, -.034f, .034f, 7, .8f, 1, 1, .0056f); { auto back = [&](float a, float t) { return tail(a, t) - V{.0065f, 0, 0}; }; K.cloth(woolIn, back, -.032f, .032f, 3, 0, .98f, 2, .011f, 1, .4f); }
    S.group(); for (int i = 0; i < 13; i++) { float a = mix(-.034f, .034f, (i + .5f) / 13); V p0 = tail(a, .99f) - V{.004f, 0, 0}, p1 = p0 + V{S.rng.r(-.006f, .01f), -S.rng.r(.022f, .034f), S.rng.r(-.006f, .006f)}; K.rod(wool, p0, p1, .0024f, .0016f, {.8f, -.6f, 0}); } }
  // the collar, turned up
  auto collar = [&](float a, float t) { float back = smooth(.75f, 2.1f, std::fabs(a)), up = .125f * back * (1 - .1f * std::sin(a * 6)); V c{-.045f, 1.41f, -.055f}; float rx = .13f + .03f * t, rz = .152f + (.032f + .008f * std::sin(a * 5)) * t; return c + V{std::cos(a) * rx, up * t + .014f * back, std::sin(a) * rz}; };
  S.group(.008f); K.cloth(coat, collar, -2.9f, -.9f, 16, 0, 1, 3, .013f, 1, .26f);
  // thin grey hair falls from under the hat into the scarf
  S.group(.0015f); for (int i = 0; i < 19; i++) { bool stray = i > 14; float a = stray ? S.rng.r(-2.4f, -1.0f) : mix(-2.45f, -.95f, (i + .5f) / 15) + S.rng.r(-.03f, .03f), w = S.rng.r(.8f, 1.2f); V o{std::cos(a), 0, std::sin(a) * .85f}, c{.012f, 0, -.062f}, sd = V{-o.z, 0, o.x} * S.rng.r(-.012f, .012f);
    V p0 = c + o * .088f + V{0, 1.645f, 0}, p1 = c + o * (.099f + .003f * w) + sd * .5f + V{0, 1.605f, 0}, p2 = c + o * (.103f + (stray ? .012f : .004f) * w) + sd + V{0, 1.572f - .006f * w, 0}, p3 = c + o * (.112f + (stray ? .03f : .008f) * w) + sd * 1.6f + V{0, 1.548f - .012f * w, 0}; K.strand(hair, {p0, p1, p2, p3}, {o, o, o, o}, stray ? .0016f : .0046f * w, stray ? .0008f : .0016f, 3); }

  // the hat
  Frame H = frameOf({.01f, 1.655f, -.06f}, {1, 0, 0}, {.13f, 1, .05f}); const float R0 = .088f, R1 = .205f;
  auto edgeH = [&](float a) { return -.014f - .024f * std::cos(a - 1.05f) + .026f * std::cos(2 * (a + 1.25f)); };
  auto brim = [&](float a, float t, float drop) { float r = mix(R0 * .9f, R1 * (1 + .03f * std::sin(3 * a + 1)), t); return H.at(std::cos(a) * r, edgeH(a) * t * (.35f + .65f * t) + .004f * std::sin(5 * a) * t - drop, std::sin(a) * r); };
  const int NA = 30; S.group();
  for (int i = 0; i < NA; i++) { float a = i * 2 * PI / NA, b = (i + 1) * 2 * PI / NA; for (int j = 0; j < 2; j++) { float t0 = j * .55f, t1 = j ? 1 : .55f; S.tri(felt, brim(a, t0, 0), brim(b, t0, 0), brim(a, t1, 0), .003f); S.tri(felt, brim(b, t0, 0), brim(b, t1, 0), brim(a, t1, 0), .003f); } }
  auto below = [&](float a, float t) { return brim(a, t, .0085f); }; S.group(.003f); K.cloth(under, below, -3.1f, -.5f, 15, .1f, .84f, 3, .0185f, dot(K.facing(below, -2.f, .5f, 1), V{0, -1, 0}) > 0 ? 1.f : -1.f, .2f);
  S.group(.002f); for (int i = 0; i < 40; i++) { float a = i * PI / 20, b = (i + 1) * PI / 20; K.plain(ribbon, brim(a, 1, .001f), brim(b, 1, .001f), .0038f, .0038f); }
  // the crown has been sat on more than once
  const std::vector<V> cc{{0, -.01f, 0}, {-.004f, .04f, -.002f}, {-.014f, .085f, -.006f}, {-.03f, .13f, -.014f}, {-.052f, .168f, -.03f}, {-.08f, .2f, -.05f}}; const std::vector<float> cr{.09f, .087f, .081f, .08f, .077f, .073f};
  auto crown = [&](float a, float t) { V c = Sculpt::curve(cc, t); float r = Sculpt::curve(cr, t); return H.at(c.x + std::cos(a) * r, c.y, c.z + std::sin(a) * r); };
  S.group(.02f, .014f); for (int i = 0; i < 5; i++) K.plain(felt, H.at(cc[i].x, cc[i].y, cc[i].z), H.at(cc[i + 1].x, cc[i + 1].y, cc[i + 1].z), cr[i], cr[i + 1]);
  K.fold(felt, crown, -2.6f, .72f, -.5f, .56f, .1f, .011f, 6); K.fold(felt, crown, -2.4f, .52f, -1.0f, .44f, .0f, .009f, 5); K.fold(felt, crown, -.6f, .8f, .9f, .62f, .0f, .009f, 5);
  S.box(felt, H.at(-.115f, .3f, -.075f), {.2f, .09f, .2f}, .01f, H.x - H.y * -.35f, H.y - H.x * .35f - H.z * .22f, true); S.cut(H.at(.03f, .19f, .055f), {.05f, .035f, .05f}, H.x, H.y); S.cut(H.at(.075f, .115f, -.03f), {.022f, .04f, .05f}, H.x, H.y);
  auto off = [&](float a, float t, float d) { V q = crown(a, t); return q + norm(q - H.at(-.01f, (t * 5 - .25f) * .042f, -.005f)) * d; };
  S.group(.001f); for (float w : {-1.f, 1.f}) { std::vector<V> p, n; for (int i = 0; i <= 14; i++) { float a = mix(-2.6f, 1.8f, i / 14.f), t = .145f + .03f * w + .012f * std::sin(a * 2 + 1); p.push_back(off(a, t, .0062f)); n.push_back(norm(off(a, t, .1f) - off(a, t, 0))); } K.strand(ribbon, p, n, .009f, .009f, 15, .22f); }
  { V k = off(-1.35f, .15f, .012f); S.ell(ribbon, k, {.011f, .013f, .008f}, H.x, H.y); for (int i : {0, 1}) { float a = i ? -1.9f : -1.5f, e = i ? .84f : .66f; K.strand(ribbon, {k, brim(a, .38f, -.009f), brim(a - .06f, .6f, -.0065f), brim(a - .12f, e, -.006f)}, {{.4f, .9f, -.2f}, {0, 1, 0}, {0, 1, 0}, {0, 1, 0}}, .009f, .0105f, 6, .2f); } }
  { V k = off(-1.15f, .17f, .014f), tip = k + V{-.012f, .17f, -.088f}, mid = k + V{.012f, .09f, -.026f}; S.group(.001f); K.strand(twig, {k - V{0, .015f, 0}, mid, tip}, {eye, eye, eye}, .0019f, .0011f, 6);
    const float at[] = {.36f, .5f, .62f, .74f, .87f, 1}; for (int i = 0; i < 6; i++) { V p = Sculpt::curve(std::vector<V>{k - V{0, .015f, 0}, mid, tip}, at[i]), q = p + V{.012f, .016f, 0} + V{-.407f, 0, -.914f} * ((i % 2 ? 1.f : -1.f) * (.021f - .002f * i)); S.group(.0008f); K.plain(twig, p, q, .001f, .0009f); V d = norm(q - p), f = norm(eye + S.rng.ball() * .55f); float r = 1.1f - .07f * i; S.ell(pod, q + d * (.014f * r), V{.0165f, .0012f, .0125f} * r, d, f); K.plain(twig, q + d * (.029f * r), q + d * (.034f * r), .0009f, .0006f); } }

  // the tray and what stands on it
  S.group(.002f); S.box(wood, T.at(0, -.014f, 0), {.12f, .005f, .2f}, .002f, T.x, T.y);
  for (int j : {0, 1}) { float y = -.0075f + .022f * j; for (float s : {-1.f, 1.f}) { K.plain(wood, T.at(.12f * s, y, -.206f), T.at(.12f * s, y, .206f), .0118f, .0118f, .42f, T.x); K.plain(wood, T.at(-.12f, y, .203f * s), T.at(.12f, y, .203f * s), .0118f, .0118f, .42f, T.z); } }
  S.group(.0006f); for (float s : {-1.f, 1.f}) { S.box(iron, T.at(.1255f, .0035f, .194f * s), {.0012f, .0235f, .013f}, .0008f, T.x, T.y); S.box(iron, T.at(.112f, .0035f, .2085f * s), {.014f, .0235f, .0012f}, .0008f, T.x, T.y); for (float y : {-.012f, .018f}) S.ell(iron, T.at(.127f, y, .193f * s), {.0022f, .0032f, .0032f}, T.x, T.y); }
  for (int i = 0; i < 5; i++) S.ell(iron, T.at(.1252f, i & 1 ? -.009f : .0155f, -.12f + .06f * i), {.0018f, .0028f, .0028f}, T.x, T.y);
  // Black glass: each belly is a big ball round a tiny one that touches its front, so the light inside is brightest in the middle and dies towards the edge.
  auto bottle = [&](V p, V up, int kind, float s, float light) {
    Frame B = frameOf(p, {1, 0, 0}, up); V in = norm(eye - B.y * .35f); auto belly = [&](float y, float r, float k) { V c = B.at(0, y, 0); S.cone(glass, c, c + in * (r * .96f), r, r * .04f, 0, std::pow(light * k, 1 / 2.2f)); };
    float n = 0; S.group(.005f * s);
    if (kind == 3) { V c = B.at(0, .021f * s, 0); S.cone(glassH, c, c + in * (.02f * s), .021f * s, .001f * s, 0, 1); n = .038f * s; } else if (kind == 0) belly(.021f * s, .021f * s, 1), n = .038f * s; else if (kind == 1) { for (int i = 0; i < 4; i++) belly((.015f + .0095f * i) * s, .0148f * s, 1 - .2f * i); n = .054f * s; } else { belly(.017f * s, .023f * s, 1); belly(.026f * s, .015f * s, .5f); n = .037f * s; }
    K.plain(glass, B.at(0, n - .006f * s, 0), B.at(0, n + .016f * s, 0), .0082f * s, .0066f * s); S.group(.001f); S.ring(glass, B.at(0, n + .016f * s, 0), B.y, .0072f * s, .0022f * s); K.plain(cork, B.at(0, n + .016f * s, 0), B.at(0, n + .024f * s, 0), .0058f * s, .0068f * s);
    if (kind == 3) S.halo(B.at(0, .021f * s, 0), .03f * s, VIO, 2.2f); else S.halo(B.at(0, n * .46f, 0) + eye * (.013f * s), .0165f * s, VIO, light * 16);
  };
  for (int i = 0; i < 4; i++) for (int j = 0; j < 7; j++) { if (j == 0 && i > 0) continue; V p = T.at(-.09f + .058f * i + S.rng.r(-.006f, .006f), -.006f, -.165f + .055f * j + (i & 1) * .02f + S.rng.r(-.006f, .006f)); bottle(p, T.y + S.rng.ball() * .1f, int(S.rng.r(0, 2.99f)), S.rng.r(.95f, 1.35f), .14f + .86f * std::pow(S.rng.u(), 1.5f)); }
  bottle(drop, {0, 1, 0}, 3, 1.45f, 1);
  { const float r = .0305f; V c = drop + V{0, r, 0}, sd = cross(V{0, 1, 0}, eye); auto on2 = [&](float x, float y) { return c + sd * x + V{0, y, 0} + eye * (std::sqrt(r * r - x * x - y * y) + .0004f); }; // a small bowed shadow, pressed against the glass
    S.group(.0005f); auto bit = [&](float x0, float y0, float x1, float y1, float r0, float r1) { const float k = 1.2f; K.plain(dark, on2(x0 * k, y0 * k), on2(x1 * k, y1 * k), r0 * k, r1 * k, .3f, eye); };
    bit(-.0022f, .0122f, -.0018f, .0116f, .003f, .0029f); bit(0, .0052f, .0006f, -.006f, .0042f, .0036f); bit(.0006f, -.006f, -.0008f, -.0125f, .0036f, .002f); bit(-.0008f, -.0125f, .003f, -.0185f, .002f, .0006f); bit(-.0038f, .0066f, -.0066f, -.0028f, .0013f, .0009f); bit(.0038f, .0066f, .0066f, -.0022f, .0013f, .0009f); }
  S.group(); K.rod(twine, drop + V{0, .078f, 0}, pinch, .0014f, .0014f, {0, -1, 0});
  // blank paper tags over the front rail, and a few bottles hung under it
  { const float z[3]{.128f, .03f, -.066f}, drop_[3]{.004f, -.006f, .001f}, tilt[3]{.16f, -.1f, .24f}; S.group(); for (int i = 0; i < 3; i++) { V top = T.at(.129f, .014f + drop_[i], z[i]), dn = norm(-T.y + T.z * tilt[i]), sd = cross(dn, T.x); K.strand(twine, {T.at(.085f, .05f, z[i] + .012f), T.at(.12f, .0285f, z[i] + .003f), top + dn * .004f}, {{0, 1, 0}, {0, 1, 0}, T.x}, .0011f, .0011f, 4); S.box(paper, top + dn * .021f, {.0007f, .0185f, .0115f}, .0006f, T.x + sd * (.12f * tilt[i]), -dn); } }
  { const float z[4]{.158f, .078f, -.022f, -.112f}, L[4]{.012f, .036f, .008f, .026f}, w[4]{.2f, .42f, .12f, .28f}; for (int i = 0; i < 4; i++) { float s = i & 1 ? 1.f : 1.12f; V hook = T.at(.119f, -.02f, z[i]), p = hook - V{0, L[i] + .06f * s, 0}; bottle(p, V{.02f, 1, .05f * (i - 1.5f)}, i & 1, s, w[i]); S.group(); K.rod(twine, p + V{0, .05f * s, 0}, hook, .0011f, .0011f, {0, -1, 0}); } }
  // the straps
  S.group(.002f); K.strand(strap, {T.at(-.03f, .02f, .2f), {.14f, 1.285f, .1f}, {.07f, 1.39f, .035f}, {-.02f, 1.46f, .03f}}, {{.5f, .6f, 0}, {.6f, .5f, 0}, {1, .2f, 0}, {.5f, .8f, 0}}, .009f, .009f, 9, .22f);
  { const std::vector<V> p{{.2f, 1.165f, -.19f}, {.135f, 1.262f, -.158f}, {.09f, 1.335f, -.135f}, {.05f, 1.41f, -.11f}}, n{{.8f, .6f, -.3f}, {.9f, .4f, -.4f}, {1, .2f, -.4f}, {1, .1f, -.4f}}; K.strand(strap, p, n, .0095f, .0095f, 8, .22f);
    V c = Sculpt::curve(p, .5f), d = norm(Sculpt::curve(p, .54f) - c), f = norm(Sculpt::curve(n, .5f)), x = norm(cross(d, f)); S.group(.0005f); for (float q : {-1.f, 1.f}) { K.rod(horn, c + d * (.011f * q) - x * .0125f + f * .003f, c + d * (.011f * q) + x * .0125f + f * .003f, .0019f, .0019f, f); K.rod(horn, c - d * .011f + x * (.0125f * q) + f * .003f, c + d * .011f + x * (.0125f * q) + f * .003f, .0019f, .0019f, f); } K.rod(horn, c - d * .011f + f * .0042f, c + d * .013f + f * .0042f, .0013f, .0011f, f); }
}
