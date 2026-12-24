# Prüft Partiturdateien gegen das amtliche Schema MusicXML 4.0: python3 -I pruefung/schema.py musicxml.xsd datei …
# Das Schema musicxml.xsd liegt nicht im Repo, es kommt von https://github.com/w3c/musicxml (Ordner schema)
import sys,re,tempfile,shutil,atexit;from lxml import etree
Q=sys.argv[1];D=tempfile.mkdtemp(prefix='schema_')+'/'
atexit.register(lambda:shutil.rmtree(D,ignore_errors=True));t=open(Q).read().replace('http://www.musicxml.org/xsd/xml.xsd','x_xml.xsd').replace('http://www.musicxml.org/xsd/xlink.xsd','x_link.xsd')
open(D+'x_xml.xsd','w').write('<?xml version="1.0"?><xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema" targetNamespace="http://www.w3.org/XML/1998/namespace"><xs:attribute name="lang" type="xs:language"/><xs:attribute name="space" type="xs:NCName"/></xs:schema>')
open(D+'x_link.xsd','w').write('<?xml version="1.0"?><xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema" targetNamespace="http://www.w3.org/1999/xlink">'+''.join(f'<xs:attribute name="{a}" type="xs:string"/>' for a in ['href','type','role','title','show','actuate'])+'</xs:schema>')
open(D+'lokal.xsd','w').write(t);S=etree.XMLSchema(etree.parse(D+'lokal.xsd'))
for f in sys.argv[2:]:
    d=etree.parse(f,etree.XMLParser(load_dtd=False,no_network=True));ok=S.validate(d);seen={}
    for e in S.error_log:
        k=re.sub(r"'[^']*'",'…',e.message)[:160];seen.setdefault(k,[0,e.line,e.message[:400]]);seen[k][0]+=1
    print(f.split('/')[-1],'gültig' if ok else 'FEHLER',len(S.error_log));[print('  ',v) for v in list(seen.values())[:12]]
