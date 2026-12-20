import sys,re,html,subprocess,os
out=sys.argv[1]
for line in sys.argv[2:]:
    name,url=line.split('=',1)
    raw=os.path.join(out,name+'.raw')
    r=subprocess.run(['curl','-sL','--max-time','40','-o',raw,'-w','%{http_code}',url],capture_output=True,text=True)
    try: t=open(raw,encoding='utf-8',errors='replace').read()
    except: t=''
    t=re.sub(r'<(script|style)[^>]*>.*?</\1>',' ',t,flags=re.S|re.I)
    t=re.sub(r'<(br|p|li|h\d|tr|div)[^>]*>','\n',t,flags=re.I)
    t=re.sub(r'<[^>]+>',' ',t); t=html.unescape(t)
    t='\n'.join(re.sub(r'[ \t]+',' ',l).strip() for l in t.split('\n') if l.strip())
    open(os.path.join(out,name+'.txt'),'w',encoding='utf-8').write(t)
    print(r.stdout,name,len(t))
