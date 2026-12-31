#pragma once
#include "../pieces.h"

// The end: a room with no walls, a black mirror for a floor, a plain chair under three crowns of light, and a gate at the end of the world.
// The mirror is not a surface: everything that stands on it is built a second time, darker, upside down below it.
// What is far away is built at half size and half the distance, about the eye: it looks the same, and the shadows on the steps stay fine.
// Who sits there once the crowns are off: the shadow of a thin man, bent forward, his hands hanging between his knees. P takes sideways, up and
// forward from where he sits, in the chair's own size, and D a direction; both know which way up the picture is. On a chair, or low, on a step.
struct Sits { V back[4], sh, el, wr, hip, kn, an, head; float nod; };
static const Sits CHAIR{{{0, .56f, -.07f}, {0, .72f, -.07f}, {0, .87f, .02f}, {0, .965f, .15f}}, {.172f, .885f, .175f}, {.205f, .655f, .285f}, {.055f, .55f, .485f}, {.080f, .555f, -.02f}, {.140f, .558f, .402f}, {.130f, .12f, .37f}, {0, 1.045f, .315f}, .67f},
  STEP{{{0, .095f, -.04f}, {0, .25f, -.07f}, {0, .40f, -.02f}, {0, .505f, .10f}}, {.170f, .425f, .125f}, {.205f, .315f, .31f}, {.045f, .245f, .475f}, {.080f, .09f, .0f}, {.150f, .30f, .37f}, {.130f, -.12f, .42f}, {0, .585f, .265f}, .72f};
