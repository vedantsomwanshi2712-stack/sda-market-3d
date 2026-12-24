"""Reads Microsoft Rocketbox people and movements (MIT) and hands them over in this project's own terms. Used by crowd.py and hero.py.

Space: x to the person's left, y up, z forward, in metres. Every joint's resting turn counts as zero, so a turn is always "compared with the modelling pose".
Needs bpy (Blender as a Python package), numpy, scipy and Pillow. The inputs are downloads and are only read as data.
"""
import glob
import os

import bpy
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

BODY = {'pelvis': 'Pelvis', 'spine_01': 'Spine', 'spine_02': 'Spine1', 'spine_03': 'Spine2', 'neck_01': 'Neck', 'head': 'Head'}
LIMB = {'clavicle': 'Clavicle', 'upperarm': 'UpperArm', 'lowerarm': 'Forearm', 'hand': 'Hand', 'thigh': 'Thigh', 'calf': 'Calf', 'foot': 'Foot', 'ball': 'Toe0'}
FINGER = ('thumb', 'index', 'middle', 'ring', 'pinky')
PARENT = {'spine_01': 'pelvis', 'spine_02': 'spine_01', 'spine_03': 'spine_02', 'neck_01': 'spine_03', 'head': 'neck_01'}
NAME = {k: f'Bip01 {v}' for k, v in BODY.items()}
for s in 'lr':
    S = s.upper()
    for k, v in LIMB.items():
        NAME[f'{k}_{s}'] = f'Bip01 {S} {v}'
    for a, b in (('clavicle', 'spine_03'), ('upperarm', f'clavicle_{s}'), ('lowerarm', f'upperarm_{s}'), ('hand', f'lowerarm_{s}'), ('thigh', 'pelvis'), ('calf', f'thigh_{s}'), ('foot', f'calf_{s}'), ('ball', f'foot_{s}')):
        PARENT[f'{a}_{s}'] = b
    for i, f in enumerate(FINGER):
        for n in (1, 2, 3):
            NAME[f'{f}_0{n}_{s}'] = f'Bip01 {S} Finger{i}{"" if n == 1 else n - 1}'
            PARENT[f'{f}_0{n}_{s}'] = f'hand_{s}' if n == 1 else f'{f}_0{n - 1}_{s}'
BONES, todo = [], ['pelvis']
while todo:
    b = todo.pop(0)
    BONES.append(b)
    todo += [k for k in NAME if PARENT.get(k) == b]
JOINTS = [b for b in BONES if b.split('_')[0] not in FINGER]
ONE = np.array([0, 0, 0, 1.])
TURN = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0.]])      # Blender's z-up into y-up


# ---------- turns ----------
def quat_mul(a, b):
    ax, ay, az, aw = np.moveaxis(np.asarray(a), -1, 0)
    bx, by, bz, bw = np.moveaxis(np.asarray(b), -1, 0)
    return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)


def quat_inv(q):
    return q * np.array([-1, -1, -1, 1])


def quat_rot(q, v):
    u, w = q[..., :3], q[..., 3:]
    t = 2 * np.cross(u, v)
    return v + w * t + np.cross(u, t)


def axis_quat(axis, angle):
    axis = np.array(axis, float) / np.linalg.norm(axis)
    return np.append(axis * np.sin(angle / 2), np.cos(angle / 2))


def mat_quat(m):
    m = np.asarray(m)[:3, :3]
    m = m / np.linalg.norm(m, axis=0)
    k = np.array([[m[0, 0] - m[1, 1] - m[2, 2], 0, 0, 0], [m[0, 1] + m[1, 0], m[1, 1] - m[0, 0] - m[2, 2], 0, 0],
                  [m[0, 2] + m[2, 0], m[1, 2] + m[2, 1], m[2, 2] - m[0, 0] - m[1, 1], 0], [m[2, 1] - m[1, 2], m[0, 2] - m[2, 0], m[1, 0] - m[0, 1], np.trace(m)]]) / 3
    return np.linalg.eigh(k)[1][:, -1]


