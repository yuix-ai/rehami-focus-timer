# build.py: src.html -> index.html (font base64 inline supaya jalan via file:// double-click)
import base64, pathlib
here = pathlib.Path(__file__).parent
fonts = pathlib.Path(r"D:\Claude System\yui senpai work @ claude\rehami-lite\src\fonts")
m = {"@@FONT_BRICOLAGE@@": ("bricolage-grotesque.woff2", "font/woff2"),
     "@@FONT_JAKARTA@@": ("plus-jakarta-sans.woff2", "font/woff2"),
     "@@FONT_JAKARTA_I@@": ("plus-jakarta-sans-italic.woff2", "font/woff2"),
     "@@FONT_AMSTERDAM@@": ("amsterdam.ttf", "font/ttf")}
s = (here / "src.html").read_text(encoding="utf8")
for k, (f, mime) in m.items():
    s = s.replace(k, f"data:{mime};base64," + base64.b64encode((fonts / f).read_bytes()).decode())
(here / "index.html").write_text(s, encoding="utf8")
print("index.html", len(s) // 1024, "KB")
