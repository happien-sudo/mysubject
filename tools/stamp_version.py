"""Append ?v=<version> to every local CSS/JS reference so browsers fetch the new files after a deploy.
Usage: python3 tools/stamp_version.py <app_dir> <version>   (used by the Pages workflow on a copy of app/)"""
import pathlib, re, sys

root, version = pathlib.Path(sys.argv[1]), sys.argv[2][:12]
js_import = re.compile(r"""((?:from|import)\s*\(?\s*['"])(\.{1,2}/[^'"?]+\.js)(['"])""")
html_ref = re.compile(r"""((?:src|href)=")((?:js|css)/[^"?]+\.(?:js|css))(")""")
for path in root.rglob('*.js'):
    text = path.read_text(encoding='utf-8')
    path.write_text(js_import.sub(lambda m: f"{m.group(1)}{m.group(2)}?v={version}{m.group(3)}", text), encoding='utf-8')
index = root / 'index.html'
index.write_text(html_ref.sub(lambda m: f"{m.group(1)}{m.group(2)}?v={version}{m.group(3)}", index.read_text(encoding='utf-8')), encoding='utf-8')
print('stamped', version)
