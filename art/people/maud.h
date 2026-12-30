#pragma once
#include "../parts.h"

inline void maud(Sculpt& S, Shot& sh, int) {
  sh.low = .50f; sh.high = 1.61f; sh.mid = .08f; sh.yaw = 60; sh.pitch = 5;
  sh.key = {2.1f, 1.12f, .36f}; sh.rimA = {.24f, .42f, .9f}; sh.rimB = {.05f, .08f, .17f};
  if (const char* z = getenv("MAUD_ZOOM")) sscanf(z, "%f,%f,%f,%f", &sh.low, &sh.high, &sh.mid, &sh.dx);
  if (const char* z = getenv("MAUD_K")) sscanf(z, "%f,%f,%f", &sh.key.x, &sh.key.y, &sh.key.z);
  auto mark = [&](const char* w) { static size_t was; if (getenv("MAUD_N")) { if (S.prims.size() < was) was = 0; printf("%s %d\n", w, int(S.prims.size() - was)); was = S.prims.size(); } };
  const float D = PI / 180; const V to{std::cos(sh.pitch * D) * std::sin(sh.yaw * D), std::sin(sh.pitch * D), -std::cos(sh.pitch * D) * std::cos(sh.yaw * D)}; // towards the camera
  using Path = std::vector<V>; using Grid = std::vector<Path>; using Stuff = std::vector<int>;
  const V GOLD{1, .5f, .13f}, Y{0, 1, 0}, T{.41f, .925f, 0}; // T is the middle of the tray

  // The candles: where on the tray, how tall, how thick, which way they lean.
  struct Stick { float x, z, h, r, lx, lz; }; const Stick lot[] = {{.06f, .19f, .055f, .016f, 0, 0}, {-.03f, .195f, .185f, .012f, 0, .03f}, {.09f, .085f, .105f, .021f, 0, 0}, {-.05f, .125f, .23f, .011f, -.02f, .0f}, {.12f, -.01f, .04f, .018f, 0, 0}, {.0f, .05f, .14f, .016f, .02f, 0}, {.1f, -.065f, .07f, .023f, 0, 0},
    {.06f, -.11f, .045f, .014f, 0, 0}, {-.02f, -.085f, .075f, .017f, 0, 0}, {.02f, -.15f, .028f, .02f, 0, 0}, {-.06f, -.135f, .055f, .013f, 0, -.03f}, {-.09f, -.03f, .05f, .012f, 0, 0}, {-.02f, -.19f, .022f, .015f, 0, 0}, {.02f, .155f, .10f, .010f, .03f, .02f}};
  Path wicks; for (auto& c : lot) wicks.push_back(T + V{c.x, .035f, c.z} + V{c.lx, 1, c.lz} * c.h);
  // How much candle light reaches a place that faces n: 0 to 1.
  auto warmth = [&](V p, V n) { float e = 0; for (V f : wicks) { V d = f - p; float q = dot(d, d); e += std::max(0.f, dot(n, d) / std::sqrt(q) * .7f + .3f) / (1 + q / .014f); } return clamp(e * .26f * smooth(T.y - .2f, T.y + .03f, p.y) * (1 - .45f * smooth(1.2f, 1.34f, p.y))); };
  // Every stuff comes in twenty tones, from full candle light down to none; on top of that a strip glows a little where the light is, along its length.
  const float E0 = getenv("MAUD_E") ? atof(getenv("MAUD_E")) : .22f;
  auto worn = [&](Mat m, float metal, V light = V{1, .5f, .13f}) { m.metal = metal; m.tip = 1; m.glow = (m.c1 + m.c2) * light * E0; Stuff v; for (int i = 0; i < 20; i++) { float k = std::pow(.86f, i); Mat q = m; q.c1 = m.c1 * k; q.c2 = m.c2 * k; v.push_back(S.mat(q)); } return v; };
  auto tone = [&](const Stuff& m, float w) { return m[int(clamp(std::log(std::max(w, .001f)) / std::log(.86f), 0, 19))]; };
  auto glow = [](float w) { return std::pow(clamp(w), .4545f); };
  auto strip = [&](const Stuff& m, V a, V b, float r1, float r2, V n, float k0 = 1, float k1 = 1, float thin = 1, V side = {0, 0, 1}) { float wa = warmth(a, n), wb = warmth(b, n); S.cone(tone(m, (wa + wb) * .5f), a, b, r1, r2, glow(wa * k0), glow(wb * k1), thin, side); };
  auto shawl = worn(skin(0x8f7e6e, 0x5a4d42, CLOTH, .0015f, 5, .86f, 1), 0), hem = worn(skin(0xb89a72, 0x7c6546, SCALE, .001f, 26, .8f, .8f), 0), knit = worn(skin(0xb05a3e, 0x763828, FUR, .0008f, 14, .85f, 1), 0), dark = worn(skin(0x3a1c14, 0x1c0e0a, SMOOTH, 0, 1, .9f), 0), linen = worn(skin(0xe0d0b0, 0xb8a484, SMOOTH, 0, 1, .7f, .5f), 0, {1, .62f, .26f}), face = worn(skin(0xb8947a, 0x8e6e5c, SMOOTH, .0003f, 20, .56f), .45f, {1, .55f, .2f}), mitt = worn(skin(0xa59c88, 0x726a5a, FUR, .0006f, 18, .85f, 1), 0), hair = worn(skin(0xd8d2c4, 0xa8a296, SMOOTH, 0, 1, .6f), .1f, {1, .66f, .3f}), patch = worn(skin(0x7e4a4a, 0x523036, CLOTH, .0012f, 9, .86f, 1), 0);
  int under = S.mat(skin(0x050506, 0x020203, CLOTH, .008f, 2, 1, 0)), wax = S.mat(lit(skin(0xc7a26a, 0x86643a, SMOOTH, .003f, 6, .3f), V{1, .44f, .09f} * 1.3f, 0, 4, 0, 1)), wick = S.mat(skin(0x0a0807, 0x040303, SMOOTH, 0, 1, .9f)), fire = S.mat(lit(skin(0x080604, 0x080604, SMOOTH, 0, 1), V{1, .54f, .15f} * 5.5f, 0, 5, .04f, 1)), coal = S.mat(lit(skin(0x2a0a04, 0x120402, SMOOTH, 0, 1), V{1, .2f, .03f} * 7, 0, 5, 1, 0)), wisp = S.mat(lit(skin(0x050507, 0x030304, SMOOTH, 0, 1, 1), V{.12f, .125f, .15f}, 0, 5, 0, 1)), tin = S.mat(steel(0xa08658, 0x4a3a24, .34f, .0005f)), iron = S.mat(steel(0xdcbc84, 0x6a5232, .3f, .0008f));
  S.mats[under].metal = 1;
  // Cloth is laid over her as a grid, with folds: spot(c, u, v) is the place a share u across and v down, off(c, u, v) points away from her.
  struct Cloth { Grid g; float deep, waves, seed; };
  auto flatSpot = [](const Grid& g, float u, float v) { Path c; for (auto& q : g) c.push_back(Sculpt::curve(q, v)); return Sculpt::curve(c, u); };
  auto across = [&](auto f, float u, float v) { const float e = .012f; return norm(cross(f(u, std::min(1.f, v + e)) - f(u, std::max(0.f, v - e)), f(std::min(1.f, u + e), v) - f(std::max(0.f, u - e), v))); };
  auto spot = [&](const Cloth& c, float u, float v) {
    auto f = [&](float a, float b) { return flatSpot(c.g, a, b); };
    float p = u * c.waves * PI + 1.1f * std::sin(v * 2.4f + c.seed) + c.seed, k = (std::pow(std::fabs(std::sin(p)), .7f) * 2 - 1.2f) * (.75f + .35f * std::sin(p * .43f + 1.9f));
    return f(u, v) + across(f, u, v) * (c.deep * smooth(.08f, .6f, v) * k);
  };
  auto off = [&](const Cloth& c, float u, float v) { return across([&](float a, float b) { return spot(c, a, b); }, u, v); };
  auto calm = [&](const Cloth& c, float u, float v) { return norm(across([&](float a, float b) { return flatSpot(c.g, a, b); }, u, v) * 2 + off(c, u, v)); };
  auto drape = [&](const Stuff& m, const Cloth& c, int nu, float thick, float melt, float u0 = 0, float u1 = 1, float v1 = 1) { // broad overlapping ribbons, short where the cloth bends
    S.group(melt); for (int i = 0; i < nu; i++) { float u = mix(u0, u1, (i + .5f) / nu), du = .5f * (u1 - u0) / nu;
      for (float v = 0, e; v < v1 - .01f; v += e) { V a = spot(c, u, v), b; for (e = std::min(v1 - v, .3f);; e *= .82f) { b = spot(c, u, v + e); if (e < .06f || len((a + b) * .5f - spot(c, u, v + e * .5f)) < .0013f) break; }
        V o = norm(off(c, u, v + e * .25f) + off(c, u, v + e * .75f)); if (v > .3f && dot(o, to) < -.35f) continue; float r = clamp(len(spot(c, u + du, v + e * .5f) - spot(c, u - du, v + e * .5f)) * 1.2f, .010f, .028f); V q = calm(c, u, v), w = calm(c, u, v + e); float wa = warmth(a, q), wb = warmth(b, w); S.cone(tone(m, (wa + wb) * .5f), a - o * (r * thick), b - o * (r * thick), r, r, glow(wa), glow(wb), thick, o); } } };
  auto tassel = [&](const Stuff& m, V p, V d, V n, float L, float r, int k) { S.group(.002f); strip(m, p + d * .002f, p - d * .002f, r * 2, r * 2, n); for (int i = 0; i < k; i++) { V q = p + norm(d + S.rng.ball() * .3f) * (L * .45f), e = q + norm(d * .4f - Y + S.rng.ball() * .28f) * (L * S.rng.r(.4f, .6f)); strip(m, p, q, r, r * .9f, n, .8f, 1); strip(m, q, e, r * .9f, r * .5f, n, 1, .6f); } };

  /* ----- her body, bent like a hook ----- */
  const V H{.20f, 1.185f, 0}, F = norm(V{1, -.3f, .16f}), W = norm(cross(F, Y)), U = cross(W, F);
  auto Q = [&](float f, float u, float w) { return H + F * f + U * u + W * w; };
  const V sho[2]{{.02f, 1.05f, -.14f}, {.02f, 1.05f, .14f}}, elb[2]{{.09f, .865f, -.25f}, {.09f, .865f, .25f}}, wri[2]{{.355f, .895f, -.205f}, {.36f, .895f, .215f}};
  S.group(.05f); S.ell(under, {-.08f, 1.07f, 0}, {.125f, .13f, .14f}); S.ell(under, {-.03f, .93f, 0}, {.16f, .22f, .18f}); S.cone(under, {.02f, 1.1f, 0}, H - F * .05f, .09f, .07f);
  S.group(.02f); S.robe(under, {-.01f, .93f, 0}, .62f, .19f, .33f, .035f, 9, 1.1f, .02f, 2.3f, 0, 1.4f); // skirts, lost in the dark
  for (int s : {0, 1}) { S.group(.03f); S.cone(under, sho[s], elb[s], .062f, .054f); S.cone(under, elb[s], wri[s], .05f, .030f); }

  mark("body");
  /* ----- the shawl over her head and shoulders ----- */
  Cloth head{Grid(9), .015f, 13, 1.3f}; for (int s : {0, 1}) { const float z = s ? 1.f : -1.f; auto at = [&](int c) -> Path& { return head.g[s ? 8 - c : c]; };
    at(0) = {{.243f, 1.05f, z * .008f}, {.235f, 1.03f, z * .035f}, {.225f, 1.01f, z * .06f}, {.215f, .99f, z * .09f}, {.205f, .97f, z * .115f}, {.2f, .95f, z * .13f}};
    at(1) = {Q(.052f, -.098f, z * .062f), Q(.01f, -.105f, z * .088f), {.175f, 1.06f, z * .125f}, {.15f, 1.03f, z * .18f}, {.135f, .99f, z * .232f}, {.13f, .945f, z * .264f}};
    at(2) = {Q(.058f, .015f, z * .1f), Q(-.02f, .01f, z * .118f), Q(-.085f, -.06f, z * .125f), {.045f, 1.105f, z * .178f}, {.0f, 1.03f, z * .262f}, {-.01f, .94f, z * .312f}};
    at(3) = {Q(.07f, .102f, z * .068f), Q(-.03f, .118f, z * .085f), Q(-.125f, .05f, z * .08f), {-.015f, 1.205f, z * .1f}, {-.11f, 1.12f, z * .175f}, {-.14f, .97f, z * .235f}}; }
  head.g[4] = {Q(.08f, .135f, 0), Q(-.03f, .15f, 0), Q(-.135f, .085f, 0), {-.02f, 1.245f, 0}, {-.18f, 1.17f, 0}, {-.27f, .98f, 0}};
  drape(shawl, head, 40, .42f, .005f, 0, .58f); drape(shawl, head, 8, .42f, .005f, .58f, 1);
  { Path p; for (int i = 0; i <= 26; i++) p.push_back(spot(head, i / 26.f, 0)); S.group(.004f); for (int i = 0; i < 34; i++) { V a = Sculpt::curve(p, i / 34.f), b = Sculpt::curve(p, (i + 1) / 34.f); strip(hem, a, b, .009f, .009f, norm(F + norm(a - H) * .5f)); } } // the border
  S.group(.002f); for (int i = 0; i < 40; i++) { float u = (i + .5f) / 40; V p = spot(head, u, 0), d = norm(p - spot(head, u, .06f)); S.ring(tone(hem, warmth(p, F)), p + d * .0115f, norm(cross(d, spot(head, std::min(1.f, u + .02f), 0) - p)), .0064f, .0019f); } // crochet
  for (int k = 0; k < 3; k++) for (int i = 0; i < 30; i++) { float a = .02f + .5f * i / 30, b = .02f + .5f * (i + 1) / 30, v = .84f + .03f * k, r = k == 1 ? .0060f : .0026f; V n = calm(head, a, v); S.group(); strip(k == 1 ? knit : hem, spot(head, a, v) + off(head, a, v) * .0012f, spot(head, b, v) + off(head, b, v) * .0012f, r, r, n, 1, 1, k == 1 ? .35f : .6f, n); } // a woven border
  { const float u0 = .198f, du = .0095f, v0 = .50f, dv = .044f; auto on = [&](float u, float v, float h) { return spot(head, u, v) + off(head, u, v) * h; }; S.group(.001f); for (int i = 0; i < 4; i++) for (int j = 0; j < 2; j++) { float u = u0 + du * i, v = v0 + dv * j; V n = off(head, u, v + dv * .5f); strip(patch, on(u, v, .0014f), on(u, v + dv, .0014f), .0076f, .0076f, n, 1, 1, .22f, n); } // mended more than once
    auto stitch = [&](float u, float v, float a, float b) { V n = off(head, u, v); S.group(); strip(linen, on(u - a, v - b, .0030f), on(u + a, v + b, .0030f), .0013f, .0013f, n); }; for (int i = 0; i < 5; i++) { float u = u0 - .003f + (du * 3 + .006f) * i / 4, v = v0 + .005f + (dv * 2 - .010f) * i / 4; stitch(u, v0 - .011f, .0006f, .0085f); stitch(u, v0 + dv * 2 + .011f, -.0006f, .0085f); stitch(u0 - .0065f, v, .0042f, .001f); stitch(u0 + du * 3 + .0065f, v, .0042f, -.001f); } }
  for (int i = 0; i < 20; i++) { float u = (i + .5f) / 42; V p = spot(head, u, .985f), d = p - spot(head, u, .9f); V n = off(head, u, .98f); tassel(hem, p + n * .008f, norm(norm(d) + n * .5f), n, S.rng.r(.045f, .06f), .0024f, 2); }

  mark("shawl");
  /* ----- the knitted wrap under it: every stitch a V ----- */
  Cloth wrap{{{{.20f, 1.0f, -.07f}, {.235f, .955f, -.13f}, {.285f, .927f, -.195f}, {.30f, .88f, -.258f}, {.295f, .80f, -.25f}}, {{.11f, 1.02f, -.17f}, {.15f, .955f, -.235f}, {.185f, .90f, -.29f}, {.195f, .84f, -.30f}, {.19f, .77f, -.29f}}, {{.0f, 1.03f, -.20f}, {.0f, .945f, -.28f}, {.03f, .865f, -.315f}, {.04f, .80f, -.315f}, {.04f, .735f, -.31f}}, {{-.11f, 1.02f, -.16f}, {-.12f, .93f, -.235f}, {-.13f, .84f, -.26f}, {-.13f, .77f, -.262f}, {-.13f, .70f, -.262f}}, {{-.2f, 1.0f, -.02f}, {-.24f, .9f, -.05f}, {-.26f, .82f, -.06f}, {-.265f, .74f, -.06f}, {-.27f, .66f, -.06f}}}, .010f, 4.4f, .6f};
  drape(dark, wrap, 9, .22f, .004f, .05f, .8f, .9f);
  S.group(.0005f); { const int nu = 17, nv = 11; for (int i = 0; i < nu; i++) for (int j = 0; j < nv; j++) { float u = (i + .5f) / nu * .76f, du = .38f / nu, v = .25f + (j + .5f) / nv * .75f, dv = .75f / nv; V n = off(wrap, u, v), tu = norm(spot(wrap, u + .02f, v) - spot(wrap, std::max(0.f, u - .02f), v)), lo = spot(wrap, u, std::min(1.f, v + dv * .75f)) + n * .003f; if (dot(n, to) < -.2f) continue; for (float s : {-1.f, 1.f}) { V hi = spot(wrap, std::max(0.f, u + s * du * 1.02f), v - dv * .6f) + n * .0075f; strip(knit, lo + tu * (s * .0024f), hi, .0040f, .0066f, norm(n + tu * (s * .7f)), .5f, 1); } } }
  for (int i = 0; i < 19; i++) { float u = (i + .5f) / 22.6f; V p = spot(wrap, u, 1); tassel(knit, p, {0, -1, 0}, off(wrap, u, .99f), S.rng.r(.06f, .09f), .0028f, 3); }

  mark("wrap");
  /* ----- a linen cap, white hair, and as much of a face as the light finds ----- */
  S.group(.012f, .01f); S.ell(linen[8], Q(-.014f, .014f, 0), {.088f, .106f, .082f}, F, U); S.cut(Q(.095f, -.02f, 0), {.085f, .108f, .076f}, F, U);
  S.group(.0012f); { const V c = Q(.05f, -.002f, 0); for (int i = 0; i < 58; i++) { float u = .10f + .80f * i / 57, s = i % 2 ? 1.f : -1.f; V e = spot(head, u, 0), o = e - c, t = norm(spot(head, u + .01f, 0) - spot(head, u - .01f, 0)), a = c + o * .74f, b = c + o * .915f + F * .010f + t * (s * .001f); strip(linen, a, b, .0052f, .0062f, norm(F - norm(o) * .7f + t * (s * .5f)), s > 0 ? .7f : .25f, s > 0 ? 1 : .45f, .24f, norm(norm(o) * -.45f + F * .6f + t * (s * .75f))); } } // its frill, pressed in pleats
  S.group(.0015f); for (float w : {-1.f, 1.f}) for (int i = 0; i < 7; i++) { float k = i / 6.f; Path p{Q(.068f - .006f * k, .082f + .012f * k, w * .003f), Q(.071f - .008f * k, .066f + .017f * k, w * (.03f + .002f * k)), Q(.058f - .01f * k, .034f + .02f * k, w * (.058f + .004f * k)), Q(.034f - .01f * k, -.005f + .015f * k, w * (.068f + .004f * k))}; for (int j = 0; j < 4; j++) strip(hair, Sculpt::curve(p, j / 4.f), Sculpt::curve(p, (j + 1) / 4.f), .0023f, .0023f, norm(F - U * .4f), i % 2 ? .5f : 1, i % 2 ? .5f : 1); }
  // The face is one soft shape; its glow runs up from the chin and dies at the brow.
  auto low = [&](V p) { return glow(.6f * smooth(.05f, -.09f, dot(p - H, U)) * (.75f + 3 * dot(p - H, W))); }; auto bone = [&](int m, V a, V b, float r1, float r2) { S.cone(m, a, b, r1, r2, low(a), low(b)); };
  const int fc = face[3]; S.group(.016f, .006f); bone(fc, Q(.005f, -.030f, 0), Q(.0f, .034f, 0), .052f, .064f); bone(fc, Q(.02f, -.05f, 0), Q(.05f, -.074f, 0), .043f, .017f); bone(fc, Q(.045f, -.050f, 0), Q(.047f, -.040f, 0), .021f, .021f); bone(fc, Q(.058f, -.076f, 0), Q(.060f, -.070f, 0), .0125f, .0125f); // skull, jaw, lips fallen in, chin
  for (float w : {-1.f, 1.f}) { bone(fc, Q(.034f, -.048f, w * .031f), Q(.045f, -.014f, w * .034f), .021f, .020f); bone(fc, Q(.030f, -.070f, w * .034f), Q(.040f, -.052f, w * .036f), .013f, .013f); bone(fc, Q(.058f, .032f, w * .010f), Q(.049f, .029f, w * .041f), .009f, .008f); S.cut(Q(.078f, .010f, w * .029f), {.014f, .010f, .017f}, F, U); S.cut(Q(.0725f, -.037f, w * .025f), {.010f, .015f, .0028f}, F + W * (w * .5f), U + W * (w * .5f)); S.cut(Q(.074f, -.0465f, w * .010f), {.013f, .0020f, .012f}, F, U - W * (w * .22f));
    for (int i = 0; i < 3; i++) S.cut(Q(.047f, .004f - .010f * i, w * .056f), {.010f, .0012f, .011f}, F + W * w, U + W * (w * (.35f - .4f * i))); S.cut(Q(.066f, -.006f, w * .031f), {.007f, .0014f, .012f}, F, U + W * (w * .15f)); } // smile lines, crow's feet, the bags under her eyes
  for (int i = 0; i < 3; i++) S.cut(Q(.064f, .046f + .010f * i, 0), {.006f, .0013f, .036f}, F, U); // and a brow that has been raised at three lords
  S.group(.005f); { Path p{Q(.064f, .015f, 0), Q(.076f, .001f, 0), Q(.086f, -.016f, 0), Q(.081f, -.026f, 0)}; std::vector<float> r{.0046f, .0054f, .0078f, .006f}; for (int i = 0; i < 6; i++) bone(fc, Sculpt::curve(p, i / 6.f), Sculpt::curve(p, (i + 1) / 6.f), Sculpt::curve(r, i / 6.f), Sculpt::curve(r, (i + 1) / 6.f)); } for (float w : {-1.f, 1.f}) bone(fc, Q(.068f, -.0235f, w * .0075f), Q(.078f, -.024f, w * .0098f), .0060f, .0050f);
  S.group(.004f); for (float w : {-1.f, 1.f}) bone(fc, Q(.0615f, .009f, w * .022f), Q(.0585f, .009f, w * .036f), .0086f, .0076f); // lids, lowered
  S.group(); for (float w : {-1.f, 1.f}) { S.cone(wick, Q(.0690f, .0045f, w * .018f), Q(.0695f, .0015f, w * .028f), .0010f, .0013f); S.cone(wick, Q(.0695f, .0015f, w * .028f), Q(.063f, .0045f, w * .040f), .0013f, .0009f); }

  mark("head");
  /* ----- the tray ----- */
  const float ax = .165f, az = .225f; auto rim = [&](float a, float k = 1, float y = .014f) { return T + V{std::cos(a) * ax * k, y, std::sin(a) * az * k}; };
  S.group(.008f); S.ell(tin, T, {ax * .98f, .007f, az * .98f}); S.group(.001f); { Path p; for (int i = 0; i <= 32; i++) p.push_back(rim(i * PI / 16)); S.tube(tin, p, {.0055f, .0055f}, 40); }
  S.group(.02f); for (int i = 0; i < 11; i++) { float a = i * 2.4f, r = std::sqrt((i + .5f) / 11) * .84f; V p = rim(a, r, .007f), e = V{.03f, 0, 0}; S.cone(wax, p - e, p + e, S.rng.r(.010f, .016f), S.rng.r(.010f, .016f), .5f, .56f); } // old wax, inches of it
  S.group(.008f); for (int i = 0; i < 31; i++) { float a = -.64f + i * .066f + S.rng.r(-.02f, .02f), L = S.rng.r(.012f, .05f) + (i % 5 == 2 ? S.rng.r(.05f, .1f) : 0), r = S.rng.r(.005f, .0088f); V o{std::cos(a), 0, std::sin(a)}, p = rim(a, .9f, .012f), e = rim(a, 1, .02f) + o * .004f, d = e + o * .006f - V{0, .02f, 0}, t = d - V{0, L, 0}; S.cone(wax, p, e, r * 1.5f, r * 1.2f, .56f, .6f); S.cone(wax, e, d, r * 1.2f, r, .6f, .42f); S.cone(wax, d, t, r, r * .5f, .42f, .1f); S.cone(wax, t, t - V{0, r * .8f, 0}, r * .72f, r * .8f, .1f, .16f); }

  mark("tray");
  /* ----- the candles themselves ----- */
  for (auto& c : lot) { const float h = c.h, r = c.r;
    V b = T + V{c.x, .012f, c.z}, t = b + V{c.lx, 1, c.lz} * h; S.group(.006f, .006f);
    float d[] = {0, .012f, .03f, .06f, 1}, g[] = {1, .84f, .6f, .34f, .12f}; for (int i = 0; i < 4; i++) { float a = std::min(d[i], h), e = std::min(d[i + 1], h); if (e > a) S.cone(wax, mix(t, b, a / h), mix(t, b, e / h), r * (1 + a * .5f), r * (1 + e * .5f), g[i], g[i + 1]); }
    S.cone(wax, b, b + V{0, .012f, 0}, r * 1.6f, r * 1.05f, .45f, .3f); S.cut(t + V{S.rng.r(-.4f, .4f) * r, r * .72f, S.rng.r(-.4f, .4f) * r}, {r * .8f, r * .62f, r * .8f});
    int n = 2 + int(S.rng.r(0, 1.9f)); for (int i = 0; i < n; i++) { float a = S.rng.r(-2.4f, .6f), L = h * S.rng.r(.25f, .85f); V o = polar(a, r * .97f, 0), p = t + o, e = mix(t, b, L / h) + o * 1.06f; float g1 = std::max(.16f, .95f - L * 9); S.cone(wax, p, e, r * .17f, r * .2f, .95f, g1); S.cone(wax, e, e - V{0, r * .3f, 0}, r * .27f, r * .25f, g1, g1); }
    V w = t - V{0, r * .1f, 0}, f = w + V{S.rng.r(-.003f, .003f), .014f, S.rng.r(-.003f, .003f)}, s{S.rng.r(-.07f, .07f), 0, S.rng.r(-.07f, .07f)}; const float L = S.rng.r(.046f, .06f), q = .0062f + r * .07f; auto up = [&](float k) { return f + V{0, L * k, 0} + s * (L * k * k); };
    S.group(); S.cone(wick, w, f + V{0, .002f, 0}, .0014f, .0011f); S.tube(fire, {f - V{0, .006f, 0}, up(.04f), up(.16f), up(.28f)}, {.0010f, q * .55f, q * .9f, q}, 3, 1, {0, 0, 1}, .12f, 1); S.tube(fire, {up(.28f), up(.45f), up(.62f), up(.8f), up(1)}, {q, q * .86f, q * .56f, q * .27f, .0005f}, 5, 1, {0, 0, 1}, 1, .62f);
    S.halo(f + V{0, L * .3f, 0}, .045f, GOLD, .34f);
  }

  mark("candles");
  /* ----- her hand: a mitten without fingertips, and what eighty winters have done to the fingers ----- */
  { const float a0 = -.96f; const V w = wri[0], palm = rim(a0, .8f, -.024f), d = norm(palm - w), fa = norm(w - elb[0]), sd = norm(cross(d, Y)), dn = cross(sd, d); const float L = len(palm - w) + .02f;
    auto at = [&](float b, float t, float h) { return w + d * (L * t - .008f) + (sd * std::cos(b) - dn * std::sin(b)) * (.0265f + .0035f * std::sin(t * 2.6f) + h); };
    S.group(.012f); S.cone(under, w - d * .02f, palm, .026f, .022f); S.group(.0012f); // knitted, like the wrap
    for (int i = 0; i < 8; i++) for (int j = 0; j < 7; j++) { float b = 1.75f + i * .42f, k = (j + .7f) / 7; V o = sd * std::cos(b) - dn * std::sin(b), lo = at(b, k + .55f / 7, 0); for (float q : {-1.f, 1.f}) strip(mitt, lo, at(b + q * .19f, k - .55f / 7, .0035f), .0036f, .0050f, norm(o + d * .3f), .5f, 1); }
    for (int i = 0; i < 4; i++) S.ring(tone(mitt, warmth(w, {0, .6f, -1})), w - fa * (.010f + i * .0108f), fa, .0270f + .0012f * i, .0068f); // and its cuff
    for (int i = 0; i < 4; i++) { const float a = a0 + (i - 1.5f) * .098f, b = a + .035f + .022f * (i - 1.5f), r = i == 3 ? .0056f : i == 1 ? .0067f : .0063f; const V o = norm(V{std::cos(a) / ax, 0, std::sin(a) / az}); // a finger, bent up and over the rim
      Path p{rim(a, .80f, -.030f), rim(a, .97f, -.032f) + o * .007f, rim(a, 1, -.013f) + o * .0165f, rim(b, 1, .007f) + o * .0128f, rim(b, 1, .0245f) + o * .004f, rim(b, .97f, .0225f) - o * (.013f - .001f * i)}; std::vector<float> rr{r, r * 1.05f, r * 1.36f, r * .98f, r * 1.22f, r * .74f};
      S.group(.0025f); strip(mitt, p[0], p[1], r * 1.6f, r * 1.7f, o); strip(mitt, p[1], mix(p[1], p[2], .62f) + o * .001f, r * 1.7f, r * 1.62f, o); for (int j = 0; j < 8; j++) { float s = .2f + .1f * j, e = s + .1f; strip(face, Sculpt::curve(p, s), Sculpt::curve(p, e), Sculpt::curve(rr, s), Sculpt::curve(rr, e), norm(o * .5f + Y), .4f + .6f * j / 8, .4f + .6f * (j + 1) / 8); }
      S.ell(linen[4], p[4] + (p[5] - p[4]) * .62f + Y * (r * .78f) + o * .002f, {r * .7f, r * .2f, r * .55f}, p[5] - p[4], Y); }
  }
  { Path p{{.392f, .893f, -.216f}, {.432f, .906f, -.238f}, {.462f, .932f, -.232f}, {.477f, .951f, -.207f}, {.485f, .952f, -.186f}}; std::vector<float> rr{.0125f, .0130f, .0105f, .0088f, .0062f}; S.group(.003f); V n = norm(V{.4f, .8f, -.2f}); for (int j = 0; j < 9; j++) strip(j < 5 ? mitt : face, Sculpt::curve(p, j / 9.f), Sculpt::curve(p, (j + 1) / 9.f), Sculpt::curve(rr, j / 9.f) + (j < 5 ? .002f : 0), Sculpt::curve(rr, (j + 1) / 9.f) + (j < 5 ? .002f : 0), n); S.ell(linen[4], mix(p[3], p[4], .75f) + V{.001f, .0058f, -.0008f}, {.0062f, .0016f, .0046f}, p[4] - p[3], Y); } // her thumb

  mark("hand");
  /* ----- the keys on her wrist ----- */
  { V fa = norm(wri[0] - elb[0]), c = wri[0] - fa * .022f - V{0, .012f, 0}; const float R = .046f; S.group(); S.ring(iron, c, fa + V{0, .12f, .1f}, R, .0027f);
    for (int i = 0; i < 5; i++) { V d = norm(V{fa.x * (i - 2) * .24f, -1, fa.z * (i - 2) * .24f - .06f * (i % 2)}), p = c - V{0, R, 0} + V{(i - 2) * .004f, 0, -(i - 2) * .004f}, n = norm(cross(d, V{.3f + i * .3f, 0, 1.f - i * .35f})); float L = .052f + .014f * ((i * 3) % 4);
      S.group(.003f); S.ring(iron, p + d * .011f, n, .0125f, .0027f); S.cone(iron, p + d * .023f, p + d * (.023f + L), .0032f, .0028f); S.ring(iron, p + d * .028f, d, .0035f, .0018f); V b = cross(d, n); S.box(iron, p + d * (.018f + L) + b * .009f, {.0045f, .0085f, .0017f}, .001f, d, b); S.box(iron, p + d * (.006f + L) + b * .007f, {.0025f, .0065f, .0017f}, .001f, d, b); } }

  /* ----- a taper tucked in behind her ear, and the pin at her throat ----- */
  { V a = Q(.038f, .022f, -.104f), b = Q(-.062f, .150f, -.172f), d = norm(b - a), e = b + d * .012f; S.group(); S.cone(wax, a, b, .0050f, .0034f, .30f, .42f); S.cone(wick, b, e, .0012f, .0010f); S.cone(coal, e, e + d * .003f, .0017f, .0014f); S.halo(e, .014f, V{1, .3f, .05f}, .3f); S.ring(hem[2], a + d * .012f, d + V{0, .2f, 0}, .0062f, .0022f);
    S.tube(wisp, {e, e + V{-.004f, .022f, .003f}, e + V{.004f, .046f, -.005f}, e + V{-.006f, .074f, .006f}, e + V{.003f, .105f, -.004f}}, {.0008f, .0012f, .0016f, .0012f, .0002f}, 14, 1, {0, 0, 1}, 1, .35f); } // she lit them with this one
  S.group(.002f); S.ring(iron, {.253f, 1.035f, -.012f}, {1, .25f, -.25f}, .019f, .003f); S.cone(iron, {.262f, 1.052f, .012f}, {.258f, 1.018f, -.035f}, .0022f, .0012f);

  mark("keys");
  // Candle light with an edge to it: great soft discs turned edge-on to the camera, so that only what they fall on is seen.
  const V eye = V{sh.mid, (sh.low + sh.high) * .5f, 0} + to * sh.dist, right = norm(cross(-to, Y)), up = cross(right, -to);
  struct Pool { float r, u, t, nr, nu, R, tall, power; }; std::vector<Pool> pools{{-.5f, -.05f, 0, .25f, .97f, 2.4f, 1, 1.6f}, {-.7f, .30f, .2f, 1, 0, 2.4f, .2f, .8f}};
  if (const char* z = getenv("MAUD_D")) { pools.clear(); Pool d; int n; while (sscanf(z, "%f,%f,%f,%f,%f,%f,%f,%f;%n", &d.r, &d.u, &d.t, &d.nr, &d.nu, &d.R, &d.tall, &d.power, &n) == 8) { pools.push_back(d); z += n; } }
  for (auto& q : pools) { V c = T + right * q.r + up * q.u + to * q.t, d = norm(eye - c), n = right * q.nr + up * q.nu; S.portals.push_back({c, norm(n - d * dot(n, d)), q.R, q.tall, GOLD, GOLD, 0, q.power, 3}); }
}