def steady(q):
    """Keeps a run of turns on one side, so that blending between neighbours takes the short way."""
    for k in range(1, len(q)):
        if q[k] @ q[k - 1] < 0:
            q[k] *= -1
    return q


def relax(q, amount):
    q = q * np.where(q[..., 3:] < 0, -1, 1) * (1 - amount) + ONE * amount
    return q / np.linalg.norm(q, axis=-1, keepdims=True)


# ---------- files ----------
class Rocketbox:
    def __init__(self, folder):
        self.folder, self.clips, self.bodies = folder, {}, {}

    def _open(self, path):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.fbx(filepath=path)
        return bpy.data.objects['Bip01']

    @staticmethod
    def _rest(arm):
        turn, at = {}, {}
        for ours, theirs in NAME.items():
            m = np.array(arm.matrix_world @ arm.data.bones[theirs].matrix_local)
            turn[ours], at[ours] = mat_quat(TURN @ m[:3, :3]), TURN @ m[:3, 3]
        return turn, at

    def body(self, name):
        """Points, faces with texture coordinates and picture name, joint weights, and the resting joints."""
        if name in self.bodies:
            return self.bodies[name]
        d = glob.glob(f'{self.folder}/Assets/Avatars/*/{name}')[0]
        arm = self._open(f'{d}/Export/{name}.fbx')
        turn, at = self._rest(arm)
        o = next(o for o in bpy.data.objects if o.type == 'MESH' and 'hipoly' in o.name)
        m, me = np.array(o.matrix_world), o.data
        pts = np.array([v.co[:] for v in me.vertices]) @ m[:3, :3].T + m[:3, 3]
        pts = pts @ TURN.T
        back = {v: k for k, v in NAME.items()}

        def ours(group):      # the many small face joints all follow the head
            return back.get(group, 'head')
        into = [BONES.index(ours(g.name)) for g in o.vertex_groups]
        w = np.zeros((len(pts), len(BONES)))
        for i, v in enumerate(me.vertices):
            for g in v.groups:
                w[i, into[g.group]] += g.weight
        w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
        uv = me.uv_layers[0].data
        kinds = [mat.name.rsplit('_', 1)[-1] for mat in me.materials]
        faces = [(kinds[p.material_index], [(me.loops[k].vertex_index, tuple(uv[k].uv)) for k in p.loop_indices]) for p in me.polygons]
        pics = {}
        for f in glob.glob(f'{d}/Textures/*_color.tga') + glob.glob(f'{d}/Textures/*_normal.tga') + glob.glob(f'{d}/Textures/*_specular.tga'):
            pics['_'.join(os.path.basename(f)[:-4].split('_')[-2:])] = f
        eyes = [TURN @ np.array(arm.matrix_world @ arm.data.bones[f'Bip01 {s}Eye'].matrix_local)[:3, 3] for s in 'LR']
        self.bodies[name] = dict(eyes=eyes, pts=pts, w=w, faces=faces, turn=turn, at=at, pics=pics)
        return self.bodies[name]

    def clip(self, name, fps=30):
        """World turns (compared with the modelling pose of this same skeleton) and the hip path, one entry per film frame; plus the resting hip height."""
        if name in self.clips:
            return self.clips[name]
        arm = self._open(glob.glob(f'{self.folder}/Assets/Animations/*/{name}.max.fbx')[0])
        act = arm.animation_data.action
        a, b = (int(round(x)) for x in act.frame_range)
        turn, path = {k: [] for k in BONES}, []
        for fr in range(a, b + 1):
            bpy.context.scene.frame_set(fr)
            for ours, theirs in NAME.items():
                m = np.array(arm.matrix_world @ arm.pose.bones[theirs].matrix)
                turn[ours].append(mat_quat(TURN @ m[:3, :3]))
                if ours == 'pelvis':
                    path.append(TURN @ m[:3, 3])
        self.clips[name] = ({k: steady(np.array(v)) for k, v in turn.items()}, np.array(path))
        return self.clips[name]


