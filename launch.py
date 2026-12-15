"""Run locally or opt in to a temporary public game server."""
import asyncio,hashlib,os,re,shutil,sys,webbrowser,urllib.request
from pathlib import Path
import server
async def launch():
    job=asyncio.create_task(server.run())
    await asyncio.sleep(.5)
    if job.done():return await job
    port=int(os.environ.get('PORT',8765))
    addr=f'http://127.0.0.1:{port}'
    webbrowser.open(addr)
    if '--share' not in sys.argv:return await job
    exe=shutil.which('cloudflared')
    if not exe:
        candidate=Path.home()/'Downloads'/'Campus-Share'/'cloudflared-windows-amd64.exe'
        if candidate.is_file() and hashlib.sha256(candidate.read_bytes()).hexdigest()=='d0e5ea55d46d0d28e5b55029f5a960b08751594634eb75e43652aeeb0082bcba':
            exe=str(candidate)
    if not exe:
        print('Local only. Install cloudflared on PATH and restart to share.')
        return await job
    print('Opening temporary public access. Anyone with the URL can join. Ctrl+C stops the server.')
    for mode in ['http2','auto']:
        proc=await asyncio.create_subprocess_exec(exe,'tunnel','--protocol',mode,'--url',addr,stdout=asyncio.subprocess.PIPE,stderr=asyncio.subprocess.STDOUT)
        public=None
        def verify(url):
            with urllib.request.urlopen(url+'/world.json',timeout=6) as resp:
                return resp.read()==(server.ROOT/'world.json').read_bytes()
        try:
            async with asyncio.timeout(360):
                while line:=await proc.stdout.readline():
                    msg=line.decode(errors='replace')
                    match=re.search(r'https://[a-z0-9-]+\.trycloudflare\.com\b',msg)
                    if not match:
                        if 'ERR' in msg or 'failed' in msg:print(msg)
                        continue
                    url=match.group()
                    print('Tunnel created, waiting for its address to go live (can take a few minutes):',url,flush=True)
                    for _ in range(60):
                        await asyncio.sleep(5)
                        try:
                            if await asyncio.to_thread(verify,url):break
                        except OSError:pass
                    else:break
                    public=url
                    print('\nCampus data verified. Send this URL to friends:',url,flush=True)
                    break
                else:continue
            if public:
                while await proc.stdout.readline():pass
                await proc.wait()
                print('Tunnel closed.')
                return
        except (TimeoutError,OSError):pass
        finally:
            if proc.returncode is None:proc.terminate()
    print('Public tunnel unavailable. Local game is still running.')
    await job
if __name__=='__main__':
    try:asyncio.run(launch())
    except KeyboardInterrupt:pass

