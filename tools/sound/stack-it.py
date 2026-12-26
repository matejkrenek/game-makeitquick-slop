# Makes sound/theme/stack-it.mp3, the music of the third trailer and the second theme of the game: python tools/sound/stack-it.py   (needs numpy, scipy and ffmpeg)
# 128 beats a minute, 40 bars = 75 s, E minor with another tune than theme.py. Everything is computed here, nothing is recorded, so it belongs to the game.
# It is the script the trailer was made with, its parts follow what was seen there. That is why the instruments are its own and not those of theme.py: another order of random numbers would be another song
import re, subprocess, tempfile
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
OUT, LOUD, RATE = Path(__file__).resolve().parents[2] / 'sound' / 'theme' / 'stack-it.mp3', -16, '128k'   # LUFS, as loud as the other songs
SR=48000; B=60/128; N=int(SR*77); rng=np.random.default_rng(11)
def t(d): return np.arange(int(SR*d))/SR
def filt(x,f,kind,o=2): return sosfilt(butter(o,np.clip(f,20,23000) if np.isscalar(f) else f,kind,fs=SR,output='sos'),x)
def drive(x,k): return np.tanh(x*k)/np.tanh(k)
def add(bus,x,beat,g=1,pan=0):
    i=int(beat*B*SR); 
    if i<0: x=x[-i:]; i=0
    n=min(len(x),N-i)
    if n<=0: return
    bus[0,i:i+n]+=x[:n]*g*min(1,1-pan); bus[1,i:i+n]+=x[:n]*g*min(1,1+pan)
new=lambda: np.zeros((2,N))
def kick(hard=1):
    x=t(.42); f=46+190*np.exp(-x*38)+500*np.exp(-x*220); s=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-x*7.5)
    s+=.35*filt(rng.normal(size=len(x)),2500,'high')*np.exp(-x*300); return drive(s,1+3.2*hard)*np.minimum(1,(.42-x)/.05)
def snare():
    x=t(.35); s=(np.sin(2*np.pi*185*x)+.6*np.sin(2*np.pi*278*x))*np.exp(-x*24); n=filt(filt(rng.normal(size=len(x)),900,'high'),9500,'low')*np.exp(-x*15); return drive(s*.7+n*.8,2.2)
def hat(d): x=t(.25); return filt(rng.normal(size=len(x)),8200,'high',4)*np.exp(-x/d)
def metal(f0):  # a struck piece of steel, like a slide
    x=t(.5); s=sum(np.sin(2*np.pi*f0*r*x+rng.random()*6)*np.exp(-x*(14+9*i)) for i,r in enumerate([1,1.47,2.09,2.56,3.31,4.2])); return drive(s*.5+filt(rng.normal(size=len(x)),3000,'high')*np.exp(-x*160),1.8)
def saw(f,x,det=0): 
    p=np.cumsum(np.broadcast_to(f*(1+det),x.shape))/SR; return 2*(p%1)-1
def sweep_lp(x,fc,res=.6):  # state variable filter whose edge moves
    out=np.empty_like(x); lo=ba=0.; q=1.1-res; g=2*np.sin(np.pi*np.minimum(fc,7800)/SR)
    for i in range(len(x)):
        lo+=g[i]*ba; hi=x[i]-lo-q*ba; ba+=g[i]*hi; out[i]=lo
    return out
def note(m): return 440*2**((m-69)/12)
memo={}
def bass(m,d,bright,growl=1.0):
    k=(m,d,bright,growl)
    if k not in memo:
        x=t(d*B); f=note(m); s=sum(saw(f,x,e) for e in(-.006,0,.007))/3+.5*np.sign(np.sin(2*np.pi*f/2*x)); fc=130+bright*np.exp(-x*9)*(1+.0*x)+bright*.25
        s=sweep_lp(s,fc,.75); s=drive(s*1.3,2+2*growl); memo[k]=s*np.minimum(1,x/.003)*np.minimum(1,(d*B-x)/.012)
    return memo[k]
def pad(ms,beats,lo,hi):
    x=t(beats*B); s=sum(saw(note(m),x,e)*np.sin(2*np.pi*(.11+.03*i)*x+i)**2 for i,(m,e) in enumerate((m,e) for m in ms for e in(-.004,.003))); 
    a=filt(s,lo,'low'); b=filt(s,hi,'low'); k=x/x[-1]; return (a*(1-k)+b*k)/len(ms)
