"""레트로ON 앱 아이콘 — 딥 차콜 카메라 바디 + 크림 레트로 카메라 + 앰버 렌즈."""
from PIL import Image, ImageDraw, ImageFilter
import os

S = 1024
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'icons')
os.makedirs(OUT, exist_ok=True)

BG = (16, 16, 18, 255)          # #101012
BG_HI = (46, 36, 30, 255)       # warm top glow
CREAM = (244, 239, 230, 255)    # #F4EFE6
CREAM_DIM = (214, 206, 192, 255)
AMBER = (255, 122, 47, 255)     # #FF7A2F
AMBER_HI = (255, 170, 104, 255)
DARK = (20, 20, 23, 255)
DARK2 = (38, 38, 44, 255)


def base(size=S, maskable=False, rounded=True):
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if maskable or not rounded:
        d.rectangle([0, 0, size, size], fill=BG)
    else:
        d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 0.223), fill=BG)

    # 은은한 웜 글로우 (왼쪽 위)
    glow = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for r in range(int(size * 0.72), 0, -max(1, int(size * 0.012))):
        t = 1 - r / (size * 0.72)
        a = int(120 * t * t)
        gd.ellipse([size * 0.36 - r, size * 0.28 - r, size * 0.36 + r, size * 0.28 + r],
                   fill=(BG_HI[0], BG_HI[1], BG_HI[2], a))
    mask = Image.new('L', (size, size), 0)
    md = ImageDraw.Draw(mask)
    if maskable or not rounded:
        md.rectangle([0, 0, size, size], fill=255)
    else:
        md.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 0.223), fill=255)
    img = Image.alpha_composite(img, Image.composite(glow, Image.new('RGBA', (size, size), (0, 0, 0, 0)), mask))
    return img


def rr(d, box, radius, fill):
    d.rounded_rectangle(box, radius=radius, fill=fill)


def draw_icon(size=1024, maskable=False, rounded=True):
    img = base(size, maskable, rounded)
    k = (0.78 if maskable else 1.0) * (size / S)
    cx = cy = size / 2

    def P(x, y):
        """1024 좌표계를 중앙 기준으로 확대/축소."""
        return (cx + (x - 512) * k, cy + (y - 512) * k)

    def B(x0, y0, x1, y1):
        a = P(x0, y0)
        b = P(x1, y1)
        return [a[0], a[1], b[0], b[1]]

    d = ImageDraw.Draw(img)

    # 카메라 그림자
    sh = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.rounded_rectangle(B(190, 720, 834, 830), radius=int(70 * k), fill=(0, 0, 0, 150))
    sh = sh.filter(ImageFilter.GaussianBlur(int(26 * k)))
    img = Image.alpha_composite(img, sh)
    d = ImageDraw.Draw(img)

    # 뷰파인더 험프 (왼쪽 위)
    rr(d, B(206, 268, 436, 400), int(42 * k), CREAM)
    rr(d, B(240, 300, 336, 356), int(16 * k), DARK)
    # 작은 표시등
    r = int(14 * k)
    px, py = P(372, 328)
    d.ellipse([px - r, py - r, px + r, py + r], fill=AMBER)

    # 셔터 버튼 (오른쪽 위)
    rr(d, B(672, 268, 800, 360), int(34 * k), AMBER)
    rr(d, B(700, 286, 772, 322), int(16 * k), AMBER_HI)

    # 카메라 바디 (크림)
    rr(d, B(168, 326, 856, 782), int(66 * k), CREAM)
    # 아래쪽 어두운 립
    rr(d, B(168, 716, 856, 782), int(66 * k), CREAM_DIM)
    rr(d, B(168, 690, 856, 740), int(30 * k), CREAM)
    # 상단 라인
    d.line([P(196, 388), P(828, 388)], fill=(206, 198, 184, 255), width=int(8 * k))

    # 플래시 창
    rr(d, B(700, 410, 806, 468), int(18 * k), DARK)
    rr(d, B(712, 420, 794, 458), int(12 * k), (250, 246, 236, 255))

    # 렌즈 — 바깥 차콜 링 / 앰버 링 / 유리 / 하이라이트
    lx, ly = P(508, 574)
    for rad, col in [(196, DARK), (170, DARK2), (150, AMBER), (118, DARK), (86, (24, 24, 28, 255)), (58, (14, 14, 16, 255))]:
        rr_ = int(rad * k)
        d.ellipse([lx - rr_, ly - rr_, lx + rr_, ly + rr_], fill=col)
    # 렌즈 하이라이트
    hx, hy = P(458, 520)
    hr = int(34 * k)
    d.ellipse([hx - hr, hy - hr, hx + hr, hy + hr], fill=(244, 239, 230, 235))
    hx2, hy2 = P(556, 628)
    hr2 = int(13 * k)
    d.ellipse([hx2 - hr2, hy2 - hr2, hx2 + hr2, hy2 + hr2], fill=AMBER_HI)
    # 필름 카운터 창 (오른쪽 위 모서리 근처)
    rr(d, B(776, 404, 806, 440), int(8 * k), AMBER)

    if size != S:
        img = img.resize((size, size), Image.LANCZOS)
    return img


if __name__ == '__main__':
    full = draw_icon(1024, maskable=False, rounded=True)
    mask = draw_icon(1024, maskable=True, rounded=False)

    full.resize((512, 512), Image.LANCZOS).save(os.path.join(OUT, 'icon-512.png'))
    full.resize((192, 192), Image.LANCZOS).save(os.path.join(OUT, 'icon-192.png'))
    full.resize((180, 180), Image.LANCZOS).save(os.path.join(OUT, 'apple-touch-icon.png'))
    full.resize((32, 32), Image.LANCZOS).save(os.path.join(OUT, 'icon-32.png'))
    full.resize((16, 16), Image.LANCZOS).save(os.path.join(OUT, 'icon-16.png'))

    mask.resize((512, 512), Image.LANCZOS).save(os.path.join(OUT, 'icon-512-maskable.png'))
    mask.resize((192, 192), Image.LANCZOS).save(os.path.join(OUT, 'icon-192-maskable.png'))
    # 파비콘 (투명 여백 없이 꽉 찬 라운드 사각)
    full.resize((64, 64), Image.LANCZOS).save(os.path.join(OUT, 'favicon.png'))
    print('icons written ->', OUT)
