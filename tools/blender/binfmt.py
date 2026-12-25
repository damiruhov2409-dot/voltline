# Файл модели: длина заголовка, JSON, выровненные массивы.
import json,struct,os,numpy as np
class Bin: # заголовок JSON + выровненные массивы
    def __init__(s,**meta): s.h=meta;s.b=[];s.o=0
    def put(s,a):
        a=np.ascontiguousarray(a);r=a.tobytes();o=s.o;s.b.append(r);s.o+=len(r);p=(4-s.o%4)%4;s.b.append(b'\0'*p);s.o+=p;return[o,{'int8':'b','uint8':'B','int16':'h','uint16':'H','uint32':'I','float32':'f'}[a.dtype.name],int(a.size)]
    def geo(s,g,q=None,**k): # q — шаг сетки координат, м
        P=g['P'];q=q or float(np.abs(P).max()/32000);ix=g['I'].ravel();d=dict(n=len(P),q=q,p=s.put(np.round(P/q).astype(np.int16)),nr=s.put(np.c_[np.round(g['N']*127),np.zeros(len(P))].astype(np.int8)),ix=s.put(ix.astype(np.uint16 if len(P)<65536 else np.uint32)))
        if 'uv' in g: d['uv']=s.put(np.round(np.clip(g['uv'],0,1)*65535).astype(np.uint16))
        if 'T' in g: d['tn']=s.put(np.round(g['T']*127).astype(np.int8))
        if 'W' in g: d['bi']=s.put(g['W'][0].astype(np.uint8));d['bw']=s.put(g['W'][1].astype(np.uint8))
        for a in ('a','b'):
            if a in g: d[a]=s.put(np.round(np.clip(g[a],0,1)*255).astype(np.uint8))
        d.update(k);return d
    def save(s,path):
        h=json.dumps(s.h,ensure_ascii=False,separators=(',',':')).encode();h+=b' '*((4-(len(h)+4)%4)%4);os.makedirs(os.path.dirname(path),exist_ok=True);open(path,'wb').write(struct.pack('<I',len(h))+h+b''.join(s.b));print('записан',os.path.basename(path),os.path.getsize(path)//1024,'КБ')
def quant_w(W,k=4): # строки весов → 4 кости, сумма 255
    idx=np.argsort(-W,axis=1)[:,:k];w=np.take_along_axis(W,idx,1);w/=w.sum(1,keepdims=True);b=np.floor(w*255+.5);b[:,0]+=255-b.sum(1);return idx,b