template <class At, class Dir> static void sitter(Sculpt& S, const Sits& q, At P, Dir D, V f, V r, float s, float bright) {
  const V u{0, 1, 0}, VIO = rgb(0x8a50ff); auto dark = [&](int a, int b, Skin k, float amp, float fr, float sheen) { Mat m = skin(a, b, k, amp, fr, .7f, sheen); m.c1 = m.c1 * bright; m.c2 = m.c2 * bright; return S.mat(m); };
  const int coat = dark(0x23202c, 0x0d0b13, CLOTH, .010f, 5, .75f), legs = dark(0x1b1923, 0x0a090f, CLOTH, .008f, 6, .6f), body = dark(0x2b2837, 0x14111c, SMOOTH, 0, 1, .7f), eyes = S.mat(eyeMat(rgb(0xcfd8ff), .8f * bright));
  auto limb = [&](int m, std::vector<V> p, std::vector<float> w, int seg, float flat = 1, V n = {0, 0, 1}) { for (V& a : p) a = P(a.x, a.y, a.z); for (float& a : w) a *= s; S.tube(m, p, w, seg, flat, D(r * n.x + u * n.y + f * n.z)); };
  auto on = [](V a, float e) { a.x *= e; return a; }; const V nk = q.back[3];
  // a long back, and round; then the shoulders, which have given up, and arms that rest on the thighs
  S.group(.05f * s); limb(coat, {q.back[0], q.back[1], q.back[2], q.back[3]}, {.135f, .130f, .128f, .088f}, 9);
  for (int e : {-1, 1}) { V a = on(q.sh, e), b = on(q.el, e), c = on(q.wr, e); limb(coat, {nk + V{e * .045f, -.01f, -.015f}, mix(nk + V{e * .06f, 0, 0}, a, .6f) + V{0, .012f, 0}, a}, {.072f, .064f, .054f}, 4); limb(coat, {a, mix(a, b, .5f) + V{e * .02f, 0, -.028f}, b}, {.054f, .047f, .042f}, 5); limb(coat, {b, mix(b, c, .5f) + V{0, .016f, .014f}, c}, {.043f, .040f, .033f}, 5); }
  S.group(.008f * s); for (int e : {-1, 1}) for (int i = 0; i < 4; i++) { V c = on(mix(q.sh, q.el, .62f + .2f * i), e); limb(coat, {c + V{-e * .045f, .03f, .02f}, c + V{e * .052f, 0, .0f}, c + V{e * .005f, -.03f, -.05f}}, {.004f, .011f, .003f}, 5); } // creases at the elbows
  S.group(.03f * s); for (int e : {-1, 1}) { V a = on(q.hip, e), b = on(q.kn, e), c = on(q.an, e); limb(legs, {a, mix(a, b, .52f) + V{0, .012f, 0}, b}, {.080f, .072f, .056f}, 6); limb(legs, {b, mix(b, c, .47f) + V{0, 0, .034f}, c}, {.055f, .050f, .044f}, 6); }
  S.group(.006f * s); for (int e : {-1, 1}) { V c = on(q.an, e); S.cone(legs, P(c.x, c.y + .015f, c.z), P(c.x, c.y - .035f, c.z + .002f), .047f * s, .052f * s); S.ell(body, P(c.x + e * .004f, c.y - .08f, c.z + .065f), V{.108f, .038f, .043f} * s, D(f + r * (.18f * e)), D(u)); S.ell(body, P(c.x, c.y - .06f, c.z + .015f), V{.055f, .050f, .042f} * s, D(f), D(u)); }
  // the skirts of the coat, down over both sides of the seat and out behind, or lying round him on the stone
  const float sy = q.hip.y - .005f; const bool low = sy < .3f; S.group(.022f * s);
  for (int e : {-1, 1}) for (int i = 0; i < 11; i++) { float b = .27f - .044f * i, wob = std::sin(i * 2.1f + e), out = .235f + .012f * std::sin(i * 1.7f + e); if (low) { b = .16f - .036f * i; limb(coat, {{e * .14f, sy + .045f, b}, {e * (out - .02f), sy - .03f, b - .01f}, {e * (out + .06f + .01f * wob), .022f, b - .03f}, {e * (out + .13f + .02f * i * .3f), .012f, b - .05f}}, {.036f, .030f, .024f, .008f}, 7, .5f, {e * .5f, 1, 0}); continue; }
    float drop = .20f + .022f * i + .03f * wob; limb(coat, {{e * .15f, sy + .05f, b}, {e * out, sy, b - .01f}, {e * (out + .02f), sy - drop * .5f, b - .025f}, {e * (out + .012f), sy - drop, b - .035f}}, {.036f, .031f, .028f, .010f}, 7, .5f, {float(e), .3f, 0}); }
  // hands, one lying in the other
  S.group(.010f * s); const V hd0 = {0, q.wr.y - .03f, q.wr.z + .025f}; for (int e : {-1, 1}) { S.ell(body, P(e * .030f, hd0.y, hd0.z), V{.048f, .022f, .032f} * s, D(f * .5f - r * (.8f * e) - u * .5f), D(u)); for (int i = 0; i < 4; i++) S.cone(body, P(e * .012f, hd0.y - .005f - .010f * i, hd0.z + .022f - .004f * i), P(-e * .034f, hd0.y - .040f - .013f * i, hd0.z + .020f - .006f * i), .0105f * s, .008f * s); }
  // the head hangs, bare
  const V up = norm(u * std::sqrt(1 - q.nod * q.nod) + f * q.nod), fw = norm(f * std::sqrt(1 - q.nod * q.nod) - u * q.nod); auto H = [&](float a, float y, float b) { V d = r * a + up * y + fw * b; return P(dot(d, r), q.head.y + dot(d, u), q.head.z + dot(d, f)); };
  S.group(.03f * s); S.cone(body, P(0, nk.y - .015f, nk.z + .01f), P(0, mix(nk.y, q.head.y, .55f), mix(nk.z, q.head.z, .72f)), .050f * s, .044f * s); S.ell(body, H(0, .022f, -.012f), V{.108f, .112f, .088f} * s, D(fw), D(up)); S.ell(body, H(0, -.055f, .030f), V{.068f, .066f, .060f} * s, D(fw), D(up));
  S.group(.010f * s); S.cone(body, H(0, .010f, .090f), H(0, -.026f, .118f), .010f * s, .015f * s); S.cone(body, H(-.045f, .028f, .082f), H(.045f, .028f, .082f), .011f * s, .011f * s); for (int e : {-1, 1}) S.ell(body, H(e * .088f, -.010f, -.008f), V{.022f, .034f, .010f} * s, D(fw), D(up));
  // short hair, lying the way it was combed nineteen years ago
  S.group(.006f * s); for (int i = 0; i < 90; i++) { float t = (i % 15) / 14.f, a = mix(-1.25f, 1.25f, t), w = (i / 15) / 5.f; auto over = [&](float g) { V n{std::sin(a), std::cos(a) * std::sin(g), std::cos(a) * std::cos(g)}; return H(n.x * .092f, .022f + n.y * .116f, -.012f + n.z * .112f); }; float g0 = mix(.75f, 2.7f, w) + S.rng.r(-.12f, .12f), g1 = g0 + .55f; S.cone(coat, over(g0), over(g1), .0095f * s, .0045f * s); }
  S.group(); for (int e : {-1, 1}) S.ell(eyes, H(e * .036f, .006f, .086f), V{.007f, .0042f, .017f} * s, D(fw), D(up)); // nearly shut
  // it smokes a little, as they all do
  for (int i = 0; i < 5; i++) { float a = (i - 2) * .07f; S.flame(P(a, nk.y - .06f + .03f * (i % 2), nk.z - .13f), P(a * 1.5f + .03f, nk.y + .34f + .07f * ((i * 3) % 5), nk.z - .25f), .10f * s, .035f * s, mix(VIO, rgb(0x5a6cff), .4f) * .6f, rgb(0x2a1c90) * .5f, .34f * bright, 1.5f); }
}

