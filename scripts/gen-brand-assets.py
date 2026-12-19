"""집중(Zip-ing) 로고 이미지에서 앱 아이콘·파비콘·OG 이미지를 만든다.

원본: downloads/jibjung-logo-multi-1.png (시안 1 · 모던 맵 멀티, 1024x1024 RGBA)
사용 예: python3 scripts/gen-brand-assets.py --source ../downloads/jibjung-logo-multi-1.png
"""
import argparse
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_SOURCE = os.path.join(ROOT, "..", "downloads", "jibjung-logo-multi-1.png")
DEFAULT_FONTS = "/workspace/.fonts"

NAVY = (15, 23, 42)  # #0F172A
NAVY_SOFT = (30, 41, 59)  # #1E293B
AMBER = (251, 191, 36)  # #FBBF24
AMBER_SOFT = (253, 230, 138)  # #FDE68A
WHITE = (248, 250, 252)  # #F8FAFC
SLATE_300 = (203, 213, 225)  # #CBD5E1
SLATE_400 = (148, 163, 184)  # #94A3B8


def resize(src: Image.Image, size: int) -> Image.Image:
    return src.resize((size, size), Image.LANCZOS)


def opaque_corners(src: Image.Image, bg=NAVY) -> Image.Image:
    """둥근 모서리 알파를 배경색으로 채워 iOS가 모서리를 잘라내는 apple-icon·maskable용으로 만든다."""
    base = Image.new("RGBA", src.size, bg + (255,))
    base.alpha_composite(src)
    return base.convert("RGB")


def load_font(fonts_dir: str, weight: str, size: int) -> ImageFont.FreeTypeFont:
    name = {"extra": "NanumGothic-ExtraBold.ttf", "bold": "NanumGothic-Bold.ttf", "regular": "NanumGothic-Regular.ttf"}[weight]
    path = os.path.join(fonts_dir, name)
    if os.path.exists(path):
        return ImageFont.truetype(path, size)
    for fallback in ("/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc", "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf"):
        if os.path.exists(fallback):
            return ImageFont.truetype(fallback, size)
    raise FileNotFoundError("한글 폰트를 찾지 못했습니다: " + path)


def radial_glow(width: int, height: int, cx: float, cy: float, rx: float, ry: float, color, opacity: float) -> Image.Image:
    """rgba radial-gradient와 같은 부드러운 빛 번짐 레이어."""
    yy, xx = np.mgrid[0:height, 0:width].astype(np.float32)
    d = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    # CSS radial-gradient처럼 바깥으로 갈수록 0으로 떨어지게
    t = np.clip(1.0 - d, 0.0, 1.0) ** 1.6
    alpha = (t * opacity * 255).astype(np.uint8)
    layer = np.zeros((height, width, 4), dtype=np.uint8)
    layer[..., 0] = color[0]
    layer[..., 1] = color[1]
    layer[..., 2] = color[2]
    layer[..., 3] = alpha
    return Image.fromarray(layer, "RGBA")


def draw_tracked(draw: ImageDraw.ImageDraw, xy, text: str, font, fill, tracking: int):
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=font, fill=fill)
        x += draw.textlength(ch, font=font) + tracking
    return x


