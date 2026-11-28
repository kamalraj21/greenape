import numpy as np
from PIL import Image
from scipy import ndimage
def cut(src, dst, width, flip=False):
    im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(np.float32)
    mn, mx = a.min(axis=2), a.max(axis=2); sat = mx - mn
    cand = (mn > 228) & (sat < 26)
    lab, n = ndimage.label(cand)
    H, W = mn.shape
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(border))
    # enclosed regions that look like flat paper white (wheel gaps, between arm and body, chain loops)
    idx = np.arange(1, n + 1)
    area = ndimage.sum(np.ones_like(mn), lab, idx)
    mean = ndimage.mean(mn, lab, idx); std = ndimage.standard_deviation(mn, lab, idx); msat = ndimage.mean(sat, lab, idx)
    flat = [i for i, ar, m, s_, ms in zip(idx, area, mean, std, msat) if i not in border and ar >= 25 and m > 244 and s_ < 6 and ms < 10]
    bg |= np.isin(lab, flat)
    # soft alpha + colour decontamination in a band around the background
    dist = ndimage.distance_transform_edt(~bg)
    alpha = np.ones_like(mn)
    alpha[bg] = 0
    band = (~bg) & (dist <= 3.5)
    whiteish = np.clip((255 - mn) / 110.0, 0, 1)
    alpha[band] = np.minimum(1, np.maximum(whiteish[band], np.clip((dist[band] - 0.5) / 3, 0, 1) * (sat[band] > 40)))
    alpha[band & (mn > 235) & (sat < 30)] = 0
    a2 = a.copy(); al = np.maximum(alpha, 1e-3)[..., None]
    dec = (a - 255 * (1 - al)) / al
    m3 = band[..., None]; a2 = np.where(m3, np.clip(dec, 0, 255), a)
    out = np.dstack([a2, alpha * 255]).astype(np.uint8)
    img = Image.fromarray(out, 'RGBA')
    bb = Image.fromarray((alpha > 0.08).astype(np.uint8) * 255).getbbox(); img = img.crop(bb)
    h = round(img.height * width / img.width); img = img.resize((width, h), Image.LANCZOS)
    if flip: img = img.transpose(Image.FLIP_LEFT_RIGHT)
    img.save(dst, quality=90, method=6); return img.size, len(flat)
for n, w, fl in [('hero_ride', 520, 0), ('hero_punch', 560, 0), ('hero_wheelie', 520, 0), ('hero_air', 560, 0), ('rat', 520, 0), ('boar', 520, 0), ('taxi', 620, 0), ('cop', 640, 1)]:
    print(n, cut(f'raw/{n}.png', f'web/{n}.webp', w, fl))
