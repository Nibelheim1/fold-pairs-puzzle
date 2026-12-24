import base64, json, zipfile, shutil
from pathlib import Path
root=Path(__file__).resolve().parent
src=root/'src'
release=root/'dist'
game=release/'web'
game.mkdir(exist_ok=True,parents=True)
(game/'art').mkdir(exist_ok=True)
scripts=['engine','levels','audio','platform','game']
assets=['home','table','buttons','socks','logo']
data={}
for name in assets:
 f=root/'art'/(name+'.webp')
 shutil.copyfile(f,game/'art'/f.name)
 data[name]='data:image/webp;base64,'+base64.b64encode(f.read_bytes()).decode()
base=(src/'index.html').read_text(encoding='utf-8')
publisher=(src/'publisher.js').read_text(encoding='utf-8')
for name in scripts:shutil.copy(src/(name+'.js'),game/(name+'.js'))
def saveText(f,text):f.write_bytes(text.encode('utf-8'))
def inline(text):return '<script>\n'+text.replace('</script>','<\\/script>')+'\n</script>\n'
saveText(game/'index.html',base.replace('<!--BUNDLE-->',inline(publisher)+''.join('<script src="'+name+'.js"></script>\n' for name in scripts)))
saveText(release/'一折成双_离线畅玩.html',base.replace('<!--BUNDLE-->',inline(publisher+'\nwindow.PAIR_ASSETS='+json.dumps(data)+';')+''.join(inline((src/(name+'.js')).read_text(encoding='utf-8')) for name in scripts)))
with zipfile.ZipFile(release/'一折成双_TapTap_H5_1.0.0.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for f in [game/'index.html']+[game/(n+'.js') for n in scripts]+[game/'art'/(n+'.webp') for n in assets]:
  z.write(f,f.relative_to(game))