class Person:
    """One Rocketbox body, possibly wearing another's head, scaled to a height."""
    def __init__(self, box, body, head=None, height=None):
        b = box.body(body)
        pts, w, faces, self.at, self.turn = b['pts'].copy(), b['w'], [(k, f) for k, f in b['faces']], dict(b['at']), b['turn']
        self.pics, eyes = {k: v for k, v in b['pics'].items()}, b['eyes']
        if head and head != body:
            h = box.body(head)
            faces = [(k, f) for k, f in faces if k == 'body']
            n, move = len(pts), self.at['neck_01'] - h['at']['neck_01']
            pts, w = np.concatenate([pts, h['pts'] + move]), np.concatenate([w, h['w']])
            faces += [(k, [(i + n, t) for i, t in f]) for k, f in h['faces'] if k != 'body']
            eyes = [e + move for e in h['eyes']]
            for j in ('neck_01', 'head'):
                self.at[j] = h['at'][j] + move
            for k, v in h['pics'].items():
                if not k.startswith('body'):
                    self.pics[k] = v
        used = sorted({i for _, f in faces for i, _ in f})
        new = np.full(len(pts), -1)
        new[used] = np.arange(len(used))
        pts, w = pts[used], w[used]
        faces = [(k, [(int(new[i]), t) for i, t in f]) for k, f in faces]
        floor = pts[:, 1].min()
        k = (height / np.ptp(pts[:, 1])) if height else 1
        self.pts, self.w, self.faces, self.scale = (pts - [0, floor, 0]) * k, w, faces, k
        self.eyes = [(e - [0, floor, 0]) * k for e in eyes]
        self.head = {j: (p - [0, floor, 0]) * k for j, p in self.at.items()}
        self.bones, self.rig = BONES, {j: {'parent': PARENT.get(j)} for j in BONES}
        self.base, self.groups, self.weights = self.pts, {'body': list(range(len(self.pts)))}, w

    def only(self, bone, n=1):
        w = np.zeros((n, len(BONES)))
        w[:, BONES.index(bone)] = 1
        return w

    def perform(self, box, name, frames, start=0.0):
        """This body doing a clip: local turns and hip path, `frames` + 1 entries, the last the same as the first."""
        turn, path = box.clip(name)
        n = len(path) - 1
        t = (np.linspace(0, 1, frames + 1) + start) % 1 * n
        i, f = np.floor(t).astype(int), (t % 1)[:, None]
        j = np.minimum(i + 1, n)

        def at(v):
            return v[i] * (1 - f) + v[j] * f
        world = {b: quat_mul((lambda q: q / np.linalg.norm(q, axis=1, keepdims=True))(at(turn[b])), quat_inv(self.turn[b])) for b in BONES}
        local = {b: steady(quat_mul(quat_inv(world[PARENT[b]]), world[b]) if b != 'pelvis' else world[b].copy()) for b in BONES}
        size = self.head['pelvis'][1] / 0.90
        return local, at(path) * size

    def solve(self, local, path):
        """Joint positions and world turns from local turns."""
        pos, rot = {'pelvis': path}, {'pelvis': local['pelvis']}
        for b in BONES[1:]:
            p = PARENT[b]
            pos[b] = pos[p] + quat_rot(rot[p], np.broadcast_to(self.head[b] - self.head[p], pos[p].shape))
            rot[b] = quat_mul(rot[p], local[b])
        return pos, rot

    def reach(self, local, path, limb, side, goal, pole, end=None):
        """Bends an arm or leg so its hand or ankle is at `goal`, elbow or knee towards `pole`. `end` sets the world turn of the hand or foot."""
        top, mid, tip = (f'{n}_{side}' for n in (('upperarm', 'lowerarm', 'hand') if limb == 'arm' else ('thigh', 'calf', 'foot')))
        pos, rot = self.solve(local, path)
        a, goal = pos[top], np.broadcast_to(goal, pos[top].shape)
        r1, r2 = self.head[mid] - self.head[top], self.head[tip] - self.head[mid]
        l1, l2 = np.linalg.norm(r1), np.linalg.norm(r2)
        d = goal - a
        far = np.clip(np.linalg.norm(d, axis=-1, keepdims=True), 0.1, (l1 + l2) * 0.999)
        u = d / np.linalg.norm(d, axis=-1, keepdims=True)
        v = np.broadcast_to(np.array(pole, float), u.shape)
        v = v - (v * u).sum(-1, keepdims=True) * u
        v = v / np.linalg.norm(v, axis=-1, keepdims=True)
        cos = (l1 * l1 + far * far - l2 * l2) / (2 * l1 * far)
        knee, tip_at = a + u * l1 * cos + v * l1 * np.sqrt(np.clip(1 - cos * cos, 0, 1)), a + u * far

        def aim(rest_dir, to, hinge_rest, hinge):
            def frame(x, y):
                x = x / np.linalg.norm(x, axis=-1, keepdims=True)
                y = y - (y * x).sum(-1, keepdims=True) * x
                y = y / np.linalg.norm(y, axis=-1, keepdims=True)
                return np.stack([x, y, np.cross(x, y)], -1)
            m = frame(to, hinge) @ np.swapaxes(frame(rest_dir[None], hinge_rest[None]), -1, -2)
            return np.array([mat_quat(k) for k in m])
        hinge = np.cross(u, v)
        # The way the joint bends at rest: knees forward, elbows back.
        bend = np.cross(r1 + r2, np.array([0, 0, 1.0 if limb == 'leg' else -1.0]))
        w1, w2 = aim(r1, knee - a, bend, hinge), aim(r2, tip_at - knee, bend, hinge)
        local[top] = quat_mul(quat_inv(rot[PARENT[top]]), w1)
        local[mid] = quat_mul(quat_inv(w1), w2)
        if end is not None:
            local[tip] = quat_mul(quat_inv(w2), np.broadcast_to(end, w2.shape))


