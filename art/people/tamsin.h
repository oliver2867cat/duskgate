#pragma once
#include "../parts.h"

// Tamsin, the quiet smith: a folded iron mask with one hot slit, and a new blade that lights her from below.
inline void tamsin(Sculpt& S, Shot& sh, int) {
  sh.low = .93f; sh.high = 1.93f; sh.mid = .04f; sh.yaw = 62; sh.pitch = -2; sh.dx = .066f;
  sh.key = {.52f, .46f, .4f}; sh.rimA = {1.45f, 2.2f, 3.6f}; sh.rimB = {.65f, 1.0f, 1.8f};
  if (const char* z = getenv("ZOOM")) { float x, y, hh; sscanf(z, "%f,%f,%f", &x, &y, &hh); sh.low = y - hh / 2; sh.high = y + hh / 2; sh.dx = (x + .4695f * sh.mid) / (hh / 2); }
  // A point by where it shows in the picture: across (right is plus), height, and towards the viewer.
  auto W = [](float X, float y, float D) { return V{-.4695f * X + .8829f * D, y, -.8829f * X - .4695f * D}; };
  const V HEAT{1, .20f, .03f}, EYE = W(0, 0, 1);
  int shirt = S.mat(skin(0x8a7f6e, 0x4a4238, CLOTH, .0075f, 5, .8f, .5f)), leather = S.mat(skin(0x4c2d1a, 0x1c1009, HIDE, .0011f, 13, .7f)), smoked = S.mat(skin(0x2e1a0f, 0x120906, HIDE, .0011f, 13, .86f)), strapM = S.mat(skin(0x573820, 0x26170d, HIDE, .001f, 12, .45f));
  int skinM = S.mat(skin(0x9c6b4c, 0x6a4430, HIDE, .0008f, 14, .5f)), glove = S.mat(skin(0x60442a, 0x2a1a10, HIDE, .0016f, 11, .6f, .2f)), cloth = S.mat(skin(0x70281c, 0x34110d, CLOTH, .002f, 6, .8f, .6f)), thread = S.mat(skin(0xb59a70, 0x7a6444, SMOOTH, 0, 1, .7f)), linen = S.mat(skin(0x8c7f6a, 0x4e4437, CLOTH, .0015f, 9, .85f, .4f));
  int iron = S.mat(skin(0x5c5c62, 0x2e2c2e, METAL, .0015f, 13, .4f)), worn = S.mat(steel(0x8c8c92, 0x4a4848, .3f, .0008f)), black = S.mat(steel(0x34323a, 0x17161a, .45f, .0015f)), dark = S.mat(skin(0x060506, 0x030303, SMOOTH, 0, 1, .95f)), wood = S.mat(skin(0x8a653c, 0x3c2816, BARK, .0011f, 13, .5f)), sledge = S.mat(steel(0x55535a, 0x242228, .4f, .0017f)), copper = S.mat(steel(0xd08848, 0x7c441e, .24f, .0004f)), wool = S.mat(skin(0x2b292d, 0x131216, CLOTH, .004f, 6, .9f, .3f)), singe = S.mat(skin(0x25140b, 0x0d0705, HIDE, .0011f, 13, .85f)), soot = S.mat(skin(0x0c0807, 0x040303, HIDE, .0011f, 13, 1)), hair = S.mat(skin(0x2a1a12, 0x120a07, SMOOTH, 0, 1, .75f, .3f));
  S.mats[iron].metal = .92f; S.mats[shirt].metal = .28f; S.mats[skinM].metal = .2f; // a little metal lets cloth and skin catch the light from below
  S.mats[black].freq = S.mats[sledge].freq = 9; int slit = S.mat(eyeMat(HOT, 5)), slit2 = S.mat(eyeMat({1, .36f, .04f}, 3.4f)), spark = S.mat(eyeMat(HOT, 4)), ember = S.mat(eyeMat(HEAT, 2.4f));
  // Heat that is never seen itself: a wide glowing floor below the frame lights her from underneath.
  S.portals.push_back({W(.25f, .45f, 1.1f), norm(V{.01f, 1, 0}), 4, 1, HEAT, HEAT * V{1, .6f, .5f}, 0, 2.4f, 1});

  S.portals.push_back({W(4, 4.5f, 8.5f), EYE, 7, 1, {.42f, .56f, .85f}, {.3f, .42f, .7f}, 0, 2.2f, 5}); // and a dim cool window behind the viewer, for the iron to mirror

  /* ---------- for dressing a body: where a line meets some shapes, and which way is out there ---------- */
  struct Part { size_t a, b; };
  auto solid = [&](Part q, V p) { float best = 9; for (size_t i = q.a; i < q.b;) { int g = S.prims[i].group; float K = S.blend[g], d = 9, ct = 9; for (; i < q.b && S.prims[i].group == g; i++) { float e = dist(S.prims[i], p); if (S.prims[i].cut) { ct = std::min(ct, e); continue; } float k = K > 0 ? std::max(K - std::fabs(d - e), 0.f) / K : 0; d = std::min(d, e) - k * k * K * .25f; } best = std::min(best, ct < 5 ? std::max(d, -ct) : d); } return best; };
  auto onto = [&](Part q, V o, V d) { d = norm(d); float t = 0; for (int n = 0; n < 120 && t < 1.2f; n++) { float s = solid(q, o + d * t); if (s < .0004f) break; t += s * .8f; } return o + d * t; };
  auto out = [&](Part q, V p) { const float e = .003f; return norm(V{solid(q, p + V{e, 0, 0}) - solid(q, p - V{e, 0, 0}), solid(q, p + V{0, e, 0}) - solid(q, p - V{0, e, 0}), solid(q, p + V{0, 0, e}) - solid(q, p - V{0, 0, e})}); };
  // A flat strap laid along a path, pressed towards `core`; and a row of stitches the same way.
  auto strap = [&](int m, Part q, std::vector<V> path, V core, float w, float th, int n, bool round = false) { std::vector<V> p, u; for (int i = 0; i <= n; i++) { V o = Sculpt::curve(path, float(i) / n); p.push_back(onto(q, o, core - o)); u.push_back(round ? norm((o - core) * V{1, 0, 1}) : out(q, p.back())); } for (int i = 0; i < n; i++) { V d = p[i + 1] - p[i], up = norm(u[i] + u[i + 1]); S.box(m, (p[i] + p[i + 1]) * .5f + up * (th * .4f), {len(d) * .5f + .002f, th, w}, th * .7f, d, up); } };
  auto stitch = [&](int m, Part q, V a, V b, V dir, int n, float L, float r) { for (int i = 0; i < n; i++) { V c = mix(a, b, (i + .5f) / n), e = norm(b - a) * (L * .5f), p0 = onto(q, c - e, dir), p1 = onto(q, c + e, dir), u = out(q, (p0 + p1) * .5f); S.cone(m, p0 + u * (r * .3f), p1 + u * (r * .3f), r, r); } };
  // Cloth cut in a strip: a middle line and, at each point, half its width.
  auto ribbon = [&](int m, const std::vector<V>& p, const std::vector<V>& w, int n, float th) { for (int i = 0; i < n; i++) { float u = float(i) / n, v = float(i + 1) / n; V a = Sculpt::curve(p, u), b = Sculpt::curve(p, v), x = Sculpt::curve(w, u), y = Sculpt::curve(w, v); S.tri(m, a - x, a + x, b + y, th); S.tri(m, a - x, b + y, b - y, th); } };
  auto rivet = [&](int m, V p, V n, float r) { S.ell(m, p, {r * .55f, r, r}, n, std::fabs(n.y) > .9f ? V{1, 0, 0} : V{0, 1, 0}); };

  /* ---------- body ---------- */
  V shR = W(-.18f, 1.42f, -.094f), elR = W(-.32f, 1.2f, -.15f), haR = W(-.185f, 1.152f, .13f), shL = W(.18f, 1.44f, .094f), elL = W(.268f, 1.165f, .07f), haL = W(.13f, 1.385f, .2f);
  const V t = norm(W(.94f, .2f, .22f)), hd = norm(W(.33f, .69f, -.6f)); // which way the blade and the hammer point
  Part torso{S.prims.size(), 0};
  S.group(.05f); S.ell(shirt, {0, 1.3f, 0}, {.122f, .19f, .168f}, {1, 0, 0}, {.06f, 1, 0}); S.ell(shirt, {.035f, 1.385f, 0}, {.09f, .075f, .16f});
  S.mirrorOn = true; S.ell(shirt, {.078f, 1.305f, .074f}, {.06f, .066f, .07f}); S.cone(shirt, {-.01f, 1.525f, .03f}, {-.01f, 1.465f, .165f}, .042f, .05f); S.mirrorOn = false;
  S.cone(shirt, {-.005f, 1.2f, 0}, {-.01f, 1.09f, 0}, .108f, .102f); S.cone(wool, {-.01f, 1.09f, 0}, {-.02f, .95f, 0}, .102f, .125f); S.ell(wool, {-.02f, .92f, 0}, {.125f, .1f, .165f});
  torso.b = S.prims.size();
  S.group(.02f); S.cone(skinM, {.015f, 1.44f, 0}, {.06f, 1.6f, 0}, .053f, .05f);
  S.group(); for (int s : {-1, 1}) { // an open collar, its ends falling apart
    std::vector<V> p, w; for (int i = 0; i < 7; i++) { float u = i / 6.f, an = mix(PI, .42f, u); p.push_back(V{.012f + .02f * u, mix(1.535f, 1.463f, u * u), 0} + polar(an * s, mix(.062f, .076f, u), .0f)); w.push_back(polar(an * s, mix(.004f, .013f, u), mix(.017f, .0125f, u))); }
    p.push_back({.108f, 1.436f, .036f * s}); w.push_back({.011f, .012f, .019f * s}); ribbon(shirt, p, w, 16, .0022f); }
  for (int s : {0, 1}) { // sleeves with folds, rolled above the elbow; then the bare arm
    V a = s ? shR : shL, b = s ? elR : elL, c = s ? haR : haL, d = norm(b - a), f = norm(c - b), x, y, wr = c - f * .085f; basis(d, x, y);
    auto on = [&](float k, float an, float r) { return mix(a, b, k) + (x * std::cos(an) + y * std::sin(an)) * r; };
    auto fat = [](float k) { return mix(.064f, .051f, smooth(0, .7f, k)); };
    S.group(.03f); S.ell(shirt, a, {.068f, .08f, .066f}, {1, 0, 0}, -d); S.cone(shirt, a, mix(a, b, .7f), .06f, .05f);
    S.group(.011f); for (int i = 0; i < 6; i++) S.cone(shirt, on(i * .12f, 0, 0), on(i * .12f + .1f, 0, 0), fat(i * .12f), fat(i * .12f + .1f));
    for (int i = 0; i < 12; i++) { float an = i * 2.4f + s, k = S.rng.r(-.05f, .4f), k2 = std::min(.72f, k + S.rng.r(.25f, .5f)), tw = S.rng.r(.4f, 1.2f) * (i % 3 ? 1 : -1); std::vector<V> p; for (int j = 0; j < 5; j++) { float u = j / 4.f, kk = mix(k, k2, u); p.push_back(on(kk, an + tw * u, fat(kk) + .001f)); } S.tube(shirt, p, {.0015f, .0065f, .0075f, .0065f, .002f}, 6); }
    S.group(.005f); for (int i = 0; i < 9; i++) { int l = i / 5; float k = .66f + i * .0215f; S.ring(shirt, mix(a, b, k), d + x * (l ? -.05f : .06f) + y * .04f, .0545f - .004f * l + .001f * std::sin(i * 2.f), .0062f); }
    S.group(.012f); for (int i = 0; i < 4; i++) { float an = i * 1.7f + s * .8f; S.cone(shirt, on(.66f, an, .056f), on(.76f, an + .35f, .056f), .003f, .006f); }
    V o = -norm(norm(a - b) + f), in = -o; S.group(.02f); S.cone(skinM, mix(a, b, .6f), b, .041f, .029f); S.tube(skinM, {b, mix(b, wr, .3f), mix(b, wr, .7f), wr}, {.0285f, .0355f, .0285f, .0235f}, 6); // the bone of the elbow, the muscle over it, and the long edge down to the wrist
    S.cone(skinM, b + o * .004f, b + o * .019f, .022f, .0125f); S.ell(skinM, mix(b, wr, .3f) + in * .012f + (s ? t : hd) * .008f, {.07f, .027f, .027f}, f, in); S.cone(skinM, b + o * .018f + f * .012f, mix(b, wr, .62f) + o * .017f, .0115f, .0095f); S.cone(skinM, mix(b, wr, .62f) + o * .017f, wr + o * .012f, .0095f, .0105f);
    if (s) { S.group(.008f); S.cone(glove, wr + f * .01f, wr - f * .1f, .034f, .05f); S.ring(glove, wr - f * .1f, f, .05f, .0055f); S.ring(glove, wr - f * .012f, f + V{.1f, 0, 0}, .034f, .005f); S.ring(glove, wr + f * .004f, f - V{.1f, 0, 0}, .033f, .005f); }
    else { S.group(.002f); for (int i = 0; i < 6; i++) S.ring(linen, wr - f * (-.004f + i * .0115f), f + V{.12f * (i % 2 ? 1 : -1), .05f, 0}, .0265f + .001f * i, .0072f); }
  }
  // A fist closed round a bar: middle of the grip, the bar towards the thumb, the forearm, and which hand it is.
  auto fist = [&](int m, V c, V a, V f, float side, float k) {
    f = norm(f - a * dot(f, a)); V b = cross(f, a) * side; auto P = [&](float u, float v, float w) { return c + (f * u + b * v + a * w) * k; };
    S.group(.012f); for (int i = 0; i < 4; i++) { float w = (1.5f - i) * .0205f, bk = i == 3 ? .004f : i == 0 ? .002f : 0; S.cone(m, P(-.082f, .008f, w * .55f), P(-.014f - bk, .031f, w), .0165f, .0135f); }
    S.ell(m, P(-.045f, .008f, .0f), {.042f * k, .017f * k, .04f * k}, f, b); S.cone(m, P(-.07f, -.004f, .02f), P(-.03f, -.012f, .042f), .017f * k, .0165f * k);
    for (int i = 0; i < 4; i++) { float w = (1.5f - i) * .0212f, q = i == 0 ? 1 : i == 3 ? .9f : 1.04f; S.group(.003f); S.cone(m, P(-.014f, .031f, w), P(.03f * q, .024f, w), .0128f * k, .0118f * k); S.cone(m, P(.03f * q, .024f, w), P(.034f * q, -.012f, w), .0118f * k, .011f * k); S.cone(m, P(.034f * q, -.012f, w), P(.006f, -.03f, w), .011f * k, .0095f * k); }
    S.group(.004f); S.cone(m, P(-.03f, -.012f, .042f), P(.004f, -.03f, .05f), .0155f * k, .0135f * k); S.cone(m, P(.004f, -.03f, .05f), P(.034f, -.026f, .034f), .0135f * k, .0115f * k);
  };
  fist(glove, haR, t, haR - elR, 1, 1.08f); fist(skinM, haL, hd, haL - elL, -1, .96f);

  /* ---------- the apron ---------- */
  Part bib{S.prims.size(), 0};
  S.group(.035f, .003f); S.ell(leather, {0, 1.3f, 0}, {.133f, .19f, .173f}, {1, 0, 0}, {.06f, 1, 0}); S.ell(leather, {.035f, 1.385f, 0}, {.1f, .085f, .166f}); S.mirrorOn = true; S.ell(leather, {.082f, 1.305f, .074f}, {.066f, .07f, .074f}); S.mirrorOn = false; S.cone(leather, {.012f, 1.31f, 0}, {.005f, 1.09f, 0}, .155f, .132f, 0, 1, .88f, {1, 0, 0}); S.cone(smoked, {.005f, 1.09f, 0}, {.004f, .84f, 0}, .132f, .182f, 0, 1, .88f, {1, 0, 0});
  { Part q{bib.a, S.prims.size()}; const float an[3] = {-.78f, -.2f, .33f}; for (int i = 0; i < 3; i++) { V u = polar(an[i], 1, 0), l = polar(an[i] * 1.1f - .06f * (i - 1), 1, 0), c0{0, 1.06f, 0}, c1{0, .85f, 0}; S.cone(smoked, onto(q, c0 + u * .4f, -u) - u * .016f, onto(q, c1 + l * .5f, -l) - l * (i == 1 ? .021f : .014f), .014f, i == 1 ? .034f : .026f); } for (int i = 0; i < 5; i++) { V a = onto(q, W(-.1f + .055f * i, 1.105f, .6f), -EYE), b = onto(q, W(-.13f + .05f * i + .02f * (i % 2), 1.165f + .02f * (i % 2), .6f), -EYE); S.cone(leather, a - EYE * .002f, b - EYE * .003f, .007f, .003f); } } // it hangs in folds and creases over the belt
  S.box(0, {0, 1.515f, 0}, {.4f, .11f, .4f}, .002f, {1, 0, 0}, {0, 1, 0}, true); S.box(0, {-.2f, 1.2f, 0}, {.16f, .5f, .4f}, .002f, {1, 0, 0}, {0, 1, 0}, true);
  S.mirrorOn = true; { V n = norm(V{0, .3f, 1}); S.box(0, V{0, 1.4f, .104f} + n * .1f, {.4f, .1f, .3f}, .002f, {1, 0, 0}, n, true); } S.mirrorOn = false;
  bib.b = S.prims.size(); Part both{torso.a, bib.b};
  auto front = [&](float z, float y) { return onto(bib, {.4f, y, z}, {-1, 0, 0}); };
  { // the belt: one smooth band sized to what it goes round, with holes, a keeper, stitching and an iron buckle
    const V o{.002f, 1.088f, 0}; const float hw = .0178f; float k = 0; for (int i = 0; i <= 16; i++) for (float y : {-hw, hw}) { V u = polar(-1.7f + i * .2125f, 1, 0), p = onto(both, o + V{0, y, 0} + u * .4f, -u) - o; k = std::max(k, std::sqrt(p.x * p.x / .81f + p.z * p.z)); } k += .003f;
    Part q{S.prims.size(), 0}; S.group(0, .004f); S.cone(strapM, o - V{0, .03f, 0}, o + V{0, .03f, 0}, k, k, 0, 1, .9f, {1, 0, 0}); for (int e : {-1, 1}) S.box(0, o + V{0, (hw + .1f) * e, 0}, {.4f, .1f, .4f}, .002f, {1, 0, 0}, {0, 1, 0}, true); q.b = S.prims.size();
    V c = onto(q, W(.055f, 1.088f, .5f), -EYE), n = out(q, c), x = norm(cross({0, 1, 0}, n)); V hole[4]; for (int i = 0; i < 4; i++) hole[i] = onto(q, W(.006f - i * .021f, 1.088f, .5f), -EYE); for (V& p : hole) S.cut(p, {.0034f, .0034f, .0034f});
    S.group(.001f); for (int e : {-1, 1}) stitch(thread, q, W(-.128f, 1.088f + .0128f * e, .5f), W(.132f, 1.088f + .0128f * e, .5f), -EYE, 18, .0075f, .0009f);
    S.group(); { V p = onto(q, W(.1f, 1.088f, .5f), -EYE), u = out(q, p); S.box(strapM, p + u * .001f, {.0062f, .004f, .0205f}, .0028f, cross({0, 1, 0}, u), u); }
    c = c + n * .0035f; S.group(.002f); for (int e : {-1, 1}) { S.cone(worn, c + x * (.024f * e) - V{0, .0235f, 0}, c + x * (.024f * e) + V{0, .0235f, 0}, .0034f, .0034f); S.cone(worn, c - x * .024f + V{0, .0235f * e, 0}, c + x * .024f + V{0, .0235f * e, 0}, .0034f, .0034f); } S.cone(worn, c - x * .024f, c + x * .027f + n * .002f, .0026f, .0022f); }
  S.group(.002f); for (int s : {-1, 1}) { stitch(thread, bib, {.4f, 1.394f, 0}, {.4f, 1.394f, .092f * s}, {-1, 0, 0}, 8, .0066f, .001f); stitch(thread, bib, {.4f, 1.39f, .094f * s}, {.4f, 1.27f, .131f * s}, {-1, 0, 0}, 11, .0066f, .001f); }
  S.group(); for (int s : {-1, 1}) { std::vector<V> p; for (int i = 0; i <= 5; i++) p.push_back(front(.1f * s * i / 5, 1.4025f)); for (int i = 1; i <= 7; i++) p.push_back(front((.1015f + .3f * i * .0185f) * s, 1.4025f - i * .0185f)); S.tube(strapM, p, std::vector<float>(p.size(), .0031f), 24); } // burnished edge
  { std::vector<V> p; for (int i = 0; i < 6; i++) { float y = 1.068f - i * .032f; p.push_back(onto(bib, {-.034f, y, -.5f}, {0, 0, 1})); } S.tube(strapM, p, std::vector<float>(6, .0034f), 9); }
  const float burn[7][3] = {{-.128f, 1.272f, .017f}, {-.035f, 1.236f, .012f}, {.052f, 1.268f, .008f}, {-.062f, 1.125f, .013f}, {.082f, 1.14f, .015f}, {-.04f, 1.005f, .02f}, {.07f, 1.03f, .012f}};
  for (int l : {0, 1}) { S.group(.001f); for (auto& b : burn) for (int k = 0; k < 4; k++) { float an = k * 1.57f + S.rng.r(-.6f, .6f), q = b[2] * (l ? S.rng.r(.3f, .62f) : S.rng.r(.6f, 1.f)), g = b[2] * (l ? .45f : .62f); V o = onto(both, W(b[0] + std::cos(an) * g * 1.25f, b[1] + std::sin(an) * g * .8f, .6f), -EYE), n = out(both, o); S.ell(l ? soot : singe, o, {l ? .0009f : .0005f, q, q * S.rng.r(.5f, .9f)}, n, W(S.rng.r(-1, 1), S.rng.r(-1, 1), 0)); } } // scorched: brown round the rim, black in the middle
  for (int s : {-1, 1}) { // straps, with a buckle each and two rivets
    S.group(.001f); strap(strapM, both, {{.3f, 1.365f, .083f * s}, {.2f, 1.42f, .088f * s}, {.13f, 1.48f, .094f * s}, {.05f, 1.54f, .097f * s}, {-.03f, 1.56f, .093f * s}, {-.1f, 1.5f, .08f * s}}, {-.01f, 1.36f, .07f * s}, .0155f, .004f, 20);
    V p = front(.083f * s, 1.38f), n = out(bib, p); S.group(); rivet(worn, p + n * .005f + V{0, .004f, .0085f}, n, .0052f); rivet(worn, p + n * .005f + V{0, .004f, -.0085f}, n, .0052f);
    V q0 = onto(both, V{.2f, 1.445f, .091f * s}, {-1, -.35f, 0}), n0 = out(both, q0), up = norm(V{-.3f, 1, 0} - n0 * dot(n0, V{-.3f, 1, 0})), sd = cross(up, n0), q = q0 + n0 * .0085f; S.group(.002f);
    for (int e : {-1, 1}) { S.cone(worn, q + up * (.015f * e) - sd * .0205f, q + up * (.015f * e) + sd * .0205f, .0028f, .0028f); S.cone(worn, q + sd * (.0205f * e) - up * .015f, q + sd * (.0205f * e) + up * .015f, .0028f, .0028f); } S.cone(worn, q - up * .015f, q + up * .017f + n0 * .002f, .002f, .0018f);
  }

  { V p = onto(bib, W(.018f, 1.318f, .5f), -EYE), n = out(bib, p), x = norm(W(1, .16f, 0) - n * dot(n, W(1, .16f, 0))), y = cross(n, x); S.group(); S.box(strapM, p + n * .0006f, {.0235f, .0021f, .019f}, .0018f, x, n); // a patch, sewn on in a hurry
    for (int i = 0; i < 18; i++) { bool lg = i < 10; float k = lg ? (i % 5 - 2) * .0092f : (i % 4 - 1.5f) * .0092f, q = i < 5 || (i > 9 && i < 14) ? 1 : -1; V c = p + (lg ? x * k + y * (.0185f * q) : x * (.023f * q) + y * k) + n * .0022f, d = (lg ? y : x) * .0034f + (lg ? x : y) * S.rng.r(-.0012f, .0012f); S.cone(thread, c - d, c + d - n * .0008f, .0009f, .0009f); } }

  /* ---------- the kettle at her neck ---------- */
  V kc = onto(bib, W(-.068f, 1.328f, .5f), -EYE), kn = out(bib, kc), kx = norm(W(1, 0, 0) - kn * dot(kn, W(1, 0, 0))), ky = norm(cross(kn, kx)); const float kz = 1.3f; kc = kc + kn * (.0145f * kz); auto K = [&](float x, float y, float z) { return kc + (kx * x + ky * y + kn * z) * kz; };
  S.group(.003f); S.ell(copper, K(0, 0, 0), V{.0215f, .0155f, .014f} * kz, kx, ky); S.ell(copper, K(0, -.0085f, 0), V{.0185f, .0075f, .0125f} * kz, kx, ky); S.ell(copper, K(0, .013f, 0), V{.0115f, .004f, .008f} * kz, kx, ky); S.ell(copper, K(0, .0185f, 0), V{.0032f, .0032f, .0032f} * kz); S.tube(copper, {K(-.017f, -.003f, 0), K(-.027f, .001f, 0), K(-.0305f, .009f, 0), K(-.036f, .0135f, 0)}, {.0078f, .0057f, .0043f, .0037f}, 6);
  S.group(); S.tube(copper, {K(-.0155f, .009f, 0), K(-.0165f, .024f, 0), K(0, .036f, 0), K(.0165f, .024f, 0), K(.0155f, .009f, 0)}, {.0022f, .0022f, .0026f, .0022f, .0022f}, 14); S.ring(worn, K(0, .039f, 0), kx, .0042f, .0014f);
  for (int s : {-1, 1}) { std::vector<V> p; for (int i = 0; i <= 9; i++) { float u = i / 9.f; V o = mix(K(0, .043f, 0), V{.07f, 1.5f, .062f * s}, u) + V{.2f, 0, .012f * s * std::sin(u * PI)}, q = onto(both, o, {-1, -.12f, 0}); p.push_back(i ? q + out(both, q) * .0018f : K(0, .042f, 0)); } S.tube(dark, p, std::vector<float>(10, .0019f), 18); }

  /* ---------- head ---------- */
  V h{.078f, 1.655f, 0}, F = norm(V{1, -.2f, -.1f}), R = norm(cross(F, {0, 1, .06f})), U = cross(R, F);
  auto M = [&](float a, float b, float c) { return h + F * a + U * b + R * c; };
  S.group(); S.ell(dark, M(.0f, -.01f, 0), {.1f, .125f, .092f}, F, U);
  Part cap{S.prims.size(), 0}; S.group(.014f); S.ell(cloth, M(-.025f, .035f, 0), {.113f, .108f, .1f}, F, U); S.ell(cloth, M(-.09f, .045f, -.01f), {.07f, .068f, .072f}, F, U); S.ell(cloth, M(-.06f, -.045f, 0), {.062f, .06f, .078f}, F, U); cap.b = S.prims.size();
  V knot = M(-.105f, -.005f, -.082f); // folds run back to a knot behind her ear
  for (int i = 0; i < 9; i++) { V a = M(.06f - .006f * std::fabs(i - 4), .16f - .013f * std::fabs(i - 4), .1f - i * .027f), m = M(-.05f, .15f - .012f * i, .09f - i * .025f); std::vector<V> p; for (int j = 0; j < 6; j++) { V o = Sculpt::curve(std::vector<V>{a, m, knot + (knot - h) * .3f}, j / 5.f) + S.rng.ball() * .006f; p.push_back(onto(cap, o, M(-.03f, .02f, 0) - o)); } S.tube(cloth, p, {.003f, .007f, .0085f, .0075f, .006f, .005f}, 8); }
  { std::vector<V> p; for (int j = 0; j <= 10; j++) { float an = (j / 10.f - .5f) * 3.4f; V o = M(.05f * std::cos(an) + .02f, .05f + .15f * std::cos(an), .16f * std::sin(an)); p.push_back(onto(cap, o, M(-.02f, .03f, 0) - o)); } S.tube(cloth, p, {.0085f, .0095f, .0085f, .0095f, .0085f}, 20); }
  S.group(.004f); S.ell(cloth, knot + W(.006f, 0, .004f), {.017f, .021f, .016f}, W(1, .3f, 0)); S.ell(cloth, knot + W(.004f, .002f, .012f), {.0085f, .0245f, .012f}, W(1, -.25f, 0), W(.25f, 1, 0)); S.ell(cloth, knot + W(-.012f, -.004f, .004f), {.02f, .012f, .013f}, W(1, .5f, 0));
  S.group(); ribbon(cloth, {knot + W(.012f, .004f, .004f), knot + W(.04f, .012f, .008f), knot + W(.075f, -.006f, 0), knot + W(.104f, -.05f, .008f)}, {W(0, .007f, .004f), W(-.003f, .0165f, .008f), W(.008f, .0195f, -.008f), W(.017f, .006f, .008f)}, 20, .0019f);
  ribbon(cloth, {knot + W(.01f, -.008f, .004f), knot + W(.024f, -.04f, .014f), knot + W(.034f, -.085f, .008f), knot + W(.026f, -.145f, .012f)}, {W(.007f, .004f, 0), W(.0155f, .006f, .007f), W(.019f, .003f, -.008f), W(.012f, .013f, .004f)}, 20, .0019f);
  S.group(.0015f); for (int i = 0; i < 22; i++) { int l = i % 6; V o = M(-.1f + .016f * l, -.085f + .006f * l, -.078f - .003f * l) + S.rng.ball() * .007f; float c = std::sin(l * 2.1f) * .5f; S.horn(hair, o, W(.3f + c * .5f, -1, .1f) + S.rng.ball() * .22f, W(.25f - c, -.9f, .1f) + S.rng.ball() * .4f, S.rng.r(.05f, .095f) + (l == 2 ? .035f : 0), i % 6 ? .003f : .002f, 4); }

  // the mask: rows of folds from the forehead down, half a face each: forward, up, sideways
  const V rows[6][4] = {{{.07f, .118f, 0}, {.064f, .11f, .036f}, {.044f, .095f, .07f}, {.004f, .07f, .098f}}, {{.112f, .056f, 0}, {.096f, .056f, .044f}, {.06f, .052f, .084f}, {0, .044f, .108f}}, {{.127f, .0285f, 0}, {.107f, .0285f, .046f}, {.067f, .0265f, .089f}, {0, .022f, .111f}}, {{.129f, .0105f, 0}, {.109f, .0105f, .046f}, {.068f, .009f, .09f}, {0, .005f, .112f}}, {{.138f, -.03f, 0}, {.111f, -.034f, .05f}, {.064f, -.04f, .091f}, {.004f, -.044f, .108f}}, {{.118f, -.1f, 0}, {.094f, -.102f, .038f}, {.058f, -.1f, .066f}, {.022f, -.09f, .084f}}};
  auto at = [&](float r, float c, float s, float up = 0) { int i = std::min(int(c), 2), j = std::min(int(r), 4); V a = mix(rows[j][i], rows[j][i + 1], c - i), b = mix(rows[j + 1][i], rows[j + 1][i + 1], c - i), v = mix(a, b, r - j), n = norm(cross(rows[j][i + 1] - rows[j][i], rows[j + 1][i] - rows[j][i])); if (n.x < 0) n = -n; v = v + n * up; return M(v.x, v.y, v.z * s); };
  auto face = [&](float r, float c, float s) { return norm(at(r, c, s, .01f) - at(r, c, s)); };
  const V chin = M(.088f, -.155f, 0);
  S.group(0, .002f); for (int s : {-1, 1}) {
    auto quad = [&](int m, float r0, float c0, float r1, float c1, float up = 0) { V a = at(r0, c0, s, up), b = at(r0, c1, s, up), c = at(r1, c1, s, up), d = at(r1, c0, s, up); S.tri(m, a, b, c, .003f); S.tri(m, a, c, d, .003f); };
    for (int r = 0; r < 5; r++) for (int c = 0; c < 3; c++) if (r == 2 && c < 2) { if (c) quad(iron, 2, 1.6f, 3, 2); } else quad(iron, r, c, r + 1 - (r == 4 ? .001f : 0), c + 1);
    S.tri(iron, at(4.999f, 0, s), at(4.999f, 1, s), chin, .003f); S.tri(iron, at(4.999f, 1, s), at(4.999f, 2, s), chin, .003f);
    for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) S.cut(at(4.28f + i * .2f, .42f + j * .3f + .06f * i, s), {.0036f, .0036f, .0036f}); // to breathe through
  }
  for (int s : {-1, 1}) {
    S.group(.001f); for (int c = 0; c < 3; c++) { float r0 = 1.02f, r1 = 1.9f; V a = at(r0, c, s, .0045f), b = at(r0, c + .999f, s, .0045f), e = at(r1, c + .999f, s, .0045f), d = at(r1, c, s, .0045f); S.tri(black, a, b, e, .0022f); S.tri(black, a, e, d, .0022f); } // the brow band
    S.group(); for (float c : {.35f, 1.1f, 1.75f, 2.4f}) rivet(worn, at(1.45f, c, s, .0075f), face(1.45f, c, s), .0046f);
    for (float r : {3.35f, 4.1f, 4.75f}) rivet(worn, at(r, 2.55f, s, .0035f), face(r, 2.55f, s), .0042f);
    S.tube(worn, {at(0, 0, s), at(0, 1, s), at(0, 2, s), at(0, 3, s)}, {.0042f, .0042f}, 9); S.tube(worn, {at(0, 3, s), at(1, 3, s), at(2, 3, s), at(3, 3, s), at(4, 3, s), at(4.999f, 3, s), at(4.999f, 2, s), chin}, {.0042f, .0042f}, 21); // rolled edge
    S.cone(copper, at(2, 0, s, .002f), at(2, 1, s, .002f), .0026f, .0026f); S.cone(copper, at(2, 1, s, .002f), at(2, 1.6f, s, .002f), .0026f, .0026f); S.cone(copper, at(3, 0, s, .002f), at(3, 1, s, .002f), .0026f, .0026f); S.cone(copper, at(3, 1, s, .002f), at(3, 1.6f, s, .002f), .0026f, .0026f); S.cone(copper, at(2, 1.6f, s, .002f), at(3, 1.6f, s, .002f), .0026f, .0026f);
    S.cone(slit, M(.112f, .0195f, 0), M(.1f, .0195f, .034f * s), .012f, .012f, 0, 1, .4f, F); S.cone(slit2, M(.1f, .0195f, .034f * s), M(.096f, .0195f, .046f * s), .012f, .012f, 0, 1, .4f, F); S.cone(slit2, M(.096f, .0195f, .046f * s), M(.066f, .018f, .078f * s), .012f, .011f, 0, 1, .4f, F);
    V e = M(.0f, .032f, .1135f * s), rs = R * float(s); S.ell(black, e, {.0055f, .0155f, .0155f}, rs, U); S.ell(worn, e + rs * .004f, {.0035f, .0105f, .0105f}, rs, U); S.cone(worn, e + rs * .005f, e + rs * .012f, .0042f, .0038f); for (int k : {-1, 1}) S.ell(worn, e + rs * .012f + (U * .8f + F * .5f) * (.0095f * k), {.0075f, .0048f, .002f}, U * .8f + F * .5f, rs); // the hinge and its wing nut
  }
  S.group(); S.cone(worn, at(3.1f, 0, 1, .002f), at(4, 0, 1, .002f), .0024f, .0024f); S.cone(worn, at(4, 0, 1, .002f), at(4.999f, 0, 1, .002f), .0024f, .0024f); S.cone(worn, at(4.999f, 0, 1, .002f), chin, .0024f, .003f);
  { Part q{cap}; S.group(.001f); strap(strapM, q, {M(-.01f, .032f, -.16f), M(-.08f, .034f, -.15f), M(-.16f, .035f, -.07f), M(-.19f, .036f, .02f)}, M(-.03f, .03f, 0), .0085f, .0028f, 9); }

  /* ---------- hammer ---------- */
  V top = haL + hd * .49f, ax = W(.84f, -.5f, .05f); ax = norm(ax - hd * dot(hd, ax)); V az = cross(ax, hd);
  auto Q = [&](float x, float y, float z) { return top + ax * x + hd * y + az * z; };
  S.group(.004f); S.tube(wood, {haL - hd * .09f, haL, haL + hd * .16f - ax * .004f, haL + hd * .32f - ax * .005f, Q(0, -.05f, 0) - ax * .001f, Q(0, .044f, 0)}, {.0158f, .0146f, .0162f, .0168f, .0138f, .0162f}, 15, .88f, az); S.ell(wood, haL - hd * .092f, {.0178f, .0178f, .013f}, ax, az);
  S.group(.0008f); for (int i = 0; i < 9; i++) S.ring(linen, Q(0, -.043f - i * .0052f, 0) - ax * .001f, hd + az * (i % 2 ? .07f : -.05f), .0142f, .0031f); // bound with cord under the head
  S.group(.0015f); for (int i = 0; i < 9; i++) S.ring(strapM, haL + hd * (.062f + i * .0075f), hd + ax * .12f, .0165f, .0042f);
  S.group(.006f, .003f); S.box(sledge, Q(0, 0, 0), {.052f, .033f, .033f}, .005f, ax, hd); S.box(sledge, Q(-.062f, 0, 0), {.02f, .0375f, .0375f}, .008f, ax, hd); S.box(sledge, Q(.06f, 0, 0), {.03f, .031f, .031f}, .005f, ax, hd);
  for (int s : {-1, 1}) { V n = norm(hd * float(s) + ax * .55f); S.box(0, Q(.075f, .021f * s, 0) + n * .05f, {.09f, .05f, .09f}, .002f, ax - hd * (.55f * s), n, true); }
  for (int i = 0; i < 9; i++) { float x = S.rng.r(-.08f, .085f); S.cut(Q(x, (i % 2 ? -1 : 1) * (x < -.045f ? .037f : .032f), (i % 3 ? -1 : 1) * (x < -.045f ? .037f : .032f)), {S.rng.r(.003f, .009f), S.rng.r(.002f, .0045f), S.rng.r(.002f, .0045f)}, ax + S.rng.ball() * .4f, hd); } // knocks along the edges
  S.group(); for (int s : {-1, 1}) for (int e : {-1, 1}) { S.cone(worn, Q(-.078f, .0335f * s, -.032f * e), Q(-.046f, .0335f * s, -.032f * e), .0018f, .0018f); S.cone(worn, Q(-.0785f, .032f, .032f * s * e), Q(-.0785f, -.032f, .032f * s * e), .0018f, .0018f); S.cone(worn, Q(-.0785f, .032f * s, .032f), Q(-.0785f, .032f * s, -.032f), .0018f, .0018f); S.cone(worn, Q(-.04f, .0312f * s, -.0312f * e), Q(.05f, .0302f * s, -.0302f * e), .0017f, .0015f); }
  S.box(worn, Q(0, .038f, 0), {.012f, .006f, .0022f}, .001f, ax, hd);

  /* ---------- the blade, still hot, and the tongs ---------- */
  auto heat = [](float T) { return V{1.7f * T * T, .36f * T * T * T * T, .06f * std::pow(T, 8.f)}; };
  auto temp = [](float u) { return u < .3f ? mix(.42f, 1.f, smooth(0, .3f, u)) : mix(1.f, .74f, smooth(.55f, 1, u)); };
  const float L = .41f; V a = haR + t * .125f, n = norm(W(.05f, .3f, 1)), e = cross(n, t);
  auto wd = [&](float u) { float x = std::max(0.f, u - .6f) / .4f; return mix(.0205f, .0238f, smooth(0, .5f, u)) * (1 - x * x) + .0006f * std::sin(u * 31) * (1 - u); };
  const int N = 34; for (int i = 0; i < N; i++) { float u = std::pow(float(i) / N, 1.6f), v = std::pow(float(i + 1) / N, 1.6f), T = temp((u + v) / 2); int m = S.mat(eyeMat(heat(T * .86f), 1)), m2 = S.mat(eyeMat(heat(T * 1.06f), 1)); S.mats[m].rough = S.mats[m2].rough = .7f; S.group(.0008f); S.cone(m, a + t * (L * u), a + t * (L * v), wd(u), std::max(.0015f, wd(v)), 0, 1, .17f, n); S.cone(m2, a + t * (L * u), a + t * (L * v), wd(u) * .5f, std::max(.0008f, wd(v) * .5f), 0, 1, .4f, n); }
  { int m = S.mat(eyeMat(heat(temp(0) * .86f), 1)); S.mats[m].rough = .7f; S.group(.002f); S.box(m, a + t * .004f, {.02f, .0034f, .0212f}, .0015f, t, n); }
  S.group(); for (int i = 0; i < 48; i++) { // black scale breaking off
    float u = std::pow(S.rng.u(), 1.5f) * .95f, z = S.rng.r(-1, 1); z = z * std::fabs(z) * .4f + z * .6f; V c = a + t * (L * u) + e * (z * wd(u) * .97f) + n * (.0043f * std::sqrt(1 - z * z) + (std::fabs(z) < .45f ? .0008f : 0)); float r = S.rng.r(.0014f, .0062f) * (1.3f - u * .75f), g = S.rng.r(0, 6); V q[4]; for (int k = 0; k < 4; k++) { float an = g + k * 1.57f + S.rng.r(-.5f, .5f), l = r * S.rng.r(.5f, 1.3f); q[k] = c + t * (std::cos(an) * l * 1.6f) + e * (std::sin(an) * l * .8f); } S.tri(black, q[0], q[1], q[2], .0006f); S.tri(black, q[0], q[2], q[3], .0006f); }
  int tang = S.mat(eyeMat(heat(.4f), 1)); S.group(.002f); S.cone(tang, a - t * .055f, a + t * .01f, .0075f, .009f, 0, 1, .5f, n);
  S.group(.003f); for (int s : {-1, 1}) { // tongs: jaws, a rivet, and two reins through the fist
    V o = haR + n * (.0065f * s); S.tube(black, {haR - t * .115f + e * (.016f * s), haR - t * .06f + e * (.009f * s), haR + e * (.004f * s), haR + t * .055f + e * (.004f * s)}, {.0058f, .0062f, .0066f, .0078f}, 9); S.tube(black, {haR + t * .055f - e * (.004f * s), haR + t * .075f - e * (.012f * s), haR + t * .1f - e * (.0095f * s), haR + t * .128f - e * (.0075f * s)}, {.0078f, .0075f, .0068f, .006f}, 8); (void)o; }
  S.group(); S.cone(worn, haR + t * .056f - n * .008f, haR + t * .056f + n * .01f, .0068f, .006f);
  S.halo(a + t * .22f + W(0, 0, .03f), .15f, HEAT, .45f);
  { const float D = PI / 180; V eye = V{sh.mid, (sh.low + sh.high) * .5f, 0} + V{std::cos(sh.pitch * D) * std::sin(sh.yaw * D), std::sin(sh.pitch * D), -std::cos(sh.pitch * D) * std::cos(sh.yaw * D)} * sh.dist, c = a + t * (L * .45f) + EYE * .3f; S.portals.push_back({c, norm(cross(c - eye, t)), 1.7f, 1, HEAT, HEAT, 0, 3.6f, 2}); } // the blade's own light: a disc seen exactly edge-on, so only what it falls on shows

  /* ---------- sparks ---------- */
  S.group(); for (int i = 0; i < 50; i++) { // sparks: a loose plume on each side, clear of the mask
    bool left = i < 15; float up = std::pow(S.rng.u(), 1.5f), k = S.rng.u(); V o = left ? V{-.2f - .16f * std::sqrt(k), 1.33f + .42f * up, 0} : i < 20 ? V{mix(-.02f, .1f, k), S.rng.r(1.25f, 1.33f), 0} : V{mix(.23f, .375f, k), 1.3f + .3f * up, 0};
    V d = norm(W(o.x - (left ? -.06f : .12f) + S.rng.r(-.05f, .05f), .12f + S.rng.r(0, .1f), 0)); float r = S.rng.r(.0005f, .001f) * (1.35f - .6f * up); S.cone(i % 4 ? ember : spark, W(o.x, o.y, .25f), W(o.x, o.y, .25f) + d * (S.rng.u() < .35f ? S.rng.r(.01f, .02f) : .004f), r, r * .5f); }
}
