import html
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
page = (root / "index.html").read_text(encoding="utf-8")
tutor = (root / "drum-tutor.html").read_text(encoding="utf-8")


def replace_once(source, marker, replacement):
    if source.count(marker) != 1:
        raise ValueError(f"Expected a single {marker!r}. Review the integration.")
    return source.replace(marker, replacement)


style = """
#studioBar{display:flex;align-items:center;gap:8px;padding:10px 22px;flex-wrap:wrap;background:#101930;border-bottom:1px solid #32425e}
#studioBar button{font-weight:650;min-height:44px}
#studioBar [aria-current]{background:#74e4fc;color:#092139;border-color:transparent}
#studioTheme{margin-left:auto}
.hide #studioBar,body.studying>:not(#studioFrame){display:none}
#studioFrame{position:fixed;inset:0;width:100%;height:100%;border:0;background:#101827}
:root[data-theme=light]{color-scheme:light;background:#f1f5f9;color:#102038}
[data-theme=light] #studioBar{background:#e1eafa;border-color:#b8c7e1}
[data-theme=light] :is(button,select){background:white;border-color:#96aac6;color:#182b48}
[data-theme=light] button:hover{background:#dbeafe}
[data-theme=light] button.primary{background:#2255b5;color:white}
[data-theme=light] :is(small,#status,.controls label,.help,output){color:#304469}
[data-theme=light] input{accent-color:#543cc5}
[data-theme=light] :focus-visible{outline-color:#683cc8}
@media(max-width:620px){#studioBar{padding:8px;gap:5px}#studioBar button{font-size:14px;padding:8px}}
"""
navigation = """
<nav id="studioBar" aria-label="BeatBox modes">
  <button aria-current="page" id="freePlay">Free Play</button>
  <button id="openTutor">Drum Tutor</button>
  <button id="openCreator">Beat Creator</button>
  <button id="studioTheme">Light mode</button>
</nav>
"""
controller = """
const themeButton = document.getElementById("studioTheme");
function setStudioTheme(value) {
  const light = value === "light";
  document.documentElement.dataset.theme = light ? "light" : "dark";
  themeButton.textContent = light ? "Dark mode" : "Light mode";
  try { localStorage.setItem("beatbox-theme-v1", document.documentElement.dataset.theme); } catch {}
}
let initialTheme;
try { initialTheme = localStorage.getItem("beatbox-theme-v1"); } catch {}
setStudioTheme(initialTheme);
themeButton.onclick = () => setStudioTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
document.getElementById("freePlay").onclick = () => document.getElementById("mic").focus();
function openStudio(mode) {
  document.getElementById("stop").click();
  const frame = document.createElement("iframe");
  frame.id = "studioFrame";
  frame.title = "Drum Tutor and Beat Creator";
  frame.allowFullscreen = true;
  frame.onload = () => {
    const studio = frame.contentDocument;
    frame.contentWindow.theme(document.documentElement.dataset.theme);
    studio.querySelector("a.nav").onclick = event => {
      event.preventDefault();
      frame.contentWindow.pause();
      setStudioTheme(studio.documentElement.dataset.theme);
      frame.remove();
      document.body.classList.remove("studying");
      window.dispatchEvent(new Event("resize"));
      document.getElementById("freePlay").focus();
      requestAnimationFrame(render);
    };
    studio.getElementById(mode).click();
    studio.getElementById(mode).focus();
  };
  frame.srcdoc = document.getElementById("studioSource").dataset.page;
  document.body.classList.add("studying");
  document.body.append(frame);
}
document.getElementById("openTutor").onclick = () => openStudio("tutor");
document.getElementById("openCreator").onclick = () => openStudio("creator");
"""
page = replace_once(page, "</style>", style + "</style>")
page = replace_once(page, "<body>", "<body>" + navigation)
page = replace_once(page, "function render(now){",
                    'function render(now){if(document.body.classList.contains("studying"))return;')
page = replace_once(page, 'if(source==="idle")startMic()',
                    'if(source==="idle"&&!document.body.classList.contains("studying"))startMic()')
payload = '<template id="studioSource" data-page="' + html.escape(tutor) + '"></template>'
page = replace_once(page, "</body>", payload + "<script>" + controller + "</script></body>")
sys.stdout.buffer.write(page.encode("utf-8"))