def riser(beats,p=2):
    x=t(beats*B); k=x/x[-1]; n=rng.normal(size=len(x)); s=filt(filt(n,700,'high'),4500,'low')*k**p*.42+saw(110*2**(2*k),x)*k**p*.16+saw(110.9*2**(2*k),x)*k**p*.16; return s
def impact(big=1):
    x=t(3.2); f=34+60*np.exp(-x*9); s=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-x*1.5)+.5*filt(rng.normal(size=len(x)),700,'low')*np.exp(-x*3.4)*3+.25*filt(rng.normal(size=len(x)),3000,'high')*np.exp(-x*6); return drive(s,1.6)*big
def rev(x): return x[::-1]
drums,low,syn,fx=new(),new(),new(),new()
K,S,HH,OH=kick(),snare(),hat(.022),hat(.09); KS=kick(.3)
END=160; ROOT=[28,28,31,26,28,28,24,26]     # E E G D E E C D
TUNE=[(0,12),(.75,15),(1.5,19),(2.25,17),(2.75,15),(3.5,14),(4,12),(4.75,10),(5.5,12),(6.5,7),(7,10)]
def stab(ms,d,bright):
    x=t(d*B); s=sum(saw(note(m),x,e) for m in ms for e in(-.009,.0,.01)); return filt(drive(s/len(ms)*.8,2),bright,'low')*np.exp(-x*3.2)*np.minimum(1,x/.004)
def lead(m,d,bright=5200):
    x=t(d*B); vib=1+.004*np.sin(2*np.pi*5.5*x)*np.minimum(1,x*4); s=sum(saw(note(m)*vib,x,e) for e in(-.008,0,.007))+.6*np.sign(np.sin(2*np.pi*note(m)/2*x)); return filt(drive(s*.35,2.4),bright,'low')*np.minimum(1,x/.006)*np.minimum(1,(d*B-x)/.05)*np.exp(-x*1.1)
def bell(m,d=2.2):
    x=t(d); f=note(m); return sum(np.sin(2*np.pi*f*r*x)*np.exp(-x*k)*g for r,k,g in((1,2.4,1),(2.01,4,.5),(3.02,7,.3),(5.4,14,.2)))
def clap():
    x=t(.3); n=filt(filt(rng.normal(size=len(x)),1100,'high'),7800,'low'); e=np.exp(-x*22); 
    for d in(.012,.024): e+=np.where(x>d,np.exp(-(x-d)*60),0)*.6
    return drive(n*e*.8,2)
