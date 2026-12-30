# Puts the whole app into one file, golf-tdi.html
import base64, json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
app = root / 'app'
u = lambda f: 'data:text/javascript;base64,' + base64.b64encode((app / f).read_bytes()).decode()
m = {'three': 'three.module.min.js', 'orbit': 'OrbitControls.js', 'room': 'RoomEnvironment.js', 'parts': 'parts.js', 'jobs': 'jobs.js', 'chassis': 'chassis.js', 'body': 'body.js', 'wagon': 'wagon.js', 'main': 'main.js'}
mit = (root / 'LICENSE').read_text().split('\n\n', 2)[2].strip()
html = (app / 'shell.html').read_text().replace('@@MIT@@', mit).replace('@@MAP@@', json.dumps({'imports': {k: u(f) for k, f in m.items()}}))
out = root / 'golf-tdi.html'
out.write_text(html)
print(out, len(html))
