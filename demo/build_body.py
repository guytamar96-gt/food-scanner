"""Builds body.js (one continuous, rigged male body) from MakeHuman's CC0 data.
usage: python build_body.py <ara3d-data assets dir> <out body.js>
The data is the npm package ara3d-data (1.4.0), a repackaging of MakeHuman's CC0 assets."""
import sys, gzip, json, base64
import numpy as np
A, OUT = sys.argv[1], sys.argv[2]
DT = dict(Uint32Array='<u4', Uint8Array='u1', Float32Array='<f4', Uint16Array='<u2', Int16Array='<i2')
def pack(p):
    b = gzip.open(p).read(); n = int.from_bytes(b[4:8], 'little'); h = json.loads(b[8:8+n]); d = b[8+n:]
    return h['meta'], {a['name']: np.frombuffer(d, DT[a['type']], a['length'], a['offset']) for a in h['arrays']}
bm, b = pack(A + '/base.pack'); tm, t = pack(A + '/targets.pack')
V = b['positions'].reshape(-1, 3).astype(float).copy()
def add(name, w):
    o, n, s = tm['targets'][name]; i = np.cumsum(t['idx'][o:o+n].astype(np.int64)) & 65535   # difference-coded, like the values
    assert i.max() < len(V) and len(set(i)) == n
    for k, c in enumerate('xyz'):
        d = np.cumsum((t[c+'lo'][o:o+n].astype(np.int64) | (t[c+'hi'][o:o+n].astype(np.int64) << 8))) & 65535
        V[i, k] += w * s * np.where(d > 32767, d - 65536, d)
M = 'macrodetails/'
m = 0.72   # 0 = average build, 1 = maximum muscle
add(M+'caucasian-male-young', 1)
add(M+'universal-male-young-maxmuscle-averageweight', m)
add(M+'proportions/male-young-maxmuscle-averageweight-idealproportions', .7*m)
add(M+'proportions/male-young-averagemuscle-averageweight-idealproportions', .7*(1-m))
add('stomach/stomach-tone-incr', .7)
add('torso/torso-vshape-incr', .25)

J = {k: V[v].mean(0) for k, v in bm['joints'].items()}
bones = bm['bones']; bi = {x['name']: i for i, x in enumerate(bones)}
par = {x['name']: x['parent'] for x in bones}
head = lambda n: J[next(x for x in bones if x['name'] == n)['head']]
NV = len(V); W = np.zeros((NV, len(bones)))
for v in range(NV):
    s, e = b['wOff'][v], b['wOff'][v+1]
    np.add.at(W[v], b['wBone'][s:e], b['wVal'][s:e])
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)

# --- close the hands into a grip, baked into the rest shape
def rot(ax, a):
    ax = ax/np.linalg.norm(ax); K = np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]])
    return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
G = {x['name']: np.eye(4) for x in bones}
def T4(R, c): m4 = np.eye(4); m4[:3,:3] = R; m4[:3,3] = c - R@c; return m4
AX = {}
for S in 'LR':
    wr = head('wrist.'+S); k2 = head('finger2-1.'+S); k5 = head('finger5-1.'+S); mid = head('finger3-1.'+S)
    along = mid-wr; across = k5-k2
    palm = np.cross(along, across); palm /= np.linalg.norm(palm)
    # the palm side is the one the finger tips already lean to
    tip = J['finger3-3.%s____tail' % S]; 
    if np.dot(tip-mid - along*np.dot(tip-mid, along)/np.dot(along, along), palm) < 0: palm = -palm
    ax = np.cross(along, palm)
    AX[S] = (across/np.linalg.norm(across)).tolist()   # index finger -> little finger, the line a handle runs along
    for f in range(2, 6):
        for j, a in ((1, 1.15), (2, 1.45), (3, .8)):
            n = f'finger{f}-{j}.{S}'; p = G[f'finger{f}-{j-1}.{S}'] if j > 1 else np.eye(4)
            G[n] = p @ T4(rot(ax, a), head(n))
    n = 'finger1-1.'+S; G[n] = T4(rot(ax, .45), head(n))
    for j, a in ((2, .45), (3, .5)):
        n = f'finger1-{j}.{S}'; G[n] = G[f'finger1-{j-1}.{S}'] @ T4(rot(ax, a), head(n))
