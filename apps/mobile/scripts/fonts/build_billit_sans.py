import argparse
import os
import sys

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.roundingPen import RoundingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

HANGUL = range(0xAC00, 0xD7A4)

WEIGHTS = [
    ('Regular', 'SUIT-Regular.ttf', '400Regular/NotoSansKR_400Regular.ttf'),
    ('Medium', 'SUIT-Medium.ttf', '500Medium/NotoSansKR_500Medium.ttf'),
    ('SemiBold', 'SUIT-SemiBold.ttf', '600SemiBold/NotoSansKR_600SemiBold.ttf'),
    ('Bold', 'SUIT-Bold.ttf', '700Bold/NotoSansKR_700Bold.ttf'),
]

FAMILY = 'Billit Sans'
COPYRIGHT = (
    'Copyright (c) 2022, SUNN (http://sun.fo/suit), with Reserved Font Name SUIT. '
    "Copyright 2014-2021 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source'."
)
DESCRIPTION = (
    'Billit Sans is a modified version of SUIT, with Hangul syllables missing '
    'from SUIT filled in from Noto Sans KR.'
)


def ks_x_1001_hangul():
    chars = set()
    for b1 in range(0xB0, 0xC9):
        for b2 in range(0xA1, 0xFF):
            try:
                chars.add(ord(bytes([b1, b2]).decode('euc-kr')))
            except UnicodeDecodeError:
                pass
    return chars


def bounds(glyph_set, name):
    pen = BoundsPen(glyph_set)
    glyph_set[name].draw(pen)
    return pen.bounds


def fit_transform(pairs):
    # SUIT와 Noto의 한글 크기·기준선이 달라 그대로 옮기면 한 줄에서 글자가 튄다.
    # 양쪽에 다 그려진 글자의 bbox로 배율과 이동값을 맞춘다.
    num = den = 0.0
    for s, n in pairs:
        sw, sh = s[2] - s[0], s[3] - s[1]
        nw, nh = n[2] - n[0], n[3] - n[1]
        num += sw * nw + sh * nh
        den += nw * nw + nh * nh
    scale = num / den
    dx = sum((s[0] + s[2]) / 2 - scale * (n[0] + n[2]) / 2 for s, n in pairs) / len(pairs)
    dy = sum((s[1] + s[3]) / 2 - scale * (n[1] + n[3]) / 2 for s, n in pairs) / len(pairs)
    return scale, dx, dy


def rename(font, style):
    is_rib = style in ('Regular', 'Bold')
    ps_name = f'BillitSans-{style}'
    full_name = f'{FAMILY} {style}'
    version = font['name'].getDebugName(5) or 'Version 1.000'

    names = {
        0: COPYRIGHT,
        1: FAMILY if is_rib else f'{FAMILY} {style}',
        2: style if is_rib else 'Regular',
        3: f'{version.replace("Version ", "")};BLLT;{ps_name}',
        4: full_name,
        5: version,
        6: ps_name,
        10: DESCRIPTION,
    }
    if not is_rib:
        names[16] = FAMILY
        names[17] = style

    # 수정본이 원 제작사(SUNN)의 폰트로 보이지 않도록 제작사 코드를 비운다.
    font['OS/2'].achVendID = 'NONE'

    table = font['name']
    table.names =[r for r in table.names if r.nameID not in (*names, 7, 16, 17, 21, 22)]
    for name_id, value in names.items():
        table.setName(value, name_id, 3, 1, 0x409)
        table.setName(value, name_id, 1, 0, 0)


def build(style, suit_path, noto_path, out_dir, ks):
    suit = TTFont(suit_path)
    noto = TTFont(noto_path)
    for font, label in ((suit, 'SUIT'), (noto, 'Noto Sans KR')):
        if 'glyf' not in font:
            sys.exit(f'{label} {style}: TTF(glyf)가 아닙니다')
    if suit['head'].unitsPerEm != noto['head'].unitsPerEm:
        sys.exit(f'{style}: UPM이 다릅니다')

    suit_cmap, noto_cmap = suit.getBestCmap(), noto.getBestCmap()
    suit_gs, noto_gs = suit.getGlyphSet(), noto.getGlyphSet()

    missing, pairs = [], []
    for cp in HANGUL:
        name = suit_cmap.get(cp)
        box = bounds(suit_gs, name) if name else None
        if box is None:
            missing.append(cp)
        else:
            pairs.append((box, bounds(noto_gs, noto_cmap[cp])))

    scale, dx, dy = fit_transform(pairs)
    advance = suit['hmtx'][suit_cmap[0xAC00]][0]
    glyf, hmtx, order = suit['glyf'], suit['hmtx'], suit.getGlyphOrder()
    new_names = []

    for cp in missing:
        name = suit_cmap.get(cp)
        if name is None or sum(1 for v in suit_cmap.values() if v == name) > 1:
            name = f'uni{cp:04X}.bs'
            new_names.append(name)
        tt_pen = TTGlyphPen(None)
        noto_gs[noto_cmap[cp]].draw(
            TransformPen(RoundingPen(tt_pen), (scale, 0, 0, scale, dx, dy))
        )
        glyph = tt_pen.glyph()
        glyf[name] = glyph
        glyph.recalcBounds(glyf)
        hmtx[name] = (advance, glyph.xMin)
        for table in suit['cmap'].tables:
            if table.isUnicode():
                table.cmap[cp] = name

    if new_names:
        suit.setGlyphOrder(order + new_names)

    if 'DSIG' in suit:
        del suit['DSIG']
    rename(suit, style)

    out_path = os.path.join(out_dir, f'BillitSans-{style}.ttf')
    suit.save(out_path)
    suit.flavor = 'woff2'
    woff2_path = os.path.join(out_dir, f'BillitSans-{style}.woff2')
    suit.save(woff2_path)

    merged = TTFont(out_path)
    merged_cmap, merged_gs = merged.getBestCmap(), merged.getGlyphSet()
    covered = sum(
        1 for cp in HANGUL if cp in merged_cmap and bounds(merged_gs, merged_cmap[cp])
    )
    outside_ks = sum(1 for cp in missing if cp not in ks)

    print(
        f'{style:<9} SUIT 빈 한글 {len(missing):>5}자 (KS X 1001 밖 {outside_ks}자) '
        f'| 맞춤 배율 {scale:.4f}, 이동 ({dx:+.1f}, {dy:+.1f}) '
        f'| 병합 후 {covered}/11172 {"OK" if covered == 11172 else "부족"} '
        f'| TTF {os.path.getsize(out_path) / 1024:,.0f} KB, '
        f'WOFF2 {os.path.getsize(woff2_path) / 1024:,.0f} KB'
    )
    return covered == 11172


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--suit-dir', required=True)
    parser.add_argument('--noto-dir', required=True)
    parser.add_argument('--out-dir', required=True)
    args = parser.parse_args()

    os.makedirs(args.out_dir, exist_ok=True)
    ks = ks_x_1001_hangul()
    ok = all(
        build(
            style,
            os.path.join(args.suit_dir, suit_file),
            os.path.join(args.noto_dir, noto_file),
            args.out_dir,
            ks,
        )
        for style, suit_file, noto_file in WEIGHTS
    )
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