C=clap(); KICKS=[]
def k(b,g=1): add(drums,K,b,g); KICKS.append(b)
def bassline(b0,b1,bright,growl,g=.52):
    P=[(0,0,.45),(.75,0,.2),(1,12,.2),(1.5,0,.2),(1.75,0,.2),(2.25,10,.2),(2.5,0,.45),(3.25,7,.2),(3.5,12,.2),(3.75,10,.2)]
    for bar in range(b0//4,-(-b1//4)):
        for o,m,d in P:
            b=bar*4+o
            if b0<=b<b1: add(low,bass(ROOT[bar%8]+12+m,d,bright,growl),b,g)
def theme(b0,b1,g,octave=24,bright=5200):
    for start in range(b0,b1,8):
        for o,m in TUNE:
            if start+o<b1: add(syn,lead(ROOT[(start//4)%8]+octave+m-12,.7,bright),start+o,g,.18*(-1)**int(o*4))
def drums4(b0,b1,full):
    for b in range(b0,b1):
        k(b); 
        if b%2: add(drums,S,b,.55); add(drums,C,b,.4)
        for h in(.25,.5,.75): add(drums,OH if h==.5 else HH,b+h,.2 if h==.5 else .11,.3)
        if full and b%4==3: k(b+.5,.6)
        if full and b%8==7: k(b+.75,.6); add(drums,S,b+.75,.3)
def breaks(b0,b1):   # broken beat, the drums run ahead of the bass
    for bar in range(b0,b1,4):
        for o,g in((0,1),(.5,.7),(1.75,.8),(2.5,1),(3.25,.6)): k(bar+o,g)
        for o,g in((1,.68),(2.25,.24),(3,.68),(3.75,.3)): add(drums,S,bar+o,g); add(drums,C,bar+o,g*.6)
        for i in range(16): add(drums,OH if i%8==6 else HH,bar+i*.25,(.19 if i%8==6 else .07+.06*(i%2==0)),.3*(-1)**i)
def arp(b0,b1,g,bright=6500):
    for i in range((b1-b0)*4):
        b=b0+i*.25; r=ROOT[int(b//4)%8]+48; add(syn,stab([r+[0,7,12,14,15,14,12,7][i%8]],.24,bright),b,g,.6*(-1)**i)
def chord(b0,b1,g,bright=4200):
    for bar in range(b0//4,b1//4):
        r=ROOT[bar%8]+36; third=4 if ROOT[bar%8] in(31,26,24) else 3
        for o in(0,.75,1.5,2.5,3.25): add(syn,stab([r,r+third,r+7,r+12],.5,bright),bar*4+o,g,.25*(-1)**int(o*4))
def roll(b0,b1,step,g0,g1):
    for b in np.arange(b0,b1,step): add(drums,S,b,g0+(g1-g0)*(b-b0)/(b1-b0))
# 0-4: out of nothing, 4-16: it starts to run
add(fx,impact(),0,.9); add(syn,pad([28,40,47],4,200,900),0,.3)
for b in(1,1.375,2,2.375,3,3.25,3.5): add(drums,KS,b,.55)
add(fx,riser(3,2),1,.35)
for b in range(4,16): k(b,.95)
for b in range(4,16): add(drums,OH,b+.5,.16,.2)
for b in range(8,16):
    if b%2: add(drums,C,b,.4)
bassline(4,16,900,1.2,.46); chord(8,16,.07,1800); roll(14,15.5,.25,.2,.5); add(fx,riser(5,2.2),10.7,.4); add(fx,impact(.7),4,.7)
# 16-60: the fights
add(fx,impact(),16,.95); drums4(16,32,True); bassline(16,32,2000,2,.5); theme(16,32,.3); chord(16,32,.09)
add(fx,impact(.8),32,.7); breaks(32,44); bassline(32,44,1300,2.6,.54); arp(32,44,.07,4200); chord(36,44,.12,2600)
roll(42,43.75,.125,.15,.5); add(fx,riser(4),40,.4)
add(fx,impact(),44,.95); drums4(44,60,True); bassline(44,60,2300,2.2,.5); theme(44,60,.32,24,6400); arp(44,60,.08); chord(44,60,.08)
roll(58,59.5,.125,.2,.55); add(fx,riser(3.5),56.5,.4)
# 60-76: clothes, light and bouncing
add(fx,impact(.8),60,.8); 
for b in range(60,76):
    k(b,.85)
    if b%2: add(drums,C,b,.6)
    for h in(.25,.5,.75): add(drums,OH if h==.5 else HH,b+h,.15 if h==.5 else .09,.25)
bassline(60,76,1000,1,.42); theme(60,76,.17,36,3600); add(syn,pad([40,47,52,55],16,500,3000),60,.24)
roll(74,75.5,.25,.2,.45)
# 76-88: the workshop, steel on the beat
add(fx,impact(.8),76,.8); breaks(76,88); bassline(76,88,1200,2,.48)
for b in range(76,88): add(fx,metal([700,1100,850,1400][b%4]),b,.16,.5*(-1)**b); add(fx,metal(2100),b+.5,.05,-.4*(-1)**b)
arp(80,88,.05,3000)
# 88-94 two quick crates, 94-107 the long one: every better colour is a step higher, then nothing
for b in(88,91): add(fx,impact(.8),b,.75); k(b)
for b in range(88,94): add(drums,C,b,.35); add(drums,HH,b+.5,.12)
bassline(88,94,1500,1.5,.42)
add(syn,pad([28,40,47],11,150,2600),94,.34)
for b in np.arange(94,101,1): add(drums,KS,b,.6)
for b in np.arange(97,101,.5): add(drums,KS,b,.4)
for b in np.arange(101,105,.25): add(drums,KS,b,.3+.09*(b-101)); add(drums,HH,b,.05+.02*(b-101),.4*(-1)**int(b*4))
for b,m in((97.08,40),(100.81,43)): add(fx,impact(.6),b,.55); add(syn,stab([m,m+7,m+12],1.6,3200),b,.3)
add(fx,riser(8,2.6),97,.55)
add(fx,impact(1),107,1.15); k(107); add(syn,stab([40,47,52,55,59],4,5200),107,.55)
for i,m in enumerate((76,79,83,88)): add(syn,bell(m),107+i*.25,.12,.4*(-1)**i)
for b in(109,110,111): k(b,.8); add(drums,C,b+.5,.35)
roll(111,112,.125,.2,.45)
# 112-124: medals, a bell for each
add(fx,impact(.7),112,.7); drums4(112,124,False); bassline(112,124,1400,1.2,.44)
for b in range(112,124,2):
    r=ROOT[(b//4)%8]+48
    for i,m in enumerate((0,7,12,16 if ROOT[(b//4)%8] in(31,26,24) else 15)): add(syn,bell(r+m,1.6),b+i*.25,.13,.5*(-1)**i)
chord(112,124,.07,3200); roll(122,123.5,.25,.2,.45); add(fx,riser(3),121,.35)
# 124-140: the maps, wide and slow
add(fx,impact(),124,1)
for b in range(124,140,4):
    k(b); k(b+.75,.5); add(drums,S,b+2,.8); add(drums,C,b+2,.6); k(b+2.75,.6); add(fx,impact(.5),b,.4)
    r=ROOT[(b//4)%8]; add(low,bass(r+12,3.6,900,2),b,.55); add(syn,pad([r+24,r+31,r+36,r+43],4,900,5200),b,.42)
    for i in range(16): add(drums,HH,b+i*.25,.09,.3*(-1)**i)
theme(124,140,.24,36,4600)
roll(136,139.5,.25,.12,.55); add(fx,riser(6,2.2),133.5,.55)
# 140-152: everything at once
add(fx,impact(),140,1); drums4(140,152,True); bassline(140,152,2600,2.4,.5); theme(140,152,.34,24,7000); arp(140,152,.09,7500); chord(140,152,.1,6000)
roll(150,151.5,.125,.2,.6)
# 152: the name
add(fx,impact(1),152,1.2); k(152); add(syn,stab([40,47,52,59],8,4600),152,.55); add(low,bass(40,2.4,1800),152,.6)
add(fx,metal(700),153,.2,-.3); add(fx,metal(1050),153.5,.25,.3); add(syn,pad([40,47,52],7,1600,200),152.5,.22)
for i,(o,m) in enumerate(TUNE[:7]): add(syn,bell(52+m),154+o,.10*(1-i*.08),.3*(-1)**i)
duck=np.ones(N)
for b in KICKS:
    i=int(b*B*SR); n=min(int(.24*SR),N-i); duck[i:i+n]=np.minimum(duck[i:i+n],.25+.75*(np.arange(n)/int(.24*SR))**1.3)
low*=duck; syn*=.4+.6*duck
def hole(a,b,buses):
    i,j=int(a*B*SR),int(b*B*SR); f=int(.012*SR)
    for x in buses: g=np.zeros(j-i); g[:f]=np.linspace(1,0,f); x[:,i:j]*=g
for a,b in((15.5,16),(43.75,44),(59.5,60),(105.1,107),(123.5,124),(139.5,140),(151.5,152)): hole(a,b,[drums,syn,low,fx])
x=t(1.6); ir=np.stack([filt(rng.normal(size=len(x)),5200,'low')*np.exp(-x*4.2) for _ in(0,1)]); ir/=np.sqrt((ir**2).sum(1,keepdims=True))
wet=np.stack([fftconvolve(syn[c]*.5+fx[c]*.5+filt(drums[c],300,'high')*.12,ir[c])[:N] for c in(0,1)])
mix=drums*.85+low*.95+syn*1.5+fx*.85+wet*.45
mix=np.stack([filt(c,30,'high') for c in mix]); mix=np.stack([c-.5*filt(c,85,'low',1)+1.5*filt(c,600,'high',1)+1.0*filt(c,3000,'high',1) for c in mix]); mix=np.tanh(mix*.6)
mix=mix[:,:75*SR]; mix[:,-int(.6*SR):]*=np.linspace(1,0,int(.6*SR))
with tempfile.TemporaryDirectory() as d:
    raw = Path(d) / 'raw.wav'; wavfile.write(raw, SR, (mix * .89).T.astype(np.float32))
    said = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', raw, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, check=True).stderr
    gain = LOUD - float(re.findall(r'I:\s+(-?[\d.]+) LUFS', said)[-1])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f'volume={gain:.2f}dB,alimiter=limit=0.84:level=false:latency=1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', RATE, '-map_metadata', '-1', '-fflags', '+bitexact', OUT], check=True)
print(f'{mix.shape[1] / SR:.0f} s, {gain:+.1f} dB')
