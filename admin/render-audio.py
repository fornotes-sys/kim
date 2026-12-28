"""Offline demo. From admin: python render-audio.py /path/to/empty/review-dir"""
import ctypes as c
from pathlib import Path
import espeakng_loader as loader
import json,subprocess,sys
out=Path(sys.argv[1])
out.mkdir(parents=True,exist_ok=True)
if any(out.iterdir()):raise SystemExit('Нужен пустой каталог')
plan=json.loads(subprocess.check_output(['node','audio-plan.mjs']))
lib=loader.load_library()
rate=lib.espeak_Initialize(2,0,str(Path(loader.get_data_path()).parent).encode(),0)
if rate<1 or lib.espeak_SetVoiceByName(b'ru'):raise RuntimeError('Нет русского голоса')
lib.espeak_SetParameter(1,145,0)
buffers=[]
@c.CFUNCTYPE(c.c_int,c.c_void_p,c.c_int,c.c_void_p)
def capture(addr,n,events):
 if addr and n:buffers.append(c.string_at(addr,n*2))
 return 0
lib.espeak_SetSynthCallback(capture)
index=[]
for track in sorted(plan,key=lambda t:t['name']):
 buffers.clear()
 raw=track['text'].encode('utf-8')
 if lib.espeak_Synth(raw,len(raw)+1,0,1,0,1,None,None):raise RuntimeError(track['name'])
 lib.espeak_Synchronize()
 pcm=b''.join(buffers)
 if len(pcm)<rate:raise ValueError(track['name'])
 subprocess.run(['ffmpeg','-loglevel','error','-f','s16le','-ar',str(rate),'-ac','1','-i','pipe:0','-b:a','64k','-metadata','title='+track['title']+' · '+track['label'],str(out/track['name'])],input=pcm,check=True)
 index.append(track['title']+' · '+track['label']+'\n'+track['name']+'\n'+track['text'])
(out/'Содержание.txt').write_text('Пробная синтетическая озвучка. Требуется проверка ударений и текста.\n\n'+'\n\n'.join(index),encoding='utf-8')
print(len(index))
