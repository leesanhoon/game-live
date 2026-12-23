"""Cắt ảnh AI thành webp cho game Tết. Chạy: ~/douyin-vi/.venv/bin/python tools/cut_art.py  (bỏ qua ảnh chưa có)"""
import pathlib
from PIL import Image, ImageDraw, ImageFilter
R = pathlib.Path(__file__).resolve().parent.parent
RAW, OUT = R / 'design' / 'raw', R / 'site' / 'tet' / 'img'
OUT.mkdir(parents=True, exist_ok=True)
SHEETS = {'chars': ['char0', 'char1', 'char2', 'char3'], 'props': ['cake', 'pot', 'lion', 'lixi']}

f = RAW / 'bg.png'
if f.exists():
    im = Image.open(f).convert('RGB'); print('bg', im.size)
    s = max(1080 / im.width, 1920 / im.height); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x, y = (im.width - 1080) // 2, (im.height - 1920) // 2; im = im.crop((x, y, x + 1080, y + 1920))
    # che dấu ở góc phải dưới bằng mảng gạch bên cạnh, rồi kéo sân gạch lên cao để nồi và người ngồi trên sân
    q = im.crop((800, 1760, 940, 1920)).transpose(Image.FLIP_LEFT_RIGHT); mk = Image.new('L', q.size, 0); ImageDraw.Draw(mk).rectangle((14, 14, 140, 160), fill=255)
    im.paste(q, (940, 1760), mk.filter(ImageFilter.GaussianBlur(8)))
    G, UP = 1310, 170; yard = im.crop((0, G, 1080, 1920)).resize((1080, 1920 - G + UP), Image.LANCZOS)
    o = Image.new('RGB', (1080, 1920)); o.paste(im.crop((0, UP, 1080, G)), (0, 0)); o.paste(yard, (0, G - UP)); o.save(OUT / 'bg.webp', quality=84)

def cut(cell):
    cell = cell.convert('RGB'); w, h = cell.size
    m = cell.copy(); key = (255, 0, 255)
    for i in range(0, 41):
        for p in ((i * (w - 1) // 40, 0), (i * (w - 1) // 40, h - 1), (0, i * (h - 1) // 40), (w - 1, i * (h - 1) // 40)):
            if min(m.getpixel(p)) > 228: ImageDraw.floodfill(m, p, key, thresh=42)
    a = Image.new('L', (w, h), 255); a.putdata([0 if q == key else 255 for q in m.getdata()])
    # bỏ mảnh dính mép (vật ở ô bên cạnh lấn sang), giữ mảnh lớn nhất
    lab = a.copy(); parts = []; n = 1; px = lab.load()
    for yy in range(0, h, 3):
        for xx in range(0, w, 3):
            if px[xx, yy] == 255 and n < 250:
                ImageDraw.floodfill(lab, (xx, yy), n); parts.append(n); n += 1
    hist = lab.histogram(); big = max(parts, key=lambda k: hist[k]); keep = set()
    for k in parts:
        bb = lab.point(lambda v, k=k: 255 if v == k else 0).getbbox()
        if k == big or (hist[k] > 60 and bb[0] > 2 and bb[1] > 2 and bb[2] < w - 2 and bb[3] < h - 2): keep.add(k)
    a = lab.point(lambda v: 255 if v in keep else 0).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.7))
    cell.putalpha(a); return cell.crop(a.getbbox())

def unshadow(c, frm):
    # xoá bóng đổ xám trắng nối với nền, chỉ ở phần dưới của vật (frm = từ tỉ lệ chiều cao nào)
    p = c.load(); w, h = c.size; y0 = int(h * frm)
    soft = lambda x, y: p[x, y][3] and min(p[x, y][:3]) > 105 and max(p[x, y][:3]) - min(p[x, y][:3]) < 26
    st = [(x, y) for y in range(y0, h) for x in range(w) if p[x, y][3] < 200]; seen = set(st)
    while st:
        x, y = st.pop(); p[x, y] = (0, 0, 0, 0)
        for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= q[0] < w and y0 <= q[1] < h and q not in seen and soft(*q): seen.add(q); st.append(q)
    a = c.getchannel('A').filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8)); c.putalpha(a); return c.crop(a.getbbox())

def mat(c):
    # bóng trắng dưới chân -> màu chiếu cói
    p = c.load(); w, h = c.size
    for y in range(int(h * .86), h):
        for x in range(w):
            r, g, b, al = p[x, y]
            if al and min(r, g, b) > 120 and max(r, g, b) - min(r, g, b) < 26: p[x, y] = (r * 205 // 255, g * 160 // 255, b * 96 // 255, al)
    return c

for sheet, names in SHEETS.items():
    f = RAW / f'{sheet}.png'
    if not f.exists(): print('chưa có', sheet); continue
    im = Image.open(f).convert('RGB'); im.thumbnail((1400, 1400), Image.LANCZOS); w, h = im.size
    for i, n in enumerate(names):
        c = cut(im.crop((i % 2 * w // 2, i // 2 * h // 2, (i % 2 + 1) * w // 2, (i // 2 + 1) * h // 2)))
        if n.startswith('char'): c = mat(c)
        else: c = unshadow(c, {'cake': .3, 'pot': .66, 'lion': .55, 'lixi': 0}[n])
        if n == 'lion': c = c.transpose(Image.FLIP_LEFT_RIGHT)
        if n in ('cake', 'pot'):
            q = max(c.size); sq = Image.new('RGBA', (q, q)); sq.paste(c, ((q - c.width) // 2, q - c.height if n == 'pot' else (q - c.height) // 2)); c = sq
        c.thumbnail((640, 420), Image.LANCZOS); c.save(OUT / f'{n}.webp', quality=88); print(n, c.size)
sheet = Image.new('RGB', (1400, 700), (30, 40, 70))
for i, n in enumerate(SHEETS['chars'] + SHEETS['props']):
    if (OUT / f'{n}.webp').exists():
        c = Image.open(OUT / f'{n}.webp').convert('RGBA'); c.thumbnail((330, 330)); sheet.paste(c, (i % 4 * 350 + 10, i // 4 * 350 + 10), c)
sheet.save(R / 'design' / 'contact.jpg')
