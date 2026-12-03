#!/usr/bin/env python3
"""
Rebuilds every derived brand asset from the two untouched originals.

    python3 tools/build-brand-assets.py

Inputs (never modified):
    public/brand/logo/batstateu-redspartans-color.png   the logo exactly as provided
    public/brand/photo/portrait-original.jpg            the portrait exactly as provided

Outputs:
    public/brand/logo/batstateu-redspartans-white.png   one-colour White treatment (for Navy / Midnight)
    public/brand/logo/batstateu-redspartans-navy.png    one-colour Navy treatment
    public/brand/favicon/*                              16, 32, 180, 512 + favicon.ico (also copied to site root)
    public/brand/photo/portrait-4x5-*.webp|jpg          4:5 crops (hero, About)
    public/brand/photo/portrait-1x1-*.webp|jpg          1:1 crops (footer, Open Graph)
    public/brand/photo/portrait-*-placeholder.jpg       tiny blurred lazy-load placeholders

The logo is never redrawn. The White and Navy treatments are a per-pixel
colour mapping of the supplied artwork (see mono_from_ink): the red ink becomes
the target colour, the white fill becomes transparent. Pixel dimensions are
unchanged, so nothing is resampled or softened.

Requires Pillow (pip install pillow).
"""
from pathlib import Path
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
LOGO_DIR = ROOT / "public" / "brand" / "logo"
PHOTO_DIR = ROOT / "public" / "brand" / "photo"
ICON_DIR = ROOT / "public" / "brand" / "favicon"

NAVY = (0x0B, 0x1F, 0x3A)
WHITE = (0xFF, 0xFF, 0xFF)

# Anything lighter than this "ink coverage" is the logo's pale-grey shield
# shading, not ink. It is dropped so the one-colour versions are truly flat.
SHADING_FLOOR = 0.14


# --------------------------------------------------------------------------- logo
def mono_from_ink(src: Image.Image, colour) -> Image.Image:
    """Return `src` as a single-colour image.

    Ink coverage of a pixel = 1 - min(R, G, B) / 255:
    pure red (255, 0, 0) -> 1.0, white -> 0.0, anti-aliased pinks -> in between.
    The output pixel is `colour` with alpha = original alpha x coverage.
    """
    rgba = src.convert("RGBA")
    out = Image.new("RGBA", rgba.size)
    src_px, out_px = rgba.load(), out.load()
    for y in range(rgba.height):
        for x in range(rgba.width):
            r, g, b, a = src_px[x, y]
            coverage = (255 - min(r, g, b)) / 255
            coverage = max(0.0, (coverage - SHADING_FLOOR) / (1 - SHADING_FLOOR))
            out_px[x, y] = (*colour, round(a * coverage))
    return out


def build_logo_treatments() -> Image.Image:
    original = Image.open(LOGO_DIR / "batstateu-redspartans-color.png")
    mono_from_ink(original, WHITE).save(LOGO_DIR / "batstateu-redspartans-white.png", optimize=True)
    mono_from_ink(original, NAVY).save(LOGO_DIR / "batstateu-redspartans-navy.png", optimize=True)
    return original.convert("RGBA")


# ------------------------------------------------------------------------ favicons
def contain(logo: Image.Image, size: int, fill: float, background) -> Image.Image:
    """Centre the logo in a size x size square; it occupies `fill` of the height."""
    target_h = round(size * fill)
    target_w = round(logo.width * target_h / logo.height)
    scaled = logo.resize((target_w, target_h), Image.LANCZOS)
    canvas = Image.new("RGBA", (size, size), background)
    canvas.alpha_composite(scaled, ((size - target_w) // 2, (size - target_h) // 2))
    return canvas


def build_favicons(logo: Image.Image) -> None:
    clear = (0, 0, 0, 0)
    opaque_white = (255, 255, 255, 255)
    # Small sizes: full height, transparent. Large: padded on white (iOS fills
    # transparency with black, so the touch icon must be opaque).
    contain(logo, 16, 1.0, clear).save(ICON_DIR / "favicon-16.png", optimize=True)
    contain(logo, 32, 1.0, clear).save(ICON_DIR / "favicon-32.png", optimize=True)
    contain(logo, 180, 0.78, opaque_white).convert("RGB").save(ICON_DIR / "apple-touch-icon-180.png", optimize=True)
    contain(logo, 512, 0.78, opaque_white).convert("RGB").save(ICON_DIR / "icon-512.png", optimize=True)
    ico_source = contain(logo, 32, 1.0, clear)
    ico_source.save(ICON_DIR / "favicon.ico", sizes=[(16, 16), (32, 32)])
    ico_source.save(ROOT / "favicon.ico", sizes=[(16, 16), (32, 32)])  # browsers probe /favicon.ico


# -------------------------------------------------------------------------- photo
def save_pair(img: Image.Image, stem: str, width: int) -> None:
    height = round(img.height * width / img.width)
    sized = img.resize((width, height), Image.LANCZOS)
    sized.save(PHOTO_DIR / f"{stem}-{width}.webp", quality=82, method=6)
    sized.save(PHOTO_DIR / f"{stem}-{width}.jpg", quality=84, optimize=True, progressive=True)


def headroom(img: Image.Image) -> int:
    """Rows of plain backdrop above the top of the hair."""
    grey = img.convert("L")
    for y in range(grey.height):
        if min(grey.crop((0, y, grey.width, y + 1)).getdata()) < 200:
            return y
    return 0


def build_photo() -> None:
    photo = Image.open(PHOTO_DIR / "portrait-original.jpg").convert("RGB")
    w, h = photo.size
    top = headroom(photo)
    print(f"photo {w}x{h}, backdrop above hair: {top}px ({top / h:.1%})")

    # 4:5 - keep the full height (no shoulders or headroom lost), trim equal
    # slivers from the sides so the face stays on the centre line.
    crop_w = round(h * 4 / 5)
    left = (w - crop_w) // 2
    portrait = photo.crop((left, 0, left + crop_w, h))
    for width in (800, 1200):
        save_pair(portrait, "portrait-4x5", width)

    # 1:1 - from the top edge so the headroom is kept; ends at the collar.
    square = photo.crop((0, 0, w, w))
    for width in (600, 1200):
        save_pair(square, "portrait-1x1", width)

    # Tiny blurred placeholders (shown while the real image loads).
    for name, img, size in (("4x5", portrait, (24, 30)), ("1x1", square, (24, 24))):
        tiny = img.resize(size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.8))
        tiny.save(PHOTO_DIR / f"portrait-{name}-placeholder.jpg", quality=50, optimize=True)


if __name__ == "__main__":
    logo = build_logo_treatments()
    build_favicons(logo)
    build_photo()
    print("brand assets rebuilt")
