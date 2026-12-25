from PIL import Image, ImageDraw
import os
os.makedirs('/workspace/kiln-site/icons', exist_ok=True)

def icon(size, rounded=True, path=None):
    S = 4  # supersample
    N = size * S
    img = Image.new('RGBA', (N, N), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    bg = (0xC4, 0x57, 0x35, 255)
    if rounded:
        d.rounded_rectangle([0, 0, N - 1, N - 1], radius=int(N * 14 / 64), fill=bg)
    else:
        d.rectangle([0, 0, N, N], fill=bg)
    # brand mark in 64-unit space: arch M18 46 V31 c0-7.7 6.3-14 14-14 s14 6.3 14 14 v15 H18, stroke 4.5, circle (32,35) r4.5
    k = N / 64.0
    iv = (0xFA, 0xF6, 0xEE, 255)
    w = 4.5 * k
    # stroke drawn as filled shapes: outer arch minus inner arch, plus legs
    def arch_poly(inset):
        import math
        pts = []
        R = 14 - inset
        cx, cy = 32, 31
        # left leg outer
        pts.append((18 + inset, 46 - inset))
        pts.append((18 + inset, 31))
        for i in range(0, 91):
            a = math.pi + (math.pi / 2) * (i / 90)
            pts.append((cx + R * math.cos(a), cy + R * math.sin(a)))
        for i in range(0, 91):
            a = -math.pi / 2 + (math.pi / 2) * (i / 90)
            pts.append((cx + R * math.cos(a), cy + R * math.sin(a)))
        pts.append((46 - inset, 31))
        pts.append((46 - inset, 46 - inset))
        return [(x * k, y * k) for x, y in pts]
    mask = Image.new('L', (N, N), 0)
    md = ImageDraw.Draw(mask)
    md.polygon(arch_poly(-2.25), fill=255)
    md.polygon(arch_poly(2.25), fill=0)
    # close the bottom with a stroke line from 18 to 46 at y=46
    md.rectangle([(18 - 2.25) * k, (46 - 2.25) * k, (46 + 2.25) * k, (46 + 2.25) * k], fill=255)
    # but bottom stroke should not fill interior above it; interior already 0 except stroke band. OK.
    img.paste(Image.new('RGBA', (N, N), iv), (0, 0), mask)
    r = 4.5 * k
    d.ellipse([32 * k - r, 35 * k - r, 32 * k + r, 35 * k + r], fill=iv)
    img = img.resize((size, size), Image.LANCZOS)
    img.save(path)

icon(192, True, '/workspace/kiln-site/icons/icon-192.png')
icon(512, True, '/workspace/kiln-site/icons/icon-512.png')
icon(180, False, '/workspace/kiln-site/icons/apple-touch-icon.png')
print('done')
