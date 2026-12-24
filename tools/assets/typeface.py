"""Turns the sign fonts into outlines that can be built as solid letters. Needs: pip install fonttools brotli"""
import json
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import decomposeQuadraticSegment
from fontTools.pens.recordingPen import DecomposingRecordingPen
import os
D=os.path.join(os.path.dirname(__file__),'..','..','src','assets','fonts','')
N=os.path.join(D,'..','..','..','node_modules','@fontsource','')
#: Each font: its file, the name to save it under, and which letters to keep (all of them if left out).
for src,name,keep in ((D+'arimo-latin-700-normal','arimo-bold',None),(D+'cinzel-latin-700-normal','cinzel-bold','CARELIN'),(N+'comfortaa/files/comfortaa-latin-500-normal','rounded-letters',"amy's®"),(N+'league-spartan/files/league-spartan-latin-800-normal','league-spartan',"COTAFE"),
    (N+'bebas-neue/files/bebas-neue-latin-400-normal','bebas',None),(N+'poppins/files/poppins-latin-700-normal','poppins',None),(N+'jost/files/jost-latin-400-normal','jost',None),(N+'damion/files/damion-latin-400-normal','damion',"Café &Bar")):
    f=TTFont(src+'.woff2');gs=f.getGlyphSet();cm=f.getBestCmap();up=f['head'].unitsPerEm;G={}
    for c in (map(ord,keep) if keep else range(32,127)):
        if c not in cm: continue
        p=DecomposingRecordingPen(gs);gs[cm[c]].draw(p);o=[]
        for op,a in p.value:
            if op=='moveTo':o+=['m',*a[0]]
            elif op=='lineTo':o+=['l',*a[0]]
            elif op=='qCurveTo':
                for ctl,end in decomposeQuadraticSegment(a):o+=['q',*end,*ctl]
            elif op=='curveTo':o+=['b',*a[2],*a[0],*a[1]]
        G[chr(c)]={'ha':f['hmtx'][cm[c]][0],'x_min':0,'x_max':0,'o':' '.join(str(round(v)) if not isinstance(v,str) else v for v in o)}
    json.dump({'glyphs':G,'familyName':name,'ascender':f['hhea'].ascent,'descender':f['hhea'].descent,'underlinePosition':-100,'underlineThickness':50,'boundingBox':{'xMin':0,'xMax':up,'yMin':f['hhea'].descent,'yMax':f['hhea'].ascent},'resolution':up,'original_font_information':{}},open(D+name+'.typeface.json','w'),separators=(',',':'))
