#pragma once
#include "../parts.h"
#include <array>

// Captain Hask, who shut the gate: a soaked iron-bound hat pulled down over one eye, wolf fur, a brass seal, and her hand on the key.
inline void hask(Sculpt& S, Shot& sh, int) {
  sh.low = .935f; sh.high = 1.965f; sh.mid = .06f; sh.yaw = 62; sh.pitch = 0; sh.dist = 3.4f;
  sh.key = {1.25f, 1.3f, 1.45f}; sh.rimA = {1.0f, 1.9f, 3.6f}; sh.rimB = {.95f, 1.75f, 3.1f};
  if (const char* q = getenv("HZ")) { float a, b, c; sscanf(q, "%f,%f,%f", &a, &b, &c); sh.low = a; sh.high = b; sh.dx = c / ((b - a) * .5f); }
  auto mark = [&](const char* w) { static size_t last = 0; if (getenv("HC")) printf("  %-8s %d\n", w, int(S.prims.size() - last)); last = S.prims.size(); };
  const int coat = S.mat(skin(0x2a2e38, 0x101218, CLOTH, .003f, 6, .6f, .7f)), cape = S.mat(skin(0x1f222b, 0x0d0f14, CLOTH, .003f, 6, .55f, .5f));
  const int felt = S.mat(skin(0x302b28, 0x14110f, HIDE, .0016f, 7, .46f, .35f)), hide = S.mat(skin(0x4a3524, 0x1c130d, HIDE, .002f, 7, .45f)), hair = S.mat(skin(0xa3a4a8, 0x63656b, FUR, .0019f, 12, .42f, .7f)), grey = S.mat(skin(0x74767c, 0x3a3c42, FUR, .0016f, 12, .42f, .7f));
  const int under = S.mat(skin(0x302a25, 0x12100e, FUR, .005f, 7, .62f, .8f)), fur[3] = {S.mat(skin(0x453d36, 0x241f1b, FUR, .0011f, 17, .5f, 1)), S.mat(skin(0x332c27, 0x1a1714, FUR, .0011f, 17, .5f, 1)), S.mat(skin(0x51483f, 0x2d2722, FUR, .0011f, 17, .5f, 1))};
  Mat old = steel(0x8b8e96, 0x4d3c31, .5f, .0035f), worn = steel(0xa8adb8, 0x4a4d56, .32f, .0024f); old.metal = .5f; old.freq = 4; worn.metal = .74f; worn.freq = 5;
  const int iron = S.mat(steel(0x7a7e87, 0x2c2e34, .38f, .003f)), rust = S.mat(old), plate = S.mat(worn), brass = S.mat(lit(steel(0xd2b066, 0x745a2a, .26f, .0015f), {1, .6f, .22f}, 0, 5, .016f)), thread = S.mat(skin(0xb8a888, 0x7d6f58, CLOTH, 0, 1, .8f)), raven = S.mat(skin(0x4b505c, 0x1e2128, FEATHER, .001f, 9, .36f, .7f));
  const int face = S.mat(skin(0x1d1613, 0x0e0a09, SMOOTH, 0, 1, .85f)), wet = S.mat(eyeMat({.5f, .72f, 1.f}, .13f)), glint = S.mat(eyeMat({.6f, .78f, 1.f}, 1.f)), water = S.mat(steel(0xe6eefa, 0xc4d2e6, .12f, 0));
  const float D = PI / 180;
  auto sq = [](float v) { return v * v; };
  auto same = [](int n, float r) { return std::vector<float>(n, r); };
  auto ring = [](float a) { return V{std::cos(a), 0, -std::sin(a)}; }; // round the body: 0 is ahead, then the side nearest us
  // How far a point is from all that stands so far (or from what was added since a mark), where something dropped along a line comes to rest, and which way the surface faces there.
  size_t since = 0; auto gap = [&](V p) { float best = 1e3f; size_t n = S.prims.size(); for (size_t i = since; i < n;) { int g = S.prims[i].group; float K = S.blend[g], kc = S.cutBlend[g], d = 1e3f, c = 1e3f; for (; i < n && S.prims[i].group == g; i++) { float e = dist(S.prims[i], p); if (S.prims[i].cut) { c = std::min(c, e); continue; } float h = K > 0 ? std::max(K - std::fabs(d - e), 0.f) / K : 0; d = std::min(d, e) - h * h * K * .25f; } if (c < 1e2f) { float h = std::max(kc - std::fabs(d + c), 0.f) / kc; d = std::max(d, -c) + h * h * kc * .25f; } best = std::min(best, d); } return best; };
  auto rest = [&](V o, V d) { d = norm(d); float t = 0; for (int i = 0; i < 90 && t < 1.2f; i++) { float s = gap(o + d * t); if (s < .0005f) break; t += s * .8f; } return o + d * t; };
  auto facing = [&](V p) { const float e = .004f; return norm(V{gap(p + V{e, 0, 0}) - gap(p - V{e, 0, 0}), gap(p + V{0, e, 0}) - gap(p - V{0, e, 0}), gap(p + V{0, 0, e}) - gap(p - V{0, 0, e})}); };
  // The same, but aimed from the camera: x and y are places in a picture 640 wide and 800 tall.
  const V away{-std::sin(62 * D), 0, std::cos(62 * D)}, right{away.z * -1, 0, away.x}, left = -right;
  auto seen = [&](float x, float y) { V d = norm(away * (3.4f / .515f) + right * ((x - 320) / 400) + V{0, (400 - y) / 400, 0}); return rest(V{.06f, 1.45f, 0} - away * 3.4f + d * 2.7f, d); };
  auto fold = [&](int m, std::vector<std::array<float, 2>> p, float r) { std::vector<V> c; std::vector<float> w; for (size_t i = 0; i < p.size(); i++) { V q = seen(p[i][0], p[i][1]); float k = r * std::sin(PI * (i + .35f) / (p.size() - .3f)); c.push_back(q - facing(q) * (k * .35f)); w.push_back(std::max(.002f, k)); } S.tube(m, c, w, int(p.size() - 1) * 3); };

  /* the coat */
  S.group(.05f); S.ell(coat, {0, 1.36f, 0}, {.138f, .2f, .18f}); S.ell(coat, {-.005f, 1.12f, 0}, {.13f, .24f, .15f}); S.cone(coat, {0, 1.44f, 0}, {.03f, 1.55f, 0}, .1f, .07f);
  S.mirrorOn = true; S.ell(coat, {0, 1.47f, -.17f}, {.085f, .075f, .09f}); S.ell(coat, {.07f, 1.36f, -.07f}, {.08f, .085f, .08f}); S.mirrorOn = false;
  for (int i = 0; i < 9; i++) { float z = -.12f + i * .03f; V a = rest({.5f, 1.3f - .02f * (i % 3), z * .9f}, {-1, 0, 0}), b = rest({.5f, 1.12f, z * .7f}, {-1, 0, 0}); S.cone(coat, a - V{.006f, 0, 0}, b - V{.009f, 0, 0}, .006f, .009f); } // the cloth is drawn in at the belt
  { std::vector<V> e; for (int i = 0; i < 8; i++) e.push_back(rest({.5f, 1.5f - i * .075f, -.03f - .004f * i}, {-1, 0, 0})); // two rows of buttons, and the edge of the flap they close
    for (int i = 0; i < 6; i++) for (float z : {-.075f, .045f}) { if (!i && z > 0) continue; V p = rest({.5f, 1.42f - i * .07f, z}, {-1, 0, 0}), n = facing(p); S.group(.002f); S.ell(iron, p + n * .003f, {.0055f, .0125f, .0125f}, n); S.ring(iron, p + n * .005f, n, .0105f, .0022f); } S.group(.006f); S.tube(coat, e, same(8, .005f), 14); }
  S.group(.02f); S.robe(coat, {-.01f, 1.1f, 0}, .34f, .122f, .205f, .022f, 11, 1.14f, 0, 1.3f, .02f);
  { std::vector<V> w; for (int i = 0; i <= 16; i++) { V r = ring((-95 + i * 12.5f) * D); w.push_back(rest(V{0, 1.085f, 0} + r * .4f, -r) + r * .003f); } S.group(.0015f); for (int i = 0; i < 16; i++) S.cone(hide, w[i], w[i + 1], .021f, .021f, 0, 1, .25f, ring((-89 + i * 12.5f) * D)); } // a broad belt
  { V c = rest({.5f, 1.085f, .004f}, {-1, 0, 0}), x{0, 0, 1}; for (int i = 0; i < 4; i++) { float u = i & 1 ? 1 : -1; S.cone(iron, c + (i < 2 ? x * (u * .026f) - V{0, .024f, 0} : x * -.026f + V{0, u * .024f, 0}), c + (i < 2 ? x * (u * .026f) + V{0, .024f, 0} : x * .026f + V{0, u * .024f, 0}), .0038f, .0038f); } S.cone(iron, c + x * -.024f + V{.004f, 0, 0}, c + x * .026f + V{.006f, 0, 0}, .003f, .0025f); }
  mark("coat");
  // the collar: buttoned to the jaw in front, turned up round the ears behind, higher on the weather side
  auto brink = [&](float a) { return 1.62f + .064f * std::pow(.5f - .5f * std::cos(a), .7f) + .024f * std::exp(-sq((a > PI ? a - 2 * PI : a) + 1.0f) * 2.2f); };
  auto neck = [&](float a, float t) { float y = mix(1.51f, brink(a), t); return V{.03f + .055f * (y - 1.51f) / .12f, y, 0} + ring(a) * V{.092f, 0, .09f} * (1 + .13f * t * t); };
  S.group(.005f); for (int i = 0; i < 32; i++) { float a = i * 11.25f * D; for (int j = 0; j < 2; j++) S.cone(coat, neck(a, j * .5f), neck(a, .5f + j * .47f), .0148f, .0148f, 0, 1, .37f, ring(a)); }
  { std::vector<V> e, f; for (int i = 0; i <= 28; i++) e.push_back(neck((i * 9 - 100) * D, 1)), f.push_back(neck((i * 7 - 70) * D, .86f) + ring((i * 7 - 70) * D) * .005f); S.group(.001f); S.tube(hide, e, same(29, .0045f), 38); S.group(); for (int i = 0; i < 28; i++) S.cone(thread, S.curve(f, (i + .25f) / 28), S.curve(f, (i + .75f) / 28), .0011f, .0011f);
    e.clear(); for (int i = 0; i <= 5; i++) e.push_back(neck((14 + i) * D, i / 5.f) + ring(14 * D) * .004f); S.group(.004f); S.tube(coat, e, same(6, .0045f), 8); for (int i = 0; i < 4; i++) { V d = ring(5 * D), p = neck(5 * D, .22f + i * .2f) + d * .006f; S.group(.0015f); S.ell(iron, p, {.004f, .0078f, .0078f}, d); } }
  mark("collar");

  /* the cape of the coat: open in front, thrown back from the arm that holds the key */
  const V top{.33f, 1.31f, .03f}, foot{.36f, .75f, .05f}, up = norm(top - foot), bit = norm(V{.72f, 0, .69f});
  auto across = [](V v, V d) { return norm(v - d * dot(v, d)); };
  const V fw = norm(V{.82f, -.3f, .38f}), bk = across({.42f, .88f, -.22f}, fw), sd = cross(fw, bk), palm = top + bk * .037f, wrist = palm - fw * .06f, elbow{.06f, 1.165f, -.225f}, fa = norm(wrist - elbow);
  S.group(.03f, .02f); S.robe(cape, {-.05f, 1.5f, 0}, .8f, .17f, .3f, .045f, 9, 1.12f, -.05f, 2.2f, .02f, 1); S.box(cape, {.53f, 1.1f, 0}, {.5f, .8f, .7f}, .02f, {1, 0, 0}, {0, 1, 0}, true);
  const V arm{.02f, 1.45f, -.2f}, cuff = wrist - fa * .1f; S.group(.02f); S.cone(coat, arm, elbow, .076f, .06f); S.cone(coat, elbow, cuff, .06f, .052f);
  { const V h = V{.06f, 1.24f, 0} + right * .15f, x = norm(left + V{0, .1f, 0}); S.group(.02f, .01f); since = S.prims.size(); S.robe(cape, {.02f, 1.36f, -.13f}, .56f, .15f, .272f, .06f, 12, 1, 0, 3.7f, .02f, 1); S.box(cape, h + x * .5f, {.5f, .7f, .7f}, .012f, x, {0, 1, 0}, true); }
  { std::vector<V> e; for (int i = 0; i < 12; i++) { float y = 490 + i * 29, w = 390; while (w < 540 && gap(seen(w, y)) > .002f) w += 1.5f; V p = seen(w + 3, y); e.push_back(p - away * .001f); } since = 0; S.group(.002f); S.tube(hide, e, same(12, .0045f), 22); } // the hem, bound in leather
  mark("arm");

  /* the wolf fur over it */
  auto yoke = [&](float a, float t) { float s = sq(std::sin(a)), R = 1 / std::sqrt(sq(std::cos(a) / .17f) + sq(std::sin(a) / .3f)) + .055f * std::exp(-sq((a - 66 * D) / (34 * D))); V d = ring(a) * mix(.085f, R, t); return V{d.x, 1.57f - mix(.2f, .225f, s) * std::pow(t, mix(1.3f, 3.4f, s)), d.z}; };
  auto lie = [&](float a, float t, V& down, V& n) { V p = yoke(a, t), q = yoke(a + .03f, t) - yoke(a - .03f, t); down = norm(yoke(a, t + .03f) - yoke(a, t - .03f)); n = norm(cross(q, down)); if (dot(n, ring(a) + V{0, .7f, 0}) < 0) n = -n; return p; };
  V dn, n; S.group(.011f); for (int i = 0; i <= 24; i++) { V q[3]; for (int k = 0; k < 3; k++) q[k] = lie((34 + i * 12.2f) * D, .14f + k * .4f, dn, n) - n * .052f; for (int k = 0; k < 2; k++) S.cone(under, q[k], q[k + 1], .044f, .044f); }
  for (int r = 0; r < 8; r++) { bool edge = r > 4; float t = .06f + r * .136f; int m = (22 + r * 8) * (edge ? 1.5f : 1); if (r == 5) S.group(.002f); for (int i = 0; i < m; i++) { // wet hair: slim strands lying in it, and round the edge heavier tufts that come to a point
      float a = mix(20 + 8 * t, 340 - 8 * t, (i + S.rng.u() * .8f) / m) * D; V p = lie(a, t + S.rng.r(-.07f, .07f), dn, n), j = S.rng.ball() * .15f; int c = S.rng.n() % 3; float L = edge ? S.rng.r(.075f, .135f) : S.rng.r(.05f, .09f), w = edge ? S.rng.r(.0042f, .0085f) : S.rng.r(.0032f, .0058f); if (dot(n, away) > .22f) continue;
      V p0 = p - n * .016f - dn * .05f, p1 = p + (dn + j * .7f) * (L * .3f) + n * (edge ? S.rng.r(-.002f, .009f) : S.rng.r(-.004f, .002f)), q = norm(p1 - p0), p2 = p1 + norm(q + n * -.17f + V{0, -.12f - .22f * (1 + dn.y), 0} + j * .8f) * (L * .75f);
      S.cone(fur[c], p0, p1, w * .25f, w, 0, 1, .6f, n); S.cone(fur[c], p1, p2, w, .0004f, 0, 1, .6f, n); } }
  mark("fur");

  /* the seal, on its chain */
  { V c = rest({.5f, 1.462f, -.002f}, {-1, 0, 0}); const V f = norm(V{.92f, .4f, -.14f}); c = c + f * .012f;
    const V x = norm(cross(V{0, 1, 0}, f)), y = cross(f, x); S.group(.0012f); S.ell(brass, c, {.0062f, .032f, .032f}, f); S.ring(brass, c + f * .002f, f, .0305f, .0036f); S.ring(brass, c + f * .0045f, f, .0235f, .0011f);
    auto rel = [&](float u, float v) { return c + x * u + y * v + f * .0052f; }; std::vector<V> g{rel(.0135f, -.0135f)}; for (int i = 0; i <= 8; i++) { float t = i * PI / 8; g.push_back(rel(.0135f * std::cos(t), -.001f + .0145f * std::sin(t))); } g.push_back(rel(-.0135f, -.0135f)); S.tube(brass, g, same(11, .0021f), 18); // on it a gate, worn almost flat
    for (int i = -1; i <= 1; i++) S.cone(brass, rel(i * .0068f, -.0135f), rel(i * .0068f, .0105f - .003f * std::abs(i)), .0014f, .0014f); S.cone(brass, rel(-.013f, -.003f), rel(.013f, -.003f), .0013f, .0013f); S.cone(brass, rel(-.0165f, -.0145f), rel(.0165f, -.0145f), .0017f, .0017f);
    S.ring(brass, c + y * .0365f, x, .0062f, .0021f);
    for (int s : {-1, 1}) for (int i = 0; i < 17; i++) { float t = (i + .5f) / 17; V q = mix(c + y * .042f, V{.03f, 1.595f, .1f * s}, t) - V{0, .012f * std::sin(t * PI), 0}, o = norm(mix(V{1, .1f, 0}, V{q.x - .03f, 0, q.z}, t)); q = rest(q + o * .2f, -o) + o * .003f; S.group(); S.ring(brass, q, i % 2 ? V{1, .2f, 0} : V{.1f, .5f, 1}, .0052f, .0015f); }
    S.halo(c + f * .03f, .045f, AMBER, .08f); }
  mark("seal");

  /* the head: only the shape of a face, in the dark */
  const V hd{.09f, 1.705f, 0}; S.group(.02f); S.ell(face, hd - V{.01f, 0, 0}, {.09f, .12f, .075f}); S.ell(face, hd + V{.035f, -.06f, 0}, {.045f, .06f, .045f}); S.ell(face, hd + V{.062f, .014f, 0}, {.026f, .014f, .05f}); S.cone(face, hd + V{.078f, .002f, 0}, hd + V{.099f, -.034f, 0}, .006f, .009f);
  S.group(); { V p = hd + V{.0755f, -.007f, -.031f}, f{1, 0, -.45f}; S.eye(wet, p, {.004f, .0024f, .0095f}, f, {0, 1, .12f}); S.eye(glint, p + norm(f) * .003f + V{0, .0004f, .002f}, {.003f, .0021f, .0034f}, f); }
  // iron-grey hair combed back under the hat, and the plait that comes over the collar and lies on the fur
  S.group(.0015f); for (int i = 0; i < 9; i++) { float t = (i + S.rng.r(-.2f, .2f)) / 8, u = S.rng.r(-.006f, .006f), w = S.rng.r(-.004f, .004f); S.tube(i % 3 == 1 ? hair : grey, {hd + V{.052f + u - .016f * t, .06f - .08f * t, -.06f - .009f * std::sin(PI * t)}, hd + V{.03f + u, .05f - .083f * t + w, -.0745f}, hd + V{.0f, .034f - .074f * t + w * .5f, -.0815f}, hd + V{-.035f, .012f - .058f * t - w, -.0775f}, hd + V{-.07f, -.012f - .04f * t, -.056f}}, {.003f, .0075f, .0095f, .0095f, .007f}, 5, .6f, {.15f, 0, -1}); }
  { V m, d; std::vector<V> c{hd + V{-.05f, -.02f, -.06f}, neck(118 * D, 1) + ring(118 * D) * .011f, neck(104 * D, .6f) + ring(104 * D) * .016f}; for (auto [a, t] : {std::array<float, 2>{72, .17f}, {60, .4f}, {52, .62f}, {46, .81f}, {42, .93f}}) { V q = lie(a * D, t, d, m); c.push_back(q + m * .024f); }
    const int N = 27; V tip; for (int i = 0; i <= N; i++) { float t = float(i) / N, k = mix(1.12f, .8f, t), e = i % 2 ? 1 : -1; tip = S.curve(c, t); d = norm(S.curve(c, std::min(1.f, t + .02f)) - S.curve(c, std::max(0.f, t - .02f))); V o = norm(V{.75f, .3f, -.6f} - d * dot(V{.75f, .3f, -.6f}, d)), s = cross(d, o) * e;
      auto on = [&](float u, float v, float h) { return tip + d * (u * k) + s * (v * k) + o * (h * k); }; int hue = i % 5 == 2 ? grey : hair; S.group(.001f); // every lobe swings out, crosses to the middle and goes under the next
      V m0 = on(-.001f, .0062f, .0032f); S.cone(hue, on(-.0165f, .0128f, -.005f), m0, .0042f * k, .0104f * k, 0, 1, .86f, o); S.cone(hue, m0, on(.0175f, -.0062f, -.004f), .0104f * k, .003f * k, 0, 1, .86f, o); }
    S.group(.001f); for (int i = 0; i < 4; i++) S.ring(hide, tip + d * (.014f + i * .0042f), d + S.rng.ball() * .15f, .0088f, .003f); S.group(); for (int i = 0; i < 9; i++) { V j = S.rng.ball() * .3f; S.horn(i % 3 ? hair : grey, tip + d * .026f + j * .012f, d + j, d + V{0, -.7f, 0} + j * .6f, S.rng.r(.03f, .05f), .005f, 2); } }
  mark("head");

  /* the hat */
  const V hc = hd + V{-.006f, .072f, 0}, hu = norm(V{.13f, 1, .08f}), hf = norm(V{1, 0, 0} - hu * hu.x), hw = cross(hf, hu);
  auto at = [&](float a, float r, float h) { return hc + hf * (std::cos(a) * r) - hw * (std::sin(a) * r) + hu * h; };
  auto rim = [&](float a) { return .238f + .012f * std::cos(a) + .005f * std::sin(3 * a) + .004f * std::sin(4 * a + 1); };
  auto sag = [&](float a, float r) { float q = clamp((r - .1f) / .15f); return .008f * q - q * q * (.026f + .01f * std::max(0.f, std::cos(a)) + .014f * std::max(0.f, -std::cos(a)) + .008f * std::sin(3 * a + .8f) + .006f * std::sin(5 * a + 2)); };
  const float torn = 50 * D; std::vector<V> e;
  S.group(.007f, .004f); for (int i = 0; i < 42; i++) { float a = i * PI / 21, R = rim(a) - .023f, r[4] = {.085f, .15f, .195f, R}; for (int j = 0; j < 3; j++) S.cone(felt, at(a, r[j], sag(a, r[j])), at(a, r[j + 1], sag(a, r[j + 1])), .0275f, .0275f, 0, 1, .235f, hu); }
  S.cut(at(torn, .245f, sag(torn, .24f)), {.05f, .03f, .0065f}, at(torn, 1, 0) - hc, hu); // the scar: torn once, and sewn up with sail thread
  for (int i = 0; i <= 54; i++) { float a = torn + mix(4, 356, i / 54.f) * D; e.push_back(at(a, rim(a), sag(a, rim(a)))); } S.group(.001f); for (int i = 0; i < 54; i++) S.cone(iron, e[i], e[i + 1], .0042f, .0042f);
  S.group(); for (int i = 0; i < 4; i++) { float r = .2f + i * .012f; V o = at(torn, r, sag(torn, r) + .007f), x = norm(cross(at(torn, 1, 0) - hc, hu)); S.cone(thread, o - x * .013f + hu * S.rng.r(-.002f, .002f), o + x * .013f, .0017f, .0017f); }
  // a low leather crown, dented by years of weather, held by an iron hoop and two straps
  S.group(.03f, .025f); S.cone(felt, hc - hu * .01f, hc + hu * .04f, .1f, .094f); S.ell(felt, hc + hu * .044f, {.0965f, .05f, .0945f}, hf, hu); for (auto [a, h, r] : {std::array<float, 3>{62, .085f, .104f}, {20, .062f, .125f}, {110, .07f, .122f}, {250, .08f, .11f}}) S.cut(at(a * D, r, h), {.02f, .026f, .034f}, at(a * D, 1, 0) - hc, hu);
  S.group(.001f); for (int i = 0; i < 28; i++) { float a = i * PI / 14, b = a + PI / 14; S.cone(iron, at(a, .1025f, .013f), at(b, .1025f, .013f), .0115f, .0115f, 0, 1, .35f, ring(a + PI / 28)); }
  for (int k = 0; k < 2; k++) { V last; S.group(.002f); for (int i = 0; i <= 14; i++) { float t = mix(.1f, PI - .1f, i / 14.f); V d = norm(k ? hw + hf * .35f : hf - hw * .35f) * std::cos(t) + hu * std::sin(t), p = rest(hc + hu * .015f + d * .3f, -d); if (i) S.cone(iron, last, p, .008f, .008f, 0, 1, .35f, d); last = p; } }
  S.group(.002f); S.ell(iron, rest(hc + hu * .3f, -hu), {.013f, .006f, .013f}, hf, hu); for (int i = 0; i < 12; i++) S.ell(iron, at(i * PI / 6 + .26f, .1075f, .013f), {.0045f, .0045f, .0045f});
  { V c = at(19 * D, .108f, .021f), f = norm(at(19 * D, 1, 0) - hc), x = norm(cross(hu, f)); S.group(.002f); S.box(iron, c - hu * .004f, {.0042f, .014f, .0135f}, .002f, f, hu); S.ell(iron, c + hu * .01f, {.0042f, .0135f, .0135f}, f, hu); S.group(); for (int i = -1; i <= 1; i++) S.cone(plate, c + f * .0045f + x * (i * .0065f) - hu * .013f, c + f * .0045f + x * (i * .0065f) + hu * (.017f - .004f * std::abs(i)), .0017f, .0017f); } // the plate of the gate watch
  { std::vector<V> q{at(74 * D, .104f, .012f), at(96 * D, .124f, .05f), at(110 * D, .163f, .079f), at(117 * D, .212f, .08f), at(120 * D, .262f, .052f), at(122 * D, .298f, -.004f)}; // the captain's feather, soaked and bent
    S.group(.0006f); S.tube(grey, q, {.0026f, .0026f, .0022f, .0018f, .0013f, .0008f}, 10); for (int i = 0; i < 32; i++) { float t = .13f + .85f * (i / 2) / 15.f, u = i % 2 ? 1 : -1, L = .056f * smooth(-.15f, .35f, t) * (1 - .45f * smooth(.7f, 1, t)) * S.rng.r(.85f, 1.12f); V p = S.curve(q, t), d = norm(S.curve(q, std::min(1.f, t + .03f)) - S.curve(q, t - .03f)), o = across(V{.8f, .42f, -.3f}, d), x = cross(d, o) * u;
      V b = p + norm(d + x * .72f + S.rng.ball() * .12f) * (L * .5f); S.cone(raven, p - d * .004f, b, .0045f, .0082f, 0, 1, .16f, o); S.cone(raven, b, b + norm(d * 1.1f + x * .4f + V{0, -.35f, 0} + S.rng.ball() * .16f) * (L * .62f), .0082f, .0006f, 0, 1, .16f, o); } }
  mark("hat");
  // rain: beads on brim, crown and collar, and what hangs from the edge
  S.group(); for (int i = 0; i < 34; i++) { bool on = i < 20; float a = S.rng.r(-70, 130) * D, r = on ? S.rng.r(.12f, .22f) : rim(a), k = S.rng.r(.0016f, .003f); V p = on ? rest(at(a, r, .06f), -hu) : at(a, r, sag(a, r)) - V{0, .0045f + k, 0}; if (on) S.ell(water, p, {k, k * .6f, k}, hf, hu); else S.cone(water, p - V{0, k, 0}, p + V{0, k * 2.2f, 0}, k * .9f, k * .3f); }
  for (auto q : {std::array<float, 3>{0, .018f, .0018f}, {-24, .052f, .0014f}, {38, .035f, .0016f}, {14, .096f, .0011f}}) { V p = at(q[0] * D, rim(q[0] * D), sag(q[0] * D, rim(q[0] * D))) - V{0, q[1], 0}; S.cone(water, p, p + V{0, .011f, 0}, q[2], q[2] * .4f); }

  /* the key */
  S.group(.004f); S.cone(rust, foot, top, .0185f, .0175f); S.ell(rust, top, {.026f, .02f, .026f}); for (float y : {.045f, .235f, .26f, .285f}) S.ring(rust, top - up * y, up, .0195f, y > .25f && y < .27f ? .01f : .0055f);
  S.group(.003f, .003f); { V c = top - up * .14f + bit * .079f; S.box(rust, c, {.064f, .078f, .0125f}, .004f, bit, up); for (int i = 0; i < 3; i++) S.box(iron, c + bit * .064f + up * ((i - 1) * .042f), {i == 1 ? .024f : .015f, .0085f, .03f}, .001f, bit, up, true); for (int i : {-1, 1}) S.box(iron, c - bit * .044f + up * (i * .078f), {.0075f, i > 0 ? .022f : .014f, .03f}, .001f, bit, up, true); S.box(iron, c - bit * .004f, {.0065f, .045f, .03f}, .001f, bit, up, true); S.box(iron, c - bit * .004f, {.028f, .0065f, .03f}, .001f, bit, up, true); }
  /* the gauntlet that rests on it */
  auto bell = [](float u) { return .034f + .011f * u + .036f * u * u; }; const float cl = .155f; const V ca = norm(V{.88f, .25f, -.47f} - fa * dot(V{.88f, .25f, -.47f}, fa)), cb = cross(fa, ca); // a bell of four plates, each riveted over the next
  S.group(.0012f, .003f); for (int i = 0; i < 4; i++) { float a = i / 4.f, b = (i + 1) / 4.f; S.cone(plate, wrist - fa * (.02f + cl * a), wrist - fa * (.02f + cl * b), bell(a), bell(b) + .0035f); } S.cut(wrist - fa * (cl + .06f), {.125f, .082f, .082f}, fa);
  for (int i = 1; i <= 4; i++) { float u = i / 4.f; S.group(); S.ring(plate, wrist - fa * (.02f + cl * u), fa, bell(u) + (i == 4 ? .003f : .0048f), i == 4 ? .0046f : .0026f); for (int k = -2; k <= 2; k++) { float w = k * .55f + .2f; S.ell(plate, wrist - fa * (.011f + cl * u) + (ca * std::cos(w) + cb * std::sin(w)) * (bell(u - .06f) + .004f), {.0036f, .0036f, .0036f}); } }
  S.group(.004f); S.ell(hide, palm, {.045f, .02f, .038f}, fw, bk); S.cone(hide, wrist - fa * .03f, palm - fw * .02f, .03f, .024f, 0, 1, .85f, bk); S.cone(hide, palm - fw * .02f + sd * .03f, palm + fw * .025f + sd * .042f - bk * .02f, .013f, .011f); // a leather glove, and iron laid over it
  { std::vector<V> run{wrist - fa * .045f, wrist - fa * .012f, palm - fw * .03f + bk * .003f, palm + fw * .008f + bk * .003f, palm + fw * .04f}; S.group(.0015f);
    for (int i = 0; i < 5; i++) { float t = .17f + i * .165f, w = mix(.027f, .039f, t); V c = S.curve(run, t), d = norm(S.curve(run, t + .04f) - S.curve(run, t - .04f)), o = across(bk, d), x = cross(d, o); // five plates across the wrist and the back of the hand
      c = c + o * .0075f; S.group(); S.ell(plate, c, {.0172f, .0158f, w + .002f}, d + o * .2f, o); S.ell(plate, c - x * (w * .74f) + o * .0098f + d * .004f, {.0032f, .0032f, .0032f}); } }
  for (int j = 0; j < 4; j++) { // fingers, each with three scales, closed over the head of the key
    float z = (1.5f - j) * .0212f, l = j == 3 ? .84f : j == 0 ? .93f : 1; V k = palm + fw * (.044f - .003f * sq(j - 1.5f)) + bk * (.004f - .0012f * sq(j - 1.5f)) + sd * z, d1 = norm(fw * .6f - bk * .8f + sd * (z * 4)), d2 = norm(fw * -.3f - bk + sd * (z * 2)), d3 = norm(fw * -.95f - bk * .4f), q[4] = {k, k + d1 * (.037f * l)}; q[2] = q[1] + d2 * (.028f * l); q[3] = q[2] + d3 * (.02f * l);
    S.group(.001f); for (int i = 0; i < 3; i++) S.cone(hide, q[i], q[i + 1], .0092f - i * .0008f, .0088f - i * .0012f); S.ell(plate, k + bk * .003f, {.0135f, .012f, .0108f}, fw - bk * .4f, bk);
    for (int i = 0; i < 3; i++) { V d = norm(q[i + 1] - q[i]), o = across(bk + fw * (i < 2 ? 1.f : -.2f), d), x = cross(d, o); S.group(.0012f); S.cone(plate, mix(q[i], q[i + 1], i ? .02f : .3f) + o * .003f, mix(q[i], q[i + 1], .92f) + o * .002f, .0108f - i * .0008f, .0088f - i * .001f, 0, 1, .86f, o); if (i) S.cone(plate, q[i] + o * .0065f - x * .0065f, q[i] + o * .0065f + x * .0065f, .0042f, .0042f); }
  }
  mark("key");
}