Vh = np.c_[V, np.ones(NV)]
V2 = np.zeros((NV, 3))
for n, i in bi.items():
    w = W[:, i]; k = w > 0
    if k.any(): V2[k] += w[k, None] * (Vh[k] @ G[n].T)[:, :3]
V2[W.sum(1) == 0] = V[W.sum(1) == 0]

# --- small skeleton
KEEP = {'root': 'pelvis', 'spine04': 'spine', 'spine03': 'spine', 'spine02': 'chest', 'spine01': 'chest', 'neck01': 'neck', 'neck02': 'neck', 'neck03': 'neck', 'head': 'head', 'spine05': 'pelvis'}
for S in 'LR':
    for a, c in (('clavicle','clav'),('shoulder01','clav'),('upperarm01','arm'),('upperarm02','arm'),('lowerarm01','fore'),('lowerarm02','fore'),('wrist','hand'),
                 ('pelvis','pelvis'),('upperleg01','thigh'),('upperleg02','thigh'),('lowerleg01','shin'),('lowerleg02','shin'),('foot','foot')):
        KEEP[f'{a}.{S}'] = c if c == 'pelvis' else c+S
RIG = [('pelvis',None,'spine05'),('spine','pelvis','spine04'),('chest','spine','spine02'),('neck','chest','neck01'),('head','neck','head')]
for S in 'LR':
    RIG += [('clav'+S,'chest','clavicle.'+S),('arm'+S,'clav'+S,'upperarm01.'+S),('fore'+S,'arm'+S,'lowerarm01.'+S),('hand'+S,'fore'+S,'wrist.'+S),
            ('thigh'+S,'pelvis','upperleg01.'+S),('shin'+S,'thigh'+S,'lowerleg01.'+S),('foot'+S,'shin'+S,'foot.'+S)]
ri = {r[0]: i for i, r in enumerate(RIG)}
W2 = np.zeros((NV, len(RIG)))
for n, i in bi.items():
    k = n
    while k not in KEEP: k = par[k]
    W2[:, ri[KEEP[k]]] += W[:, i]

# --- body faces only (the source also carries helper shapes for clothes)
F = b['faceVerts'].reshape(-1, 4)
F = F[(F < 13380).all(1)]
used = np.unique(F); remap = -np.ones(NV, int); remap[used] = np.arange(len(used))
F = remap[F]; P = V2[used]; W2 = W2[used]
tri = np.concatenate([F[:, [0,1,2]], F[:, [0,2,3]][F[:,2] != F[:,3]]])
ground = P[:, 1].min(); S_ = .1
P = (P - [0, ground, 0]) * S_
jp = {r[0]: ((head(r[2]) - [0, ground, 0]) * S_) for r in RIG}
order = np.argsort(-W2, 1)[:, :4]; wv = np.take_along_axis(W2, order, 1); wv /= wv.sum(1, keepdims=True)
wq = np.round(wv*255).astype(int); wq[:, 0] += 255 - wq.sum(1)
lo, hi = P.min(0), P.max(0)
pq = np.round((P-lo)/(hi-lo)*65535).astype('<u2')
e64 = lambda a: base64.b64encode(a.tobytes()).decode()
grip = {S: ((V2[[i for i in range(13380) if W[i, bi['finger3-1.'+S]]+W[i, bi['finger3-2.'+S]] > .5]].mean(0) - [0,ground,0])*S_).tolist() for S in 'LR'}
eyes = {S: ((head('eye.'+S)-[0,ground,0])*S_).tolist() for S in 'LR'}
D = dict(n=len(P), lo=lo.tolist(), hi=hi.tolist(), rig=[[r[0], r[1], [round(float(x),5) for x in jp[r[0]]]] for r in RIG], grip=grip, axis=AX, eyes=eyes,
         pos=e64(pq), idx=e64(tri.astype('<u2')), si=e64(order.astype('u1')), sw=e64(wq.astype('u1')))
open(OUT, 'w').write('// Body shape: MakeHuman base mesh and rig (CC0 public domain), shaped and simplified by build_body.py\nwindow.BODY = ' + json.dumps(D) + ';\n')
print(len(P), len(tri), 'height', hi[1], {k: np.round(v,3).tolist() for k, v in jp.items()}, grip, eyes)