// You, if you sit down: upright, hooded, both hands on a blade that stands on its point between your boots.
template <class At, class Dir> static void porter(Sculpt& S, At P, Dir D, V f, V r, float s, float bright) {
  const V u{0, 1, 0}, BLUE{.2f, .5f, 1}; auto dim = [&](Mat m) { m.c1 = m.c1 * bright; m.c2 = m.c2 * bright; m.glow = m.glow * bright; return S.mat(m); };
  const int coat = dim(skin(0x1c1e27, 0x0a0a0f, CLOTH, .012f, 3, .72f, .9f)), dark = dim(skin(0x17181d, 0x08090b, CLOTH, .008f, 4, .8f)), boot = dim(skin(0x1d1a18, 0x0b0a09, HIDE, .005f, 5, .45f)), hide = dim(skin(0x25201d, 0x100d0c, HIDE, .004f, 6, .55f)), face = dim(skin(0x020203, 0x010102, SMOOTH, 0, 1, 1)), plate = dim(steel(0x343844, 0x12141b, .3f)), trim = dim(steel(0x6d7486, 0x2b2f3a, .28f)), eyes = dim(eyeMat(V{.25f, .62f, 1}, 16)), edge = dim(lit(steel(0x9aa6c4, 0x3a4260, .16f), BLUE * 5, 0, 5, .12f, .5f)), fur = dim(skin(0x15151b, 0x070709, FUR, .002f, 4, .8f, 1));
  auto limb = [&](int m, std::vector<V> p, std::vector<float> w, int seg, float flat = 1, V n = {0, 0, 1}) { for (V& a : p) a = P(a.x, a.y, a.z); for (float& a : w) a *= s; S.tube(m, p, w, seg, flat, D(r * n.x + u * n.y + f * n.z)); }; auto E = [&](int m, V c, V h, V fw, V up) { S.ell(m, P(c.x, c.y, c.z), h * s, D(r * fw.x + u * fw.y + f * fw.z), D(r * up.x + u * up.y + f * up.z)); };
  S.group(.05f * s); limb(coat, {{0, .55f, -.06f}, {0, .78f, -.075f}, {0, .98f, -.05f}, {0, 1.08f, -.02f}}, {.145f, .140f, .155f, .10f}, 9);
  for (int e : {-1, 1}) { limb(coat, {{e * .06f, 1.075f, -.03f}, {e * .15f, 1.065f, -.03f}, {e * .215f, 1.01f, -.02f}}, {.078f, .072f, .064f}, 4); limb(coat, {{e * .215f, 1.01f, -.02f}, {e * .285f, .87f, .04f}, {e * .275f, .745f, .14f}}, {.062f, .055f, .050f}, 5); limb(coat, {{e * .275f, .745f, .14f}, {e * .17f, .735f, .30f}, {e * .045f, .725f, .41f}}, {.050f, .045f, .038f}, 5); }
  S.group(.03f * s); for (int e : {-1, 1}) { limb(dark, {{e * .085f, .555f, -.02f}, {e * .15f, .575f, .20f}, {e * .205f, .565f, .39f}}, {.085f, .078f, .064f}, 6); limb(dark, {{e * .205f, .56f, .395f}, {e * .222f, .34f, .425f}, {e * .215f, .12f, .37f}}, {.062f, .058f, .052f}, 6); }
  S.group(.008f * s); for (int e : {-1, 1}) { limb(boot, {{e * .220f, .34f, .418f}, {e * .216f, .10f, .37f}}, {.066f, .058f}, 3); E(boot, {e * .225f, .045f, .45f}, {.125f, .045f, .052f}, {e * .22f, 0, 1}, {0, 1, 0}); E(boot, {e * .217f, .07f, .385f}, {.062f, .064f, .053f}, {0, 0, 1}, {0, 1, 0});
    for (int i = 0; i < 4; i++) E(plate, {e * (.216f + .002f * i), .575f - .062f * i, .432f + .012f * std::sin(i * 1.f)}, {.056f - .003f * i, .036f, .030f}, {1, 0, 0}, {0, 1, .15f}); // knees and shins
    for (int i = 0; i < 4; i++) E(plate, {e * (.215f + .020f * i), 1.075f - .044f * i, -.02f}, {.088f - .004f * i, .024f, .088f}, {1, -.75f * e * e, 0}, {float(e) * .8f, 1, 0}); for (int i = 0; i < 4; i++) { V a = mix(V{e * .275f, .745f, .14f}, V{e * .045f, .725f, .41f}, .3f + .16f * i); S.ring(trim, P(a.x, a.y, a.z), D(r * (-.23f * e) + f * .27f), .046f * s, .008f * s); } }
  S.group(.01f * s); E(plate, {0, .945f, .055f}, {.145f, .125f, .060f}, {1, 0, 0}, {0, 1, -.1f}); for (int i = 0; i < 3; i++) E(plate, {0, .80f - .055f * i, .055f - .006f * i}, {.128f, .026f, .058f}, {1, 0, 0}, {0, 1, -.1f}); S.ring(hide, P(0, .615f, -.035f), D(u), .140f * s, .018f * s); E(trim, {0, .615f, .10f}, {.030f, .026f, .012f}, {1, 0, 0}, {0, 1, 0});
  // the coat, falling open over the knees and down past the seat, over the stone
  S.group(.024f * s); for (int e : {-1, 1}) for (int i = 0; i < 15; i++) { float t = i / 14.f, b = mix(.33f, -.28f, t), w = std::sin(i * 2.3f + e), top = mix(.62f, .60f, t), x0 = mix(.20f, .15f, t), x1 = mix(.285f, .27f, t) + .012f * w, x2 = mix(.33f, .37f, t) + .018f * std::sin(i * 1.6f + 2 * e), x3 = x2 + mix(.05f, .16f, t); limb(coat, {{e * x0, top, b}, {e * x1, .53f, b - .01f}, {e * x2, .22f + .02f * w, b - .02f}, {e * (x3 - .03f), .022f, b - .035f + .02f * w}, {e * x3, .010f, b - .06f}}, {.040f, .036f, .032f, .026f, .008f}, 10, .5f, {float(e), .35f, 0}); }
  // a cloak from the shoulders, over the arms of nobody's chair, down behind
  S.group(.028f * s); for (int e : {-1, 1}) for (int i = 0; i < 9; i++) { float t = i / 8.f, w = std::sin(i * 1.9f + 3 * e), z = mix(-.02f, -.20f, t); limb(coat, {{e * mix(.19f, .06f, t), 1.075f, z + .01f}, {e * mix(.33f, .20f, t), .90f, z - .05f}, {e * mix(.43f, .30f, t) + .014f * w, .45f, z - .12f}, {e * mix(.55f, .46f, t) + .02f * w, .03f, z - .15f}, {e * mix(.68f, .60f, t), .012f, z - .13f}}, {.034f, .044f, .044f, .036f, .008f}, 11, .5f, {float(e), .2f, mix(.5f, -.4f, t)}); }
  { bool keep = S.mirrorOn; S.group(); for (int i = 0; i < 150; i++) { float a = S.rng.r(-2.5f, 2.5f); V n{std::sin(a), 0, std::cos(a) * -1}; V b = P(n.x * .125f, 1.075f + S.rng.r(-.02f, .02f), -.03f + n.z * .10f); S.horn(fur, b, D(r * n.x * .7f + u + f * n.z * .7f), D(r * n.x + u * .1f + f * n.z), S.rng.r(.05f, .10f) * s, .009f * s, 3); } S.mirrorOn = keep; } // the collar
  // the hood, and what looks out of it
  const V up = norm(u * .985f + f * .17f), fw = norm(f * .985f - u * .17f); const V hd{0, 1.225f, .035f}; auto H = [&](float a, float y, float b) { V d = r * a + up * y + fw * b; return P(dot(d, r), hd.y + dot(d, u), hd.z + dot(d, f)); }; auto HE = [&](int m, V c, V h, V x, V y, bool cut = false) { V X = r * x.x + up * x.y + fw * x.z, Y = r * y.x + up * y.y + fw * y.z; S.ell(m, H(c.x, c.y, c.z), h * s, D(X), D(Y), cut); };
  S.group(.04f * s, .02f * s); HE(coat, {0, .005f, -.01f}, {.142f, .168f, .132f}, {0, -.12f, 1}, {0, 1, .12f}); S.horn(coat, H(0, .08f, -.09f), D(up * .5f - fw), D(up * -.8f - fw), .19f * s, .09f * s, 5); HE(coat, {0, -.145f, -.04f}, {.13f, .07f, .165f}, {0, 0, 1}, {0, 1, 0}); HE(0, {0, -.018f, .125f}, {.115f, .128f, .088f}, {0, -.12f, 1}, {0, 1, .12f}, true);
  S.group(.012f * s); HE(face, {0, -.012f, .004f}, {.088f, .115f, .085f}, {0, 0, 1}, {0, 1, 0}); S.group(); for (int e : {-1, 1}) HE(eyes, {e * .034f, .004f, .090f}, {.012f, .0080f, .021f}, {e * .3f, 0, 1}, {e * -.32f, 1, 0}); for (int e : {-1, 1}) S.halo(H(e * .034f, .004f, .11f), .028f * s, BLUE, .8f * bright);
  // the blade, and both hands on it
  const V tip = P(0, .012f, .47f), hilt = P(0, .625f, .435f); { V d = norm(tip - hilt); const float L = len(tip - hilt); S.group(.004f); S.cone(hide, hilt, hilt - d * (.15f * s), .015f * s, .014f * s); S.ell(trim, hilt - d * (.165f * s), V{.020f, .020f, .020f} * s); S.box(trim, hilt, V{.085f, .012f, .020f} * s, .004f, D(r), d); for (int i = 0; i < 8; i++) { float a = i / 8.f, b = (i + 1) / 8.f; auto w = [&](float t) { return (t > .8f ? mix(.030f, .003f, (t - .8f) / .2f) : .030f) * s; }; S.cone(edge, hilt + d * (L * a), hilt + d * (L * b), w(a), std::max(w(b), .002f), a, b, .24f, D(f)); } S.halo(mix(hilt, tip, .55f), .10f * s, BLUE, .22f * bright); }
  S.group(.010f * s); for (int e : {-1, 1}) { E(hide, {e * .026f, .728f + .012f * e, .428f}, {.046f, .024f, .034f}, {-e * .9f, 0, .4f}, {0, 1, .2f}); for (int i = 0; i < 4; i++) limb(hide, {{e * .018f, .748f - .013f * i + .010f * e, .450f}, {-e * .014f, .744f - .013f * i + .010f * e, .462f}, {-e * .034f, .738f - .013f * i + .010f * e, .444f}}, {.012f, .012f, .009f}, 3); }
  for (int i = 0; i < 7; i++) { float a = (i - 3) * .11f; S.flame(P(a, 1.00f - .05f * std::abs(i - 3), -.12f), P(a * 1.6f, 1.50f + .09f * ((i * 3) % 4), -.24f), .11f * s, .03f * s, BLUE * .8f, V{.05f, .12f, .5f}, .42f * bright, 1.5f); }
}

