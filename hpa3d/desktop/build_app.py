from pathlib import Path
import shutil,plistlib
ROOT=Path(__file__).resolve().parents[1]
APP=ROOT.parent/'output/desktop/Human-Powered Aircraft Design.app'
RES=APP/'Contents/Resources';RES.mkdir(parents=True,exist_ok=True)
runtime=Path('/Users/amirtaha/.cache/codex-runtimes/codex-primary-runtime/dependencies/python')
(RES/'python/bin').mkdir(parents=True,exist_ok=True)
shutil.copy2(runtime/'bin/python3.12',RES/'python/bin/python3.12')
shutil.copytree(runtime/'lib/python3.12',RES/'python/lib/python3.12',dirs_exist_ok=True,ignore=shutil.ignore_patterns('site-packages','__pycache__','test','tests','idlelib','tkinter','turtledemo','ensurepip'))
shutil.copytree(ROOT,RES/'hpa3d',dirs_exist_ok=True,ignore=shutil.ignore_patterns('__pycache__','xplane11','desktop','article.txt','HPAStudio.swift'))
info=dict(CFBundleName='Human-Powered Aircraft Design',CFBundleDisplayName='Human-Powered Aircraft Design',CFBundleIdentifier='local.hpa.aircraftdesign',CFBundleExecutable='HPAStudio',CFBundlePackageType='APPL',CFBundleShortVersionString='1.5',CFBundleVersion='20261014',LSMinimumSystemVersion='12.0',NSHighResolutionCapable=True,CFBundleIconFile='HPAIcon',NSAppTransportSecurity=dict(NSAllowsLocalNetworking=True,NSAllowsArbitraryLoadsInWebContent=True))
(APP/'Contents/Info.plist').write_bytes(plistlib.dumps(info))
(RES/'ABOUT.txt').write_text('Human-Powered Aircraft Design L2\nLocal concept design tool. Not aircraft certification.\nIncludes a private Python 3.12 runtime and local Three.js assets.\nThe server binds only to 127.0.0.1 on an available port and stops when this app quits.\nSource: hpa3d/desktop/HPAStudio.m\n')
print(APP)

# Bytecode inside a signed bundle invalidates the resource seal. Launcher also uses -B.
for cache in RES.rglob("__pycache__"):
    shutil.rmtree(cache)

(RES/"hpa3d/static/engineering-review.html").unlink(missing_ok=True)