def build_og(src: Image.Image, fonts_dir: str) -> Image.Image:
    W, H = 1200, 630
    canvas = Image.new("RGBA", (W, H), NAVY + (255,))

    # 랜딩의 .brand-glow와 같은 배치: 우상단·좌하단 앰버 빛
    canvas.alpha_composite(radial_glow(W, H, W * 0.78, 0, W * 0.9, H * 0.95, AMBER, 0.20))
    canvas.alpha_composite(radial_glow(W, H, 0, H, W * 0.7, H * 0.75, AMBER, 0.14))

    # 로고 타일 (왼쪽)
    logo_size = 320
    logo = resize(src, logo_size)
    lx, ly = 86, (H - logo_size) // 2
    # 타일 뒤 은은한 그림자
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.rounded_rectangle((lx + 6, ly + 16, lx + logo_size - 6, ly + logo_size + 16), radius=62, fill=(2, 6, 16, 120))
    canvas.alpha_composite(shadow.filter(__import__("PIL.ImageFilter", fromlist=["GaussianBlur"]).GaussianBlur(18)))
    canvas.alpha_composite(logo, (lx, ly))

    draw = ImageDraw.Draw(canvas)
    tx = lx + logo_size + 64  # 470

    # 작은 영문 아이브로우
    eyebrow_font = load_font(fonts_dir, "bold", 24)
    draw_tracked(draw, (tx, 168), "ZIP-ING", eyebrow_font, SLATE_400, 9)

    # 제목: 집(흰색) + 중(앰버)
    title_font = load_font(fonts_dir, "extra", 128)
    x = tx - 6
    y = 196
    draw.text((x, y), "집", font=title_font, fill=WHITE)
    x += draw.textlength("집", font=title_font)
    draw.text((x, y), "중", font=title_font, fill=AMBER)

    # 슬로건
    tag_font = load_font(fonts_dir, "bold", 40)
    draw.text((tx, 372), "내 집 찾기에 집중", font=tag_font, fill=AMBER_SOFT)

    # 설명 두 줄
    desc_font = load_font(fonts_dir, "regular", 27)
    draw.text((tx, 440), "내 조건을 중심으로 매물과 주택 지원사업을 모아", font=desc_font, fill=SLATE_300)
    draw.text((tx, 482), "반경 탐색부터 다음 행동까지 안내합니다", font=desc_font, fill=SLATE_300)

    # 하단 앰버 액센트 바
    draw.rounded_rectangle((tx, 560, tx + 72, 566), radius=3, fill=AMBER)

    return canvas.convert("RGB")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", default=DEFAULT_SOURCE)
    parser.add_argument("--fonts", default=DEFAULT_FONTS)
    args = parser.parse_args()

    src = Image.open(args.source).convert("RGBA")
    if src.size != (1024, 1024):
        raise SystemExit(f"예상한 원본 크기(1024x1024)가 아닙니다: {src.size}")

    brand_dir = os.path.join(ROOT, "public", "brand")
    app_dir = os.path.join(ROOT, "app")
    os.makedirs(brand_dir, exist_ok=True)

    # 헤더 마크·OG 등에 쓰는 큰 로고 (알파 유지)
    resize(src, 512).save(os.path.join(brand_dir, "jibjung-logo.png"), optimize=True)
    # PWA manifest 192 아이콘
    resize(src, 192).save(os.path.join(brand_dir, "icon-192.png"), optimize=True)
    # maskable: 둥근 모서리를 없앤 정사각 네이비 바탕 위에 안전 영역을 두고 축소 배치
    maskable = Image.new("RGBA", (512, 512), NAVY + (255,))
    inner = resize(opaque_corners(src), 410)
    maskable.paste(inner, ((512 - 410) // 2, (512 - 410) // 2))
    maskable.convert("RGB").save(os.path.join(brand_dir, "icon-maskable-512.png"), optimize=True)

    # Next.js 메타데이터 파일: 파비콘(app/icon.png), iOS 홈 화면 아이콘(app/apple-icon.png)
    resize(src, 192).save(os.path.join(app_dir, "icon.png"), optimize=True)
    opaque_corners(src).resize((180, 180), Image.LANCZOS).save(os.path.join(app_dir, "apple-icon.png"), optimize=True)

    # /favicon.ico 요청도 대응 (16·32·48 멀티 사이즈)
    ico_base = src.resize((48, 48), Image.LANCZOS)
    ico_base.save(os.path.join(app_dir, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)])

    # OG 이미지 (1200x630) + 대체 텍스트
    og = build_og(src, args.fonts)
    og.save(os.path.join(app_dir, "opengraph-image.png"), optimize=True)
    with open(os.path.join(app_dir, "opengraph-image.alt.txt"), "w", encoding="utf-8") as f:
        f.write("집중 (Zip-ing) 로고. 딥 네이비 바탕 위에 앰버 골드 집 모양 핀을 중심으로 에메랄드 민트와 스카이 블루 핀이 겹친 3D 지도 핀 클러스터와 '집중 - 내 집 찾기에 집중' 문구.\n")

    print("생성 완료:")
    for path in [
        os.path.join(brand_dir, "jibjung-logo.png"),
        os.path.join(brand_dir, "icon-192.png"),
        os.path.join(brand_dir, "icon-maskable-512.png"),
        os.path.join(app_dir, "icon.png"),
        os.path.join(app_dir, "apple-icon.png"),
        os.path.join(app_dir, "favicon.ico"),
        os.path.join(app_dir, "opengraph-image.png"),
    ]:
        print(f"  {os.path.relpath(path, ROOT)} ({os.path.getsize(path):,} bytes)")


if __name__ == "__main__":
    main()