# ---------- pictures ----------
def lum(a):
    return a[..., :3] @ np.array([0.3, 0.59, 0.11])


def chroma(a):
    """Colour without its brightness: red and blue shares."""
    s = a[..., :3].sum(-1, keepdims=True) + 24
    return a[..., [0, 2]] / s


def skin_mask(a, like, loose=0.055):
    """How much each pixel looks like the skin colour `like`, 0 to 1."""
    d = np.linalg.norm(chroma(a) - chroma(np.asarray(like, float)[None])[0], axis=-1)
    m = np.clip((loose - d) / (loose * 0.45), 0, 1) * np.clip((lum(a) - 34) / 26, 0, 1)
    return ndimage.gaussian_filter(ndimage.median_filter(m, 5), 1.0)


def tone(a, mask, mean, target, keep=0.92):
    """Moves skin from its own mean colour to a target, keeping pores, blush and shadows."""
    k = np.clip(a / np.maximum(np.asarray(mean, float), 1), 0.02, 3) ** keep
    return a * (1 - mask[..., None]) + np.asarray(target, float) * k * mask[..., None]


def fill_gaps(rgb, good):
    near = ndimage.distance_transform_edt(~good, return_distances=False, return_indices=True)
    return rgb[near[0], near[1]]


def drawn(faces, size):
    """Which pixels of a picture the faces use."""
    im = Image.new('L', (size, size))
    d = ImageDraw.Draw(im)
    for f in faces:
        d.polygon([(u % 1.0001 * size, (1 - v % 1.0001) * size) for _, (u, v) in f], fill=255, outline=255)
    return np.asarray(im) > 0


def soft(mask, r):
    return np.asarray(Image.fromarray((mask * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)), float) / 255
