// render <out folder> <size, or widthxheight> <aa> <light samples> key:form:look ...
#include "core.h"
#include "creatures.h"
#include <chrono>

int main(int n, char** v) {
  std::string out = v[1]; int W = atoi(v[2]), H = std::string(v[2]).find('x') == std::string::npos ? W : atoi(v[2] + std::string(v[2]).find('x') + 1), aa = atoi(v[3]), ls = atoi(v[4]);
  for (int i = 5; i < n; i++) {
    std::string s = v[i]; size_t a = s.find(':'), b = s.find(':', a + 1); std::string key = s.substr(0, a), look = s.substr(b + 1); int form = atoi(s.c_str() + a + 1);
    auto t0 = std::chrono::steady_clock::now();
    Sculpt S; Shot sh; build(S, sh, key, form, look); S.prepare();
    auto t1 = std::chrono::steady_clock::now();
    Cam C = frame(S, sh, float(W) / H); Look L = lights(C, sh, look);
    Image I = render(S, L, C, W, H, aa, ls, 3);
    auto px = finish(I, L); writeRaw(out + "/" + key + "-" + std::to_string(form) + "-" + look + ".raw", px, W, H);
    auto t2 = std::chrono::steady_clock::now(); auto ms = [](auto d) { return int(std::chrono::duration_cast<std::chrono::milliseconds>(d).count()); };
    printf("%s %d shapes, %d ms + %d ms\n", v[i], int(S.prims.size()), ms(t1 - t0), ms(t2 - t1)); fflush(stdout);
  }
}