// what: 0 the chair under its three crowns, 1 who sat there all along, with the last crown on the floor, 2 the chair with nobody in it, 3 the chair in pieces, 4 you
static void dusk(Sculpt& S, Look& L, Cam& C, int what) {
  const float EYE = 1.25f, K = .5f, GX = 1.12f, WALL = 6.4f; C.eye = {0, EYE, -7.4f}; C.at = {0, EYE, 0}; if (what) { const float k = what == 4 ? 1.35f : 1.6f; C.fov = 2 * std::atan(std::tan(C.fov * .5f * PI / 180) / k) * 180 / PI; C.cx = what == 4 ? -.272f : -.235f; C.cy = -.40f; } // once it is over you stand closer
  const V PALE = rgb(0xdfe8ff), COLD{.62f, .74f, 1.f}, VIO = rgb(what == 4 ? 0x3f86ff : 0x8a50ff), INDIGO = rgb(what == 4 ? 0x2446ff : 0x4a34ff), c{1.08f, 0, 1.6f}, slant{1.25f, 14, 1.1f};
  Mat none = skin(0x000000, 0x000000, SMOOTH, 0, 1, 1); none.metal = 1; const int black = S.mat(none); // takes no light at all
  for (int m : {1, -1}) { // the thing itself, then its reflection
    const float k = m > 0 ? 1 : .45f; auto F = [&](V p) { return V{p.x, p.y * m, p.z}; }; auto dark = [&](Mat a) { a.c1 = a.c1 * k; a.c2 = a.c2 * k; return S.mat(a); };
    int slab = dark(skin(0x5a5b64, 0x2b2c33, GROUND, .006f, 1.3f, .5f)), wood = dark(skin(0x8e6d50, 0x3e2b1e, BARK, .004f, 2.2f, .55f)), wet = dark(skin(0x6a6c78, 0x3a3c48, SMOOTH, 0, 1, .22f));
    // three low round steps, each a ring of worn slabs
    for (int i = 0; i < 3; i++) {
      float R = 1.46f - i * .33f, y = .115f * (i + 1); S.group(.012f, .003f); S.robe(slab, F(c + V{0, m > 0 ? y - .012f : y - .115f, 0}), .115f, R * .5f, R * .5f, 0, 1, 1, 0, 1, 0, R * .5f / .02f); S.ring(slab, F(c + V{0, y - .02f, 0}), {0, 1, 0}, R - .012f, .02f);
      const int N = 13 - i * 3; for (int j = 0; j < N; j++) { float t = (j + .3f * std::sin(j * 5.f + i * 2.f)) * 2 * PI / N + i; S.box(0, F(c + polar(t, R - .13f, y - .02f)), {.20f, .11f, .005f}, .001f, polar(t, 1, 0), {0, 1, 0}, true); }
    }
    S.group(); S.ring(wet, c, {0, 1, 0}, 1.468f, .006f); // where they meet the mirror
    // the chair. Each part knows where it is, because it can be broken
    struct Spot { V o, r, u, f; }; const V f = norm(what == 4 ? V{-.12f, 0, -1} : what ? V{-.66f, 0, -.75f} : V{-.70f, 0, .71f}), r = norm(cross(f, {0, 1, 0})), u{0, 1, 0}; const float s = 1.14f; const Spot whole{c + V{0, .345f, 0}, r, u, f};
    auto D = [&](V d) { return V{d.x, d.y * m, d.z}; }; auto on = [&](Spot q) { return [&F, q, s](float a, float y, float b) { return F(q.o + (q.r * a + q.u * y + q.f * b) * s); }; };
    auto bar = [&](V a, V b, float w, float t, V up) { S.box(wood, (a + b) * .5f, {len(b - a) * .5f, w * s, t * s}, .006f, b - a, D(up)); };
    auto boards = [&](Spot q) { auto P = on(q); for (float b : {-.17f, -.055f, .06f, .175f}) S.box(wood, P(S.rng.r(-.006f, .006f), .455f, b + .01f), {.245f * s, .016f * s, .054f * s}, .006f, D(q.r), D(q.u)); };
    auto front = [&](Spot q, int e) { auto P = on(q); bar(P(e * .205f, 0, .19f), P(e * .205f, .44f, .19f), .021f, .021f, q.f); }; auto rear = [&](Spot q, int e) { auto P = on(q); bar(P(e * .205f, 0, -.21f), P(e * .205f, .5f, -.19f), .022f, .022f, q.f); };
    auto post = [&](Spot q, int e) { auto P = on(q); bar(P(e * .205f, .48f, -.19f), P(e * .205f, 1.42f, -.33f), .022f, .02f, q.f); S.ell(wood, P(e * .205f, 1.44f, -.333f), {.026f * s, .032f * s, .026f * s}); };
    auto brace = [&](Spot q, int e) { auto P = on(q); bar(P(e * .205f, .15f, -.2f), P(e * .205f, .15f, .19f), .014f, .010f, q.u); }; auto side = [&](Spot q, int e) { auto P = on(q); bar(P(e * .205f, .41f, -.2f), P(e * .205f, .41f, .19f), .03f, .010f, q.u); };
    auto rungs = [&](Spot q) { auto P = on(q); bar(P(-.2f, .24f, .19f), P(.2f, .24f, .19f), .014f, .010f, q.u); bar(P(-.2f, .41f, .19f), P(.2f, .41f, .19f), .03f, .010f, q.u); bar(P(-.2f, .2f, -.2f), P(.2f, .2f, -.2f), .014f, .010f, q.u); };
    auto slat = [&](Spot q, int i) { auto P = on(q); float y = .66f + i * .205f, b = -.19f - (y - .48f) * .149f; for (int e : {-1, 1}) bar(P(0, y, b - .022f), P(e * .205f, y + .004f * i, b), i == 3 ? .055f : .038f, .009f, q.u); };
    S.group(.004f);
    if (what != 3) { boards(whole); for (int e : {-1, 1}) { front(whole, e); rear(whole, e); post(whole, e); brace(whole, e); side(whole, e); } rungs(whole); for (int i = 0; i < 4; i++) slat(whole, i); }
    else { // one blow: the seat on its face with two legs in the air, the back lying down the steps like a ladder, and the rest where it fell
      auto turned = [](V o, V u, V f) { u = norm(u); V r = norm(cross(f, u)); return Spot{o, r, u, norm(cross(u, r))}; };
      const V du = norm(V{.74f, -.30f, -.60f}); Spot seat = turned(c + V{.10f, .345f + .50f * s, .16f}, {.10f, -1, .13f}, {-.5f, .1f, -.8f}), back = turned(c + V{.62f, .72f, -.50f} - du * 1.02f, du, {.25f, 1, -.2f});
      boards(seat); rungs(seat); front(seat, -1); rear(seat, 1); side(seat, 1); for (int e : {-1, 1}) post(back, e); for (int i : {0, 1, 3}) slat(back, i);
      auto lie = [&](V at, float turn, float up, float L, float w) { V d = norm(V{std::cos(turn), up, std::sin(turn)}); bar(F(at - d * (L * .5f)), F(at + d * (L * .5f)), w, w, u); }; lie(c + V{.42f, .140f, -1.12f}, .5f, .02f, .50f, .021f); lie(c + V{-.60f, .262f, -.80f}, 2.3f, .05f, .47f, .021f); lie(c + V{.05f, .256f, -1.02f}, 1.2f, .02f, .40f, .014f);
      for (int i = 0; i < 26; i++) { float a = S.rng.r(-PI, PI), q = S.rng.r(.15f, 1.55f), y = q < .78f ? .347f : q < 1.12f ? .232f : q < 1.44f ? .117f : .003f; V at = c + polar(a, q, y + .005f); lie(at, S.rng.r(0, PI), S.rng.r(-.06f, .06f), S.rng.r(.03f, .13f), S.rng.r(.003f, .008f)); }
    }
    if (what == 1) sitter(S, CHAIR, on(whole), D, f, r, s, k); if (what == 3) sitter(S, STEP, on({c + V{-.06f, .345f, 0} + f * .70f, r, u, f}), D, f, r, s, k); if (what == 4) porter(S, on(whole), D, f, r, s, k);
    // three thin crowns, hanging: flat bands with small points, bright on one side and all but gone on the other
    int band[6]; for (int i = 0; i < 6; i++) band[i] = S.mat(eyeMat(mix(VIO, PALE, .35f + .13f * i), (m > 0 ? 1.5f : .42f) * std::pow(.52f, 5 - i)));
    for (int j = 0; j < (what == 4 ? 0 : what ? 1 : 3); j++) {
      const float R = what ? .38f : .68f - .14f * j, y = 2.60f + .52f * j, lit0 = 1.9f + j * 2.2f; const V n = norm(what ? V{.10f, 1, -.16f} : V{(j - 1) * .10f, 1, .05f - .05f * j}), h = c + (what ? V{-1.16f, .09f, -1.50f} : V{0, y, 0}); V a, b; basis(n, a, b); const int N = 44, points = 11 - 2 * j; S.group(); auto at = [&](float t) { return a * std::cos(t) + b * std::sin(t); }; auto how = [&](float t) { return band[int(5.99f * std::pow(.5f + .5f * std::cos(t - lit0), .8f))]; };
      for (int i = 0; i < N; i++) { float t0 = i * 2 * PI / N, t1 = (i + 1) * 2 * PI / N; S.cone(how(t0), F(h + at(t0) * R), F(h + at(t1) * R), .009f, .009f, 0, 1, .2f, D(at((t0 + t1) * .5f))); }
      for (int i = 0; i < points * 2; i++) { float t = i * PI / points + j; V p = h + at(t) * R; S.cone(how(t), F(p), F(p + n * (i % 2 ? .05f : .13f)), i % 2 ? .006f : .009f, .0012f); }
    }
    // the light it stands in: a lamp very high up behind it, seen through a round hole just above the picture, and a little cold light from the side
    S.group(); S.ring(black, F(c + slant * (6.9f / 14)), {0, 1, 0}, 1.18f, .50f); lampAt(L, F(c + slant), COLD * (m > 0 ? 40.f : 18.f), 10, .22f); lampAt(L, F(V{3.4f, 2.7f, -3.2f}), COLD * (m > 0 ? 1.7f : .8f), 4, .4f);
    lampAt(L, F(V{-.4f, 1.9f, 3.5f}), VIO * (m > 0 ? 6.f : 2.f), 1.6f, .12f); if (m > 0) lampAt(L, V{3.9f, 3.0f, 3.3f}, COLD * 9, 2.2f, .15f);
    const V top = c + slant * (9.f / 14), low = c + V{0, .3f, 0}; S.shaft(F(top), F(low), .45f, 1.05f, COLD, m > 0 ? .30f : .08f); S.shaft(F(low), F(top), .95f, .40f, COLD, m > 0 ? .30f : .09f);
    // far off, the outline of a gate
    auto G = [&](float x, float y, float z) { return V{GX + x * K, EYE + y * m * K, -7.4f + (22.9f + z) * K}; }; auto block = [&](float x, float y0, float y1, float w, float z, float d) { S.box(black, G(x, (y0 + y1) * .5f, z), V{w, (y1 - y0) * .5f, d} * K, .006f); };
    const float w = 2.35f, sp = 3.1f; int rimL = S.mat(eyeMat(VIO, m > 0 ? .045f : .02f)); S.group();
    for (int e : {-1, 1}) {
      block(e * 3.2f, 0, 8.7f, .86f, 0, .5f); block(e * 4.3f, 0, 5.9f, .36f, 0, .45f); block(e * 4.85f, 0, 3.7f, .28f, 0, .4f); block(e * 5.3f, 0, 1.9f, .25f, 0, .35f); block(e * 3.2f, 0, 1.1f, 1.05f, -.2f, .5f);
      for (float x : {-.62f, .62f}) S.cone(black, G(e * 3.2f + x, 8.6f, 0), G(e * 3.2f + x, 9.7f, 0), .2f * K, .01f); S.cone(black, G(e * 3.2f, 8.6f, 0), G(e * 3.2f, 10.3f, 0), .42f * K, .01f); S.cone(black, G(e * 4.3f, 5.9f, 0), G(e * 4.3f, 6.9f, 0), .24f * K, .01f); S.cone(black, G(e * 4.85f, 3.7f, 0), G(e * 4.85f, 4.5f, 0), .2f * K, .01f); S.cone(black, G(e * 5.3f, 1.9f, 0), G(e * 5.3f, 2.5f, 0), .16f * K, .01f);
      for (int i = 0; i < 10; i++) { float a = (i + .5f) * PI / 30, R = 2 * w; auto at = [&](float q) { return G(e * (-w + q * std::cos(a)), sp + q * std::sin(a), 0); }; V fw{-e * std::sin(a), std::cos(a) * m, 0}, up{e * std::cos(a), std::sin(a) * m, 0}; S.box(black, at(R + .28f), V{.27f, .28f, .45f} * K, .004f, fw, up); S.box(rimL, at(R - .06f) + V{0, 0, .12f}, V{.26f, .06f, .05f} * K, .002f, fw, up); }
      for (int i = 0; i < 8; i++) { float x = (i + .5f) * w / 8; block(e * x, sp + std::sqrt(4 * w * w - (x + w) * (x + w)) + .32f, 7.9f, w / 15.5f, .1f, .4f); } S.box(rimL, G(e * (w - .06f), sp * .5f, .24f), V{.06f, sp * .5f, .05f} * K, .002f);
      for (int i = 0; i < 4; i++) block(e * (.3f + i * .56f), 7.8f, 8.15f, .15f, 0, .3f);
    }
    // and what little light there is behind it
    const float zg = m > 0 ? 7.5f : 5.25f, q = (zg + 7.4f) / 14.9f, gx = GX * (zg + 7.4f) / (22.9f * K), pw = m > 0 ? 1 : .75f;
    for (int i = -4; i <= 4; i++) S.shaft({gx + i * .95f * q, EYE - .55f * m, zg}, {gx + i * 1.05f * q, EYE + (4.6f - .35f * std::abs(i)) * m * q, m > 0 ? zg : 4.6f}, .85f * q, 1.0f * q, mix(VIO, INDIGO, .4f), pw * .24f * std::exp(-i * i * .12f));
    for (int e : {-1, 1}) S.shaft({gx - e * .9f, EYE + .12f * m, zg}, {gx + e * 6.f, EYE + .02f * m, zg}, .75f * q, .45f * q, VIO, pw * .60f); S.shaft({gx - 6.4f, EYE + .02f * m, zg}, {gx + 1, EYE + .02f * m, zg}, .55f * q, .40f * q, VIO, pw * .34f);
  }
  // the edge of the world, sharp, with the light behind it
  S.group(); S.box(black, {0, EYE - 4.13f, WALL - .36f * 4.1f}, {5.2f, 4.36f, .1f}, .004f, {1, 0, 0}, {0, 1, .36f}); S.box(black, {GX, 0, 8.5f}, {.1f, .1f, .1f}, .01f); // it leans, so that it ends below the picture
  // thin fog: banks of it far off, a little lying about the steps
  for (int i = 0; i < 9; i++) { float Z = 13 + i * i * .75f, q = 11.05f / Z, x = edge(3.65f, S.rng.r(-.9f, .9f)), w = S.rng.r(.8f, 2.2f); V a{x - w, EYE - EYE * q, 3.65f}, b{x + w, EYE - EYE * q + S.rng.r(-.02f, .02f), 3.65f}; if (i % 2) std::swap(a, b); S.shaft(a, b, .24f * q, .34f * q, mix(COLD, VIO, .6f), .55f); }
  S.shaft({c.x + 3.4f, .02f, 3.2f}, {c.x - 5.2f, .02f, 3.4f}, .18f, .36f, mix(COLD, VIO, .35f), .42f); S.shaft({c.x - 5.0f, .0f, 3.6f}, {c.x + 1.6f, .06f, 2.9f}, .30f, .16f, mix(COLD, VIO, .5f), .34f); S.shaft({c.x + 2.6f, .0f, .1f}, {c.x - 4.6f, .0f, -.5f}, .10f, .24f, mix(COLD, VIO, .3f), .30f);
  // dust in the shaft
  int mote[3]; for (int i = 0; i < 3; i++) mote[i] = S.mat(eyeMat(PALE, .25f + .35f * i)); S.group();
  for (int i = 0; i < 54; i++) { float h = S.rng.r(.8f, 5.2f); V p = c + slant * (h / 14) + S.rng.ball() * (.72f - .07f * h); p.y = h; float q = S.rng.r(.0025f, .006f); S.ell(mote[i % 3], p, {q, q, q}); }
  L.skyTop = {.006f, .007f, .014f}; L.skyLow = {.004f, .003f, .009f}; L.haze = what == 4 ? V{.016f, .034f, .092f} : V{.040f, .021f, .092f}; L.hazeFall = 5; L.hazeFrom = 10.6f; L.hazeDeep = 3.6f; L.bloom = .6f; L.steps = 100;
  if (getenv("ZX")) { float k = atof(getenv("ZK")); C.fov = 2 * std::atan(std::tan(C.fov * .5f * PI / 180) / k) * 180 / PI; C.cx = (C.cx + atof(getenv("ZX"))) * k; C.cy = (C.cy + atof(getenv("ZY"))) * k; L.dim = 0; }
}

static void throne(Sculpt& S, Look& L, Cam& C) { dusk(S, L, C, 0); }
static void chair(Sculpt& S, Look& L, Cam& C) { dusk(S, L, C, 1); }
static void vacant(Sculpt& S, Look& L, Cam& C) { dusk(S, L, C, 2); }
static void broken(Sculpt& S, Look& L, Cam& C) { dusk(S, L, C, 3); }
static void seated(Sculpt& S, Look& L, Cam& C) { dusk(S, L, C, 4); }
