#!/usr/bin/env python3
"""Card Night deck skins: one catalog -> css/skins.css + js/skins.js.

Rarity rules (each tier adds to the one before):
  Common     solid-color backs with a frame and emblem; standard faces with a matching border.
  Uncommon   patterned backs; faces get an accent border.
  Rare       illustrated backs; tinted faces with a faint themed motif.
  Epic       premium materials, art on aces and face cards, a light ambient shimmer / light shift.
  Legendary  animated layered backs, a brighter animated sheen, sparkling court art,
             plus a signature deal / play / win effect (js/skinfx.js).

Run:  python3 tools/build_skins.py
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from court_art import art_for
from urllib.parse import quote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def url(svg):
    svg = ' '.join(svg.split())
    return 'url("data:image/svg+xml,' + quote(svg, safe=" ,=:/;'()-.") + '")'

def svg(body, w=50, h=70, aspect='xMidYMid slice'):
    return f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {w} {h}' preserveAspectRatio='{aspect}'>{body}</svg>"

def lum(hexc):
    h = hexc.lstrip('#'); r, g, b = (int(h[i:i+2], 16) / 255 for i in (0, 2, 4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b

def mix(a, b, t):
    a = a.lstrip('#'); b = b.lstrip('#')
    ca = [int(a[i:i+2], 16) for i in (0, 2, 4)]; cb = [int(b[i:i+2], 16) for i in (0, 2, 4)]
    return '#' + ''.join(f'{round(x + (y - x) * t):02x}' for x, y in zip(ca, cb))

HEART = "M25 44c-7-4.6-10.5-8-10.5-12.2 0-2.9 2.2-5.1 5-5.1 2.4 0 4.2 1.4 5.5 3.4 1.3-2 3.1-3.4 5.5-3.4 2.8 0 5 2.2 5 5.1 0 4.2-3.5 7.6-10.5 12.2z"
FRAME = svg("<rect x='3.5' y='3.5' width='43' height='63' rx='4' fill='none' stroke='{c}' stroke-width='1.1' opacity='.55'/><rect x='5.5' y='5.5' width='39' height='59' rx='3' fill='none' stroke='{c}' stroke-width='.5' opacity='.4'/>", aspect='none')

SKINS = []
def add(**k):
    SKINS.append(k)

# ---------------------------------------------------------------- Common: colors
COMMONS = [
    ('c-crimson', 'Classic Crimson', '#A52D3D'), ('c-midnight', 'Midnight', '#171C2B'), ('c-sage', 'Sage', '#94A68C'),
    ('c-lavender', 'Lavender', '#B5A1D5'), ('c-ocean', 'Ocean Blue', '#426DAB'), ('c-peach', 'Peach', '#EAB39D'),
    ('c-matcha', 'Matcha', '#82934F'), ('c-rose', 'Rose Quartz', '#D9A1B1'), ('c-espresso', 'Espresso', '#594035'),
    ('c-ivory', 'Ivory', '#E7DFCC'), ('c-butter', 'Buttercream', '#E8D487'), ('c-slate', 'Slate', '#687987'),
]
for sid, name, c in COMMONS:
    ink = '#ffffff' if lum(c) < 0.55 else mix(c, '#000000', 0.55)
    emblem = svg(f"<path d='{HEART}' fill='{ink}' opacity='.5'/><path d='M25 22l5 4-5 4-5-4z' fill='{ink}' opacity='.35'/><path d='M25 50l5 4-5 4-5-4z' fill='{ink}' opacity='.35'/>", aspect='xMidYMid meet')
    add(id=sid, name=name, rarity='common', color=c, desc='A clean solid-color deck.',
        face='#fffdf7', border=mix(c, '#ffffff', 0.25), ink='#1d1d1d', red='#d64545',
        back=f"{url(emblem)} center / 70% no-repeat, {url(FRAME.format(c=ink))} 0 0 / 100% 100% no-repeat, {c}", edge='#ffffff')

# ---------------------------------------------------------------- Uncommon: patterns
def tile(body, w, h):
    return url(f"<svg xmlns='http://www.w3.org/2000/svg' width='{w}' height='{h}' viewBox='0 0 {w} {h}'>{body}</svg>")

UNCOMMONS = [
    ('u-checker', 'Checkerboard', '#1f2a44', 'repeating-conic-gradient(#1f2a44 0 25%, #f3ede0 0 50%) 0 0 / 12px 12px'),
    ('u-waves', 'Retro Waves', '#e2703a', tile("<rect width='24' height='12' fill='#f6ead2'/><path d='M0 4q6-4 12 0t12 0' stroke='#e2703a' stroke-width='2.2' fill='none'/><path d='M0 9.5q6-4 12 0t12 0' stroke='#2a9d8f' stroke-width='2.2' fill='none'/>", 24, 12) + ' 0 0 / 22px 11px'),
    ('u-blossom', 'Cherry Blossom', '#e88aa6', tile("<rect width='28' height='28' fill='#f7c6d4'/>" + ''.join(
        f"<g transform='translate({x} {y})'>" + ''.join(f"<circle cx='{2.6 * __import__('math').cos(a * 1.2566)}' cy='{2.6 * __import__('math').sin(a * 1.2566)}' r='2.3' fill='#fff'/>" for a in range(5)) + "<circle r='1.2' fill='#e88aa6'/></g>"
        for x, y in ((7, 7), (21, 21))) + "<circle cx='21' cy='6' r='1' fill='#fff' opacity='.8'/><circle cx='6' cy='20' r='.9' fill='#fff' opacity='.8'/>", 28, 28) + ' 0 0 / 24px 24px'),
    ('u-argyle', 'Argyle', '#2d4a3e', tile("<rect width='24' height='32' fill='#2d4a3e'/><path d='M12 0L24 16 12 32 0 16z' fill='#24365c'/><path d='M0 0L24 32M24 0L0 32' stroke='#e9dcc0' stroke-width='.7' stroke-dasharray='2 2'/>", 24, 32) + ' 0 0 / 22px 29px'),
    ('u-terrazzo', 'Terrazzo', '#c96f4a', tile("<rect width='40' height='40' fill='#f2ece2'/><path d='M4 6l5-2 2 4-5 2z' fill='#c96f4a'/><path d='M22 3l4 1-1 4-4-1z' fill='#7a9e7e'/><path d='M31 14l6 1-2 5-5-2z' fill='#e0b04a'/><path d='M10 20l3 3-4 2z' fill='#5d6b84'/><path d='M20 26l6-1 1 5-6 1z' fill='#c96f4a'/><path d='M3 33l4-2 1 5-4 1z' fill='#e0b04a'/><path d='M33 31l3 3-3 3-3-2z' fill='#7a9e7e'/><circle cx='17' cy='12' r='1.2' fill='#5d6b84'/><circle cx='28' cy='37' r='1' fill='#c96f4a'/><circle cx='36' cy='6' r='.9' fill='#5d6b84'/>", 40, 40) + ' 0 0 / 36px 36px'),
    ('u-deco', 'Art Deco', '#c9a24a', tile("<rect width='24' height='12' fill='#14161c'/>" + ''.join(f"<circle cx='{cx}' cy='12' r='{r}' fill='none' stroke='#c9a24a' stroke-width='.9'/>" for cx in (0, 12, 24) for r in (3, 6, 9)) + "<path d='M0 0h24' stroke='#c9a24a' stroke-width='.6'/>", 24, 12) + ' 0 0 / 20px 10px'),
    ('u-seigaiha', 'Seigaiha', '#2f5d9b', tile("<rect width='24' height='12' fill='#e8f0fa'/>" + ''.join(f"<circle cx='{cx}' cy='{cy}' r='{r}' fill='{f}' stroke='#2f5d9b' stroke-width='.9'/>" for cx, cy in ((0, 6), (24, 6), (12, 12), (0, 18), (24, 18)) for r, f in ((6, '#e8f0fa'), (4, '#e8f0fa'), (2, '#2f5d9b'))), 24, 12) + ' 0 0 / 20px 10px'),
    ('u-gingham', 'Gingham', '#d24d57', 'linear-gradient(90deg, rgba(210,77,87,.55) 50%, transparent 0) 0 0 / 12px 12px, linear-gradient(rgba(210,77,87,.55) 50%, transparent 0) 0 0 / 12px 12px, #fff6f3'),
    ('u-topo', 'Topographic', '#6f8f6a', tile("<rect width='60' height='60' fill='#f1eee2'/>" + ''.join(f"<path d='M{-5} {y}q15 {-8 + i} 30 0t30 0 30 0' stroke='#6f8f6a' stroke-width='.8' fill='none'/>" for i, y in enumerate(range(6, 60, 8))) + "<ellipse cx='42' cy='22' rx='6' ry='4' fill='none' stroke='#6f8f6a' stroke-width='.8'/><ellipse cx='42' cy='22' rx='3' ry='2' fill='none' stroke='#6f8f6a' stroke-width='.8'/>", 60, 60) + ' 0 0 / 54px 54px'),
]
for sid, name, accent, pattern in UNCOMMONS:
    add(id=sid, name=name, rarity='uncommon', color=accent, desc='A patterned deck with an accent border.',
        face='#fffdf7', border=accent, inline=mix(accent, '#ffffff', 0.55), ink='#1d1d1d', red='#d64545',
        back=pattern, edge='#ffffff')

# ---------------------------------------------------------------- Rare: illustrated themes
def rare(sid, name, color, desc, back, face_tint, motif, border, ink='#1d1d1d', red='#d64545', edge='#ffffff'):
    face = f"{url(svg(motif, aspect='xMidYMid meet'))} center 58% / 74% no-repeat, {face_tint}"
    add(id=sid, name=name, rarity='rare', color=color, desc=desc, face=face, border=border, inline=mix(border, '#ffffff', 0.5),
        ink=ink, red=red, back=f"{url(svg(back))} center / cover no-repeat", edge=edge)

rare('r-koi', 'Koi Garden', '#e8735a', 'Koi, lotus and rippling water in navy and coral.',
     "<rect width='50' height='70' fill='#13294b'/>" + ''.join(f"<ellipse cx='25' cy='35' rx='{r}' ry='{r * .7}' fill='none' stroke='#2c4f80' stroke-width='.6'/>" for r in (8, 14, 20, 27)) +
     "<circle cx='10' cy='12' r='6' fill='#2f7a5a'/><path d='M10 12L16 10L15 14z' fill='#13294b'/><circle cx='41' cy='60' r='5' fill='#2f7a5a'/><path d='M41 60L46 58L45 62z' fill='#13294b'/>"
     "<g transform='rotate(-30 25 35)'><ellipse cx='25' cy='26' rx='4' ry='9' fill='#f08a6c'/><path d='M25 34l-4 6h8z' fill='#f08a6c'/><circle cx='24' cy='22' r='1.6' fill='#fff'/><circle cx='26' cy='27' r='1.2' fill='#fff'/></g>"
     "<g transform='rotate(150 25 35)'><ellipse cx='25' cy='26' rx='4' ry='9' fill='#fff2e6'/><path d='M25 34l-4 6h8z' fill='#fff2e6'/><circle cx='24' cy='23' r='1.8' fill='#e8735a'/></g>"
     "<path d='M38 14c2-4 6-4 6 0-3 0-4 2-6 0z' fill='#f5a6b8'/><path d='M8 56c2-4 6-4 6 0-3 0-4 2-6 0z' fill='#f5a6b8'/>",
     'linear-gradient(#fffaf4, #fdeee4)', "<g transform='translate(25 35) rotate(-25) scale(1.2)' opacity='.13'><ellipse cy='-4' rx='4' ry='9' fill='#e8735a'/><path d='M0 4l-4 6h8z' fill='#e8735a'/></g>", '#e8735a')
rare('r-woodland', 'Enchanted Woodland', '#4f7a43', 'Ferns, toadstools and fireflies in a mossy forest.',
     "<defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#2f4f2f'/><stop offset='1' stop-color='#172a19'/></linearGradient></defs><rect width='50' height='70' fill='url(#g)'/>"
     + ''.join(f"<path d='M{x} 70q{d * 2} -14 {d * 8} -26' stroke='#6b9a5b' stroke-width='1' fill='none'/>" + ''.join(f"<path d='M{x + d * (i * .3)} {70 - i * 2.4}l{d * 3} -2' stroke='#6b9a5b' stroke-width='.8'/>" for i in range(1, 10)) for x, d in ((6, 1), (44, -1))) +
     "<path d='M18 62h4v6h-4z' fill='#efe6d0'/><path d='M13 62q7-9 14 0z' fill='#c0392b'/><circle cx='17' cy='59' r='1' fill='#fff'/><circle cx='21' cy='58' r='1.2' fill='#fff'/><circle cx='24' cy='60.5' r='.8' fill='#fff'/>"
     "<path d='M31 64h3v4h-3z' fill='#efe6d0'/><path d='M28 64q4.5-6 9 0z' fill='#d4683a'/><circle cx='31.5' cy='62' r='.8' fill='#fff'/>"
     + ''.join(f"<circle cx='{x}' cy='{y}' r='.9' fill='#f6e58d'/><circle cx='{x}' cy='{y}' r='2.4' fill='#f6e58d' opacity='.25'/>" for x, y in ((14, 20), (33, 14), (25, 34), (40, 40), (10, 42))) +
     "<path d='M25 6l1.4 3 3 .4-2.3 2 .7 3.2-2.8-1.6-2.8 1.6.7-3.2-2.3-2 3-.4z' fill='#f6e58d' opacity='.7'/>",
     'linear-gradient(#fbf8ee, #eef3e2)', "<g opacity='.14' stroke='#4f7a43' stroke-width='1.1' fill='none'><path d='M25 58q2-18 0-34'/>" + ''.join(f"<path d='M25 {56 - i * 4}l{6 - i * .4} -3M25 {56 - i * 4}l{-6 + i * .4} -3'/>" for i in range(8)) + "</g>", '#4f7a43')
rare('r-moonlit', 'Moonlit', '#7f8fbf', 'A crescent moon and silver constellations at midnight.',
     "<defs><radialGradient id='g' cx='50%' cy='30%' r='80%'><stop offset='0' stop-color='#253463'/><stop offset='1' stop-color='#0c1230'/></radialGradient><mask id='m'><rect width='50' height='70' fill='#fff'/><circle cx='30' cy='22' r='9' fill='#000'/></mask></defs><rect width='50' height='70' fill='url(#g)'/>"
     "<circle cx='25' cy='25' r='10' fill='#e9edf7' mask='url(#m)'/>"
     "<path d='M8 46L16 52 24 48 33 56 42 50' stroke='#c7cfe6' stroke-width='.5' fill='none' opacity='.8'/>" + ''.join(f"<circle cx='{x}' cy='{y}' r='{r}' fill='#ffffff'/>" for x, y, r in ((8, 46, .9), (16, 52, 1.1), (24, 48, .8), (33, 56, 1.2), (42, 50, .9), (6, 10, .5), (44, 8, .6), (40, 30, .5), (10, 62, .5), (36, 66, .6), (20, 6, .4))),
     'linear-gradient(#f7f8fc, #e9edf7)', "<g opacity='.15'><circle cx='25' cy='33' r='11' fill='#5b6a9e'/><circle cx='29.5' cy='30' r='9.5' fill='#f2f4fa'/></g>", '#7f8fbf')
rare('r-deepsea', 'Deep Sea', '#1f7a8c', 'Curling tentacles, seashells and bubbles in the deep.',
     "<defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#1f7a8c'/><stop offset='1' stop-color='#08283d'/></linearGradient></defs><rect width='50' height='70' fill='url(#g)'/>"
     "<g stroke='#e07a5f' stroke-width='3.2' fill='none' stroke-linecap='round'><path d='M6 70c0-14 14-14 10-26-2-6-9-4-7 1'/><path d='M44 70c0-10-12-12-8-22 2-5 8-3 6 1'/><path d='M25 70c-2-8 6-10 2-16'/></g>"
     "<g fill='#f4c7b8'>" + ''.join(f"<circle cx='{x}' cy='{y}' r='.7'/>" for x, y in ((9, 62), (12, 54), (15, 48), (40, 62), (38, 54), (37, 48), (26, 64))) + "</g>"
     + ''.join(f"<circle cx='{x}' cy='{y}' r='{r}' fill='none' stroke='#bfe9f2' stroke-width='.6' opacity='.8'/>" for x, y, r in ((22, 30, 2), (26, 22, 1.4), (24, 14, 1), (32, 36, 1.2), (14, 18, 1.5))) +
     "<path d='M38 18q4-6 8 0l-4 4z' fill='#f2d6a2'/><path d='M40 18l2 4M42 17l0 5M44 18l-2 4' stroke='#c99a5b' stroke-width='.4'/>",
     'linear-gradient(#f4fbfc, #e2f3f5)', "<g opacity='.15'><path d='M15 40q10-16 20 0l-10 9z' fill='#1f7a8c'/>" + ''.join(f"<path d='M25 49L{x} 40' stroke='#1f7a8c' stroke-width='.9'/>" for x in (17, 21, 25, 29, 33)) + "</g>", '#1f7a8c', ink='#0f2f3a')
rare('r-strawberry', 'Strawberry Milk', '#f08ca6', 'Pastel pink, whipped cream and the cutest strawberries.',
     "<rect width='50' height='70' fill='#ffd6e0'/><path d='M0 0h50v10q-4 6-8 0t-8 2-9-2-8 3-9-3-8 0z' fill='#fffaf6'/>"
     + ''.join(f"<g transform='translate({x} {y}) rotate({r})'><path d='M0 -5c4 0 6 3 5 7-1 4-4 6-5 6s-4-2-5-6c-1-4 1-7 5-7z' fill='#ef4b6b'/><path d='M-3 -5l3 2 3-2-1 2-2 0-2 0z' fill='#6cc26a'/>" + ''.join(f"<circle cx='{a}' cy='{b}' r='.35' fill='#ffe58a'/>" for a, b in ((-2, -1), (2, -1), (0, 1), (-2, 3), (2, 3), (0, 5))) + "</g>" for x, y, r in ((14, 30, -12), (35, 44, 14), (18, 58, 6))) +
     ''.join(f"<path d='M{x} {y}c-1-1.4-2-2-2-3 0-.8.6-1.3 1.3-1.3.4 0 .7.3.7.6.1-.3.4-.6.7-.6.7 0 1.3.5 1.3 1.3 0 1-1 1.6-2 3z' fill='#ff9ab4'/>" for x, y in ((36, 22), (8, 46), (42, 64), (28, 18))),
     'linear-gradient(#fffafc, #ffeef3)', "<g opacity='.16' transform='translate(25 36) scale(2)'><path d='M0 -5c4 0 6 3 5 7-1 4-4 6-5 6s-4-2-5-6c-1-4 1-7 5-7z' fill='#ef4b6b'/></g>", '#f08ca6', ink='#4a2533')
rare('r-wildwest', 'Wild West', '#c2672e', 'A desert sunset, mesas and a lone saguaro.',
     "<defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#f6b25e'/><stop offset='.55' stop-color='#e07a4a'/><stop offset='.56' stop-color='#d4a373'/><stop offset='1' stop-color='#b5835a'/></linearGradient></defs><rect width='50' height='70' fill='url(#g)'/>"
     "<circle cx='25' cy='30' r='9' fill='#ffe3a3'/><path d='M0 39h10l3-8h12l3 8h22v1H0z' fill='#a0522d'/>"
     "<path d='M30 66V44a2 2 0 014 0v22z' fill='#3a5a40'/><path d='M30 54h-4v-6a1.6 1.6 0 013.2 0v4H30zM34 50h3v-5a1.6 1.6 0 013.2 0v8H34z' fill='#3a5a40'/>"
     "<path d='M8 64q3-2 6 0M38 60q2-1.5 4 0' stroke='#8a5a3a' stroke-width='.6' fill='none'/>",
     'linear-gradient(#fdf6ea, #f5e6cc)', "<g opacity='.16' fill='#3a5a40'><path d='M23 52V22a2.5 2.5 0 015 0v30z'/><path d='M23 38h-5v-8a2 2 0 014 0v5h1zM28 34h4v-7a2 2 0 014 0v10h-8z'/></g>", '#c2672e', ink='#3a2414')
rare('r-retro', 'Retro Future', '#c2359b', 'A synthwave sunset over neon-grid mountains.',
     "<defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#2b1055'/><stop offset='.5' stop-color='#7b2a8c'/><stop offset='.62' stop-color='#d53a9d'/></linearGradient><linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#ffd36e'/><stop offset='1' stop-color='#ff5e98'/></linearGradient><mask id='m'><rect width='50' height='70' fill='#fff'/>" + ''.join(f"<rect x='0' y='{y}' width='50' height='{h}' fill='#000'/>" for y, h in ((32, 1), (35, 1.4), (38, 1.8))) + "</mask></defs>"
     "<rect width='50' height='70' fill='url(#g)'/><circle cx='25' cy='31' r='11' fill='url(#s)' mask='url(#m)'/>"
     "<path d='M0 42l9-9 7 6 9-11 9 10 6-5 10 9z' fill='#3a1460'/><rect y='42' width='50' height='28' fill='#14062b'/>"
     "<g stroke='#ff4fd8' stroke-width='.5' opacity='.85'>" + ''.join(f"<path d='M25 42L{x} 70'/>" for x in range(-25, 80, 10)) + ''.join(f"<path d='M0 {y}h50'/>" for y in (44, 47, 51, 56, 62, 69)) + "</g>",
     'linear-gradient(#fbf6ff, #f1e6fb)', "<g opacity='.14'><circle cx='25' cy='33' r='11' fill='#d53a9d'/><path d='M8 48h34M11 52h28M15 56h20' stroke='#7b2a8c' stroke-width='1.2'/></g>", '#c2359b', ink='#2b1055')
rare('r-porcelain', 'Blue Porcelain', '#2747a0', 'Cobalt florals painted on ivory porcelain.',
     "<rect width='50' height='70' fill='#f8f5ee'/><rect x='3' y='3' width='44' height='64' rx='4' fill='none' stroke='#2747a0' stroke-width='1.2'/><rect x='5' y='5' width='40' height='60' rx='3' fill='none' stroke='#2747a0' stroke-width='.5'/>"
     "<circle cx='25' cy='35' r='15' fill='none' stroke='#2747a0' stroke-width='1'/><circle cx='25' cy='35' r='13' fill='none' stroke='#2747a0' stroke-width='.4'/>"
     + ''.join(f"<ellipse cx='25' cy='27' rx='2.6' ry='6' fill='#2747a0' opacity='.85' transform='rotate({a} 25 35)'/>" for a in range(0, 360, 45)) +
     "<circle cx='25' cy='35' r='3' fill='#f8f5ee' stroke='#2747a0' stroke-width='.9'/>"
     + ''.join(f"<path d='M{x} {y}q4 -3 8 0q-4 3 -8 0z' fill='#2747a0' opacity='.8' transform='rotate({r} {x} {y})'/>" for x, y, r in ((7, 9, 30), (43, 9, 150), (7, 61, -30), (43, 61, 210))),
     'linear-gradient(#fdfcf8, #f4f1e8)', "<g opacity='.13'>" + ''.join(f"<ellipse cx='25' cy='27' rx='2.6' ry='7' fill='#2747a0' transform='rotate({a} 25 35)'/>" for a in range(0, 360, 60)) + "</g>", '#2747a0', ink='#14214d')

# ---------------------------------------------------------------- Epic: materials + court art + light ambient
def epic(sid, name, color, desc, face, back, border, art, ink='#1d1d1d', red='#d64545', edge='#ffffff', glow=None, backfx=None):
    add(id=sid, name=name, rarity='epic', color=color, desc=desc, face=face, border=border, inline=mix(border, '#ffffff', 0.45),
        ink=ink, red=red, back=back, edge=edge, art=art, glow=glow, backfx=backfx)

epic('e-prismatic', 'Prismatic', '#b9a6ff', 'An iridescent holographic finish with rainbow foil.',
     'linear-gradient(135deg, #fff1fb, #eaf3ff 30%, #ecfff4 55%, #fffbe9 80%, #fbeaff)',
     f"{url(svg(''.join(f'<path d="M{x} {y}l5 -6 5 6 -5 6z" fill="#fff" opacity="{o}"/>' for x, y, o in ((5, 10, .55), (30, 22, .5), (15, 40, .6), (35, 55, .5), (8, 60, .45), (38, 6, .5), (22, 30, .35)))))} center / cover, linear-gradient(120deg, #ff9ad5, #b59bff 25%, #8fd3ff 45%, #8affc1 65%, #fff08a 85%, #ff9ad5) 0 0 / 300% 300%",
     '#b9a6ff', {'A': '💎', 'K': '🔮', 'Q': '🦋', 'J': '🌈'}, ink='#2a2140', red='#e23d7a', backfx='holoshift')
epic('e-stained', 'Stained Glass', '#7a3fa0', 'Cathedral-window glass in jewel tones with lead lines.',
     f"{url(svg("<g opacity='.18' stroke='#3b2a4a' stroke-width='.6'><path d='M0 0h14l-6 12H0zM50 0H36l6 12h8zM0 70h14l-6-12H0zM50 70H36l6-12h8z' fill='#7a3fa0'/></g>", aspect='none'))} 0 0 / 100% 100% no-repeat, linear-gradient(#fffdf8, #f6f0fa)",
     f"{url(svg("<rect width='50' height='70' fill='#2a1d33'/><g stroke='#1a1220' stroke-width='1.4'><path d='M0 0h25L12 18z' fill='#c0392b'/><path d='M25 0h25L38 18z' fill='#2e86de'/><path d='M0 0l12 18L0 30z' fill='#16a085'/><path d='M50 0L38 18l12 12z' fill='#e1b12c'/><path d='M12 18h26L25 35z' fill='#8e44ad'/><path d='M0 30l12-12 13 17L0 52z' fill='#e67e22'/><path d='M50 30L38 18 25 35l25 17z' fill='#27ae60'/><path d='M0 52l25-17v35H0z' fill='#2e86de'/><path d='M50 52L25 35v35h25z' fill='#c0392b'/></g><circle cx='25' cy='35' r='9' fill='#f6d365' stroke='#1a1220' stroke-width='1.4'/>" + ''.join(f"<path d='M25 35L{25 + 9 * __import__('math').cos(a * .7854)} {35 + 9 * __import__('math').sin(a * .7854)}' stroke='#1a1220' stroke-width='.9'/>" for a in range(8))))} center / cover",
     '#7a3fa0', {'A': '🌹', 'K': '👑', 'Q': '🕊️', 'J': '⚜️'}, ink='#2a1d33', red='#c0392b', backfx='lightshift')
epic('e-kintsugi', 'Kintsugi', '#c9a227', 'Ivory ceramic and black stone mended with glowing gold.',
     f"{url(svg("<g fill='none' stroke='#d4af37' stroke-width='.9' stroke-linecap='round'><path d='M0 34l8 2 6-5 8 6 5-2'/><path d='M50 30l-9 3-3 6-8-1'/><path d='M14 31l3 9'/><path d='M38 39l-2 8'/></g>", aspect='none'))} 0 0 / 100% 100% no-repeat, linear-gradient(#fbf8f1, #efe8da)",
     f"{url(svg("<rect width='50' height='70' fill='#1b1b1e'/><rect width='50' height='70' fill='#2a2a2f' opacity='.5'/><g fill='none' stroke='#e2b64a' stroke-width='1.2' stroke-linecap='round'><path d='M0 22l12 4 8-7 10 9 7-3 13 6'/><path d='M20 19l3-12 6-7'/><path d='M30 28l-2 14 8 9-3 19'/><path d='M36 51l14-3'/></g>"))} center / cover",
     '#c9a227', {'A': '🏺', 'K': '🍵', 'Q': '🌸', 'J': '🎎'}, ink='#22201c', red='#b8322a', edge='#e2b64a', backfx='goldglow')
epic('e-aurora', 'Aurora', '#2bb39a', 'Northern lights flowing over a deep blue night.',
     'linear-gradient(180deg, rgba(43,179,154,.22), rgba(108,92,231,.12) 22%, transparent 40%), linear-gradient(#fbfdff, #eef6f8)',
     f"{url(svg("<defs><linearGradient id='a' x1='0' y1='0' x2='1' y2='0'><stop offset='0' stop-color='#2bd9a0' stop-opacity='0'/><stop offset='.5' stop-color='#2bd9a0'/><stop offset='1' stop-color='#7b6cff' stop-opacity='0'/></linearGradient></defs><rect width='50' height='70' fill='#0a1a33'/><path d='M-5 30q15-22 30-8t30-6v12q-15 6-30 0t-30 10z' fill='url(#a)' opacity='.75'/><path d='M-5 40q20-14 32-4t28-10v8q-15 10-30 6t-30 6z' fill='url(#a)' opacity='.45'/>" + ''.join(f"<circle cx='{x}' cy='{y}' r='.5' fill='#fff'/>" for x, y in ((6, 8), (18, 5), (34, 10), (44, 4), (40, 52), (10, 58), (26, 64), (46, 66))) + "<path d='M0 70l10-8 8 4 10-9 10 7 12-6v12z' fill='#06101f'/>"))} center / cover",
     '#2bb39a', {'A': '🌌', 'K': '🦌', 'Q': '❄️', 'J': '🦊'}, ink='#10283a', red='#d0365a', backfx='aurora')
epic('e-cyber', 'Cybernetic', '#19c3e6', 'Circuit traces, neon cyan nodes and robot royalty.',
     f"{url(svg("<g fill='none' stroke='#19c3e6' stroke-width='.7' opacity='.25'><path d='M0 12h10l4 4h8M50 58H40l-4-4h-8M6 70V60l4-4M44 0v10l-4 4'/></g><g fill='#19c3e6' opacity='.3'><circle cx='22' cy='16' r='1.2'/><circle cx='28' cy='54' r='1.2'/></g>", aspect='none'))} 0 0 / 100% 100% no-repeat, linear-gradient(#f4f8fa, #e4edf2)",
     f"{url(svg("<rect width='50' height='70' fill='#0b1420'/><g fill='none' stroke='#19c3e6' stroke-width='.8'><path d='M0 10h12l5 5h10l4-4h19M0 60h15l5-5h8l6 6h16M8 0v18l6 6v14M42 70V50l-6-6V30M25 25v20'/></g><g fill='#7ff3ff'><circle cx='17' cy='15' r='1.3'/><circle cx='31' cy='11' r='1.3'/><circle cx='20' cy='55' r='1.3'/><circle cx='14' cy='38' r='1.3'/><circle cx='36' cy='30' r='1.3'/></g><rect x='18' y='28' width='14' height='14' rx='2' fill='#102236' stroke='#19c3e6' stroke-width='1'/><rect x='22' y='32' width='6' height='6' fill='#19c3e6'/>"))} center / cover",
     '#19c3e6', {'A': '🔋', 'K': '🤖', 'Q': '👾', 'J': '🛰️'}, ink='#0d2330', red='#e0346b', edge='#19c3e6', glow='0 0 6px rgba(25,195,230,.45)', backfx='pulse')
epic('e-pearl', 'Mother of Pearl', '#c7c2e8', 'A pearlescent surface with soft pastel reflections.',
     'radial-gradient(ellipse at 25% 15%, rgba(255,214,232,.8), transparent 45%), radial-gradient(ellipse at 80% 70%, rgba(200,232,255,.8), transparent 50%), radial-gradient(ellipse at 60% 30%, rgba(214,255,236,.7), transparent 45%), #fbfaf8',
     f"{url(svg(''.join(f"<path d='M-5 {y}q15 -6 30 0t30 0' stroke='#fff' stroke-width='.7' fill='none' opacity='.55'/>" for y in range(6, 72, 7))))} center / cover, radial-gradient(ellipse at 30% 25%, #ffe3f1, #d9e8ff 45%, #e3fff2 70%, #c7c2e8)",
     '#b7b9c9', {'A': '🐚', 'K': '🦪', 'Q': '🧜‍♀️', 'J': '🐬'}, ink='#2e2a3d', red='#d4537a', backfx='holoshift')
epic('e-clockwork', 'Clockwork', '#a8743a', 'Bronze gears and Victorian brass, slowly turning.',
     f"{url(svg("<g opacity='.12' fill='none' stroke='#7a4f1e' stroke-width='1.2'><circle cx='42' cy='60' r='9' stroke-dasharray='2.2 1.6' stroke-width='3'/><circle cx='42' cy='60' r='5'/><circle cx='6' cy='8' r='7' stroke-dasharray='2 1.5' stroke-width='3'/></g>", aspect='none'))} 0 0 / 100% 100% no-repeat, linear-gradient(#fbf4e4, #efe2c4)",
     f"{url(svg("<defs><radialGradient id='b' cx='40%' cy='35%'><stop offset='0' stop-color='#e2b46a'/><stop offset='1' stop-color='#6b4520'/></radialGradient></defs><rect width='50' height='70' fill='url(#b)'/><g fill='none' stroke='#3e2810' stroke-width='3' stroke-dasharray='2.4 1.8'><circle cx='14' cy='18' r='9'/><circle cx='38' cy='52' r='11'/><circle cx='10' cy='58' r='6'/></g><g fill='none' stroke='#3e2810' stroke-width='1.2'><circle cx='14' cy='18' r='4'/><circle cx='38' cy='52' r='5'/><circle cx='25' cy='35' r='8'/></g><path d='M25 35l0-6M25 35l4 3' stroke='#3e2810' stroke-width='1.2'/>"))} center / cover",
     '#a8743a', {'A': '⚙️', 'K': '🎩', 'Q': '🕰️', 'J': '🔧'}, ink='#3a2410', red='#a8322a', edge='#e2b46a', backfx='gears')

# ---------------------------------------------------------------- Legendary: living decks
def legend(sid, name, color, desc, face, back, border, art, effect, effect_name, ink, red, edge, glow, backfx, spark='#fff'):
    add(id=sid, name=name, rarity='legendary', color=color, desc=desc, face=face, border=border, inline=mix(border, '#ffffff', 0.35),
        ink=ink, red=red, back=back, edge=edge, art=art, glow=glow, backfx=backfx, effect=effect, effectName=effect_name, spark=spark)

STARS = ''.join(f"<circle cx='{x}' cy='{y}' r='{r}' fill='#fff' opacity='{o}'/>" for x, y, r, o in ((5, 6, .5, .9), (44, 9, .6, .8), (12, 60, .5, .7), (40, 64, .7, .9), (30, 4, .4, .7), (3, 40, .4, .6), (47, 36, .5, .8), (20, 67, .4, .6)))
legend('l-horizon', 'Event Horizon', '#d4a640', 'A black hole ringed by gold, with orbiting stars. Your cards emerge from a cosmic portal when dealt.',
       'radial-gradient(ellipse at 50% 120%, rgba(212,166,64,.25), transparent 60%), linear-gradient(#17131f, #0b0910)',
       f"{url(svg("<rect width='50' height='70' fill='#06050a'/>" + STARS))} center / cover",
       '#d4a640', {'A': '🕳️', 'K': '🪐', 'Q': '🌠', 'J': '☄️'}, 'portal', 'Cards come out of a cosmic portal when dealt',
       '#f2d27a', '#ff8a7a', '#d4a640', '0 0 8px rgba(212,166,64,.55)', 'blackhole')
legend('l-phoenix', 'Phoenix Reborn', '#d6402b', 'A phoenix in flowing flame and molten gold. Played cards burst into embers.',
       'radial-gradient(ellipse at 50% 115%, rgba(255,120,40,.4), transparent 55%), linear-gradient(#fff8ee, #ffe6cc)',
       f"{url(svg("<defs><radialGradient id='f' cx='50%' cy='70%'><stop offset='0' stop-color='#ffd25a'/><stop offset='.45' stop-color='#ff6a1a'/><stop offset='1' stop-color='#5a0b07'/></radialGradient></defs><rect width='50' height='70' fill='url(#f)'/><g fill='#ffe08a' opacity='.9'><path d='M25 22c-6 6-16 2-22-6 8 2 14 2 18-2-6 0-12-4-14-10 6 6 12 8 18 6z'/><path d='M25 22c6 6 16 2 22-6-8 2-14 2-18-2 6 0 12-4 14-10-6 6-12 8-18 6z'/><path d='M25 18c-3 6-2 14 0 22 2-8 3-16 0-22z'/><path d='M25 40c-4 8-8 16-6 26 2-6 4-8 6-10 2 2 4 4 6 10 2-10-2-18-6-26z'/></g><circle cx='25' cy='17' r='3' fill='#fff2c4'/>"))} center / cover",
       '#e0561f', {'A': '🔥', 'K': '🦅', 'Q': '🌋', 'J': '☀️'}, 'embers', 'Played cards burst into embers',
       '#3a0d06', '#d62828', '#ffd25a', '0 0 9px rgba(255,110,30,.55)', 'flame', spark='#ffb347')
legend('l-eclipse', 'Eternal Eclipse', '#e8c15a', 'A turning sun and moon in engraved gold. Winning brings a total eclipse.',
       'radial-gradient(ellipse at 50% -10%, rgba(232,193,90,.28), transparent 60%), linear-gradient(#18203d, #0d1328)',
       f"{url(svg("<rect width='50' height='70' fill='#0d1328'/>" + STARS + "<circle cx='25' cy='35' r='9' fill='#e8c15a'/><circle cx='29' cy='33' r='8.4' fill='#0d1328'/><circle cx='25' cy='35' r='12' fill='none' stroke='#e8c15a' stroke-width='.4' opacity='.7'/>"))} center / cover",
       '#e8c15a', {'A': '🌑', 'K': '☀️', 'Q': '🌙', 'J': '⭐'}, 'eclipse', 'A total eclipse when you win',
       '#f3d78a', '#ff9b9b', '#e8c15a', '0 0 8px rgba(232,193,90,.5)', 'orbit')
legend('l-atlantis', 'Atlantis', '#22b8c4', 'A sunken kingdom of glowing sea life and silver columns. Every play sends out a ripple.',
       'linear-gradient(180deg, rgba(34,184,196,.18), transparent 35%), linear-gradient(#f5fdfd, #dff4f5)',
       f"{url(svg("<defs><linearGradient id='w' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#22b8c4'/><stop offset='1' stop-color='#063247'/></linearGradient></defs><rect width='50' height='70' fill='url(#w)'/><g fill='#cfe8ee' opacity='.85'><path d='M12 46h26l-2-4H14z'/><rect x='15' y='48' width='3' height='16'/><rect x='23.5' y='48' width='3' height='16'/><rect x='32' y='48' width='3' height='16'/><path d='M12 64h26v3H12z'/><path d='M14 42l11-7 11 7z'/></g><g fill='#7ff5ff'><circle cx='8' cy='30' r='1.2'/><circle cx='42' cy='24' r='1'/><circle cx='38' cy='38' r='.8'/><circle cx='6' cy='54' r='.9'/></g><path d='M5 22q3-3 6 0-3 3-6 0zM40 14q3-3 6 0-3 3-6 0z' fill='#ffb3e6' opacity='.85'/>"))} center / cover",
       '#22b8c4', {'A': '🔱', 'K': '🐋', 'Q': '🧜‍♀️', 'J': '🐠'}, 'ripple', 'A ripple of water follows each played card',
       '#08324a', '#d63c62', '#bfeff2', '0 0 8px rgba(34,184,196,.5)', 'bubbles', spark='#bff7ff')
legend('l-worldtree', 'World Tree', '#2f9e5b', 'An ancient tree with glowing roots and fireflies. Vines grow when you win.',
       'radial-gradient(ellipse at 50% 120%, rgba(232,193,90,.22), transparent 55%), linear-gradient(#f7fbf1, #e6f1d8)',
       f"{url(svg("<defs><radialGradient id='t' cx='50%' cy='40%'><stop offset='0' stop-color='#2f9e5b'/><stop offset='1' stop-color='#0c3a22'/></radialGradient></defs><rect width='50' height='70' fill='url(#t)'/><g fill='#e8c15a'><path d='M23 44h4l1 10h-6z'/><path d='M22 54c-6 2-10 6-14 10h4c3-3 6-5 10-6zM28 54c6 2 10 6 14 10h-4c-3-3-6-5-10-6z' opacity='.9'/></g><g fill='#6fd18a' opacity='.9'><circle cx='25' cy='28' r='14'/><circle cx='14' cy='34' r='8'/><circle cx='36' cy='34' r='8'/></g><g fill='#e8c15a' opacity='.8'><circle cx='20' cy='24' r='1'/><circle cx='30' cy='30' r='1'/><circle cx='25' cy='18' r='1'/><circle cx='15' cy='34' r='.9'/><circle cx='35' cy='36' r='.9'/></g><path d='M10 66q8-3 15 0t15 0' stroke='#e8c15a' stroke-width='.8' fill='none' opacity='.7'/>"))} center / cover",
       '#2f9e5b', {'A': '🌳', 'K': '🦌', 'Q': '🧝‍♀️', 'J': '🍃'}, 'vines', 'Vines grow when you win',
       '#173a1f', '#c23b3b', '#e8c15a', '0 0 8px rgba(111,209,138,.5)', 'fireflies', spark='#f6e58d')
legend('l-zero', 'Absolute Zero', '#8fd3ff', 'Crystalline ice and platinum frost. Your cards form out of ice when dealt.',
       'linear-gradient(160deg, rgba(255,255,255,.7), transparent 40%), linear-gradient(#f4fbff, #dcecf7)',
       f"{url(svg("<defs><linearGradient id='i' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#e8f7ff'/><stop offset='.5' stop-color='#8fd3ff'/><stop offset='1' stop-color='#3f7fb0'/></linearGradient></defs><rect width='50' height='70' fill='url(#i)'/><g fill='#fff' opacity='.45' stroke='#d9f1ff' stroke-width='.5'><path d='M25 6l10 16-10 6-10-6z'/><path d='M8 30l12 4-4 14-10-6z'/><path d='M42 30l-12 4 4 14 10-6z'/><path d='M25 40l8 10-8 14-8-14z'/></g><g stroke='#fff' stroke-width='.8' opacity='.9'>" + ''.join(f"<path d='M25 35l{9 * __import__('math').cos(a * 1.0472):.2f} {9 * __import__('math').sin(a * 1.0472):.2f}'/>" for a in range(6)) + "</g>"))} center / cover",
       '#b8c6d6', {'A': '❄️', 'K': '🐻‍❄️', 'Q': '🧊', 'J': '🐧'}, 'ice', 'Cards form out of ice crystals when dealt',
       '#0f2c44', '#c2344d', '#ffffff', '0 0 9px rgba(143,211,255,.6)', 'frost', spark='#ffffff')
legend('l-dream', 'Dreamscape', '#b79ce8', 'Floating islands and pastel clouds in a lavender sky. Played cards leave stardust.',
       'radial-gradient(ellipse at 20% 10%, rgba(255,214,240,.7), transparent 45%), radial-gradient(ellipse at 85% 80%, rgba(205,225,255,.8), transparent 50%), linear-gradient(#fbf7ff, #f0e8fb)',
       f"{url(svg("<defs><linearGradient id='d' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#b79ce8'/><stop offset='1' stop-color='#ffc8e3'/></linearGradient></defs><rect width='50' height='70' fill='url(#d)'/><g><path d='M12 34h18l-4 8h-10z' fill='#8a6bb8'/><path d='M12 34q9-6 18 0z' fill='#7ed6a0'/><path d='M30 52h12l-3 6h-6z' fill='#8a6bb8'/><path d='M30 52q6-4 12 0z' fill='#7ed6a0'/></g><g fill='#fff8ff' opacity='.9'><ellipse cx='10' cy='14' rx='8' ry='3'/><ellipse cx='16' cy='12' rx='5' ry='3'/><ellipse cx='38' cy='26' rx='7' ry='2.6'/><ellipse cx='14' cy='60' rx='8' ry='3'/></g><g fill='#fff'><path d='M40 8l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z'/><path d='M22 46l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z'/></g>"))} center / cover",
       '#b79ce8', {'A': '🌙', 'K': '🦄', 'Q': '🧚', 'J': '☁️'}, 'stardust', 'Played cards leave a trail of stardust',
       '#3b2d5c', '#d6407a', '#ffffff', '0 0 9px rgba(183,156,232,.6)', 'clouds', spark='#fff6c9')

# ---------------------------------------------------------------- Themed collections (painted backs from img/backs)
for sid, name, c in (('c-seafoam', 'Seafoam', '#7fc8b8'), ('c-burgundy', 'Burgundy', '#7a1f2b'), ('c-iceblue', 'Ice Blue', '#9dbbe6'), ('c-neon', 'Neon Purple', '#8e24aa'), ('c-cream', 'Cream', '#e9d8c4')):
    add(id=sid, name=name, rarity='common', color=c, desc='A clean solid-color deck.', face='#fffdf7', border=mix(c, '#ffffff', 0.25),
        ink='#1d1d1d', red='#d64545', back=c, edge='#ffffff')
for sid, name, accent, desc in (('u-starfield', 'Starfield', '#c9b27a', 'Rows of silver stars on midnight blue.'),
                                ('u-ivy', 'Ivy', '#3f6b35', 'Climbing ivy on cream parchment.'),
                                ('u-fleur', 'Fleur-de-lis', '#c9a24a', 'Gold fleurs-de-lis on royal burgundy.'),
                                ('u-snow', 'Snowflakes', '#2f5d9b', 'White snowflakes on winter blue.'),
                                ('u-circuit', 'Circuit Grid', '#19c3e6', 'Neon circuit traces on black.')):
    add(id=sid, name=name, rarity='uncommon', color=accent, desc=desc, face='#fffdf7', border=accent, inline=mix(accent, '#ffffff', 0.55),
        ink='#1d1d1d', red='#d64545', back=accent, edge='#ffffff')
rare('r-royalcourt', 'Royal Court', '#b8862f', 'A golden castle and a lion crest under royal banners.', "<rect width='50' height='70' fill='#1b1f4a'/>",
     'linear-gradient(#fffaf0, #f6ecd6)', "<g opacity='.14' fill='#8c1d2b'><path d='M15 40l3-10 7 6 7-6 3 10z'/><rect x='15' y='41' width='20' height='3'/></g>", '#b8862f', ink='#2a1d12')
rare('r-wintervillage', 'Winter Village', '#4a78c2', 'Snowy cottages and a stone bridge under a full moon.', "<rect width='50' height='70' fill='#1a2f5a'/>",
     'linear-gradient(#f8fbff, #e8f0fb)', "<g opacity='.14' stroke='#4a78c2' stroke-width='1.3'>" + ''.join(f"<path d='M25 23v24' transform='rotate({a} 25 35)'/>" for a in (0, 60, 120)) + "</g>", '#4a78c2', ink='#14244a')
epic('e-amber', 'Amber Resin', '#e0952a', 'Autumn leaves and blossoms sealed in glowing amber.',
     'radial-gradient(ellipse at 30% 20%, rgba(255,214,140,.55), transparent 50%), linear-gradient(#fffaf0, #fbeed6)', '#c8761c',
     '#c98a2a', {'A': '🍂', 'K': '🦁', 'Q': '🌼', 'J': '🍁'}, ink='#3a2408', red='#b3361f', edge='#f2c46a', backfx='lightshift')
epic('e-jewels', 'Crown Jewels', '#b3203a', 'Rubies, sapphires and emeralds set in gilded filigree.',
     'radial-gradient(ellipse at 50% 0, rgba(179,32,58,.12), transparent 55%), linear-gradient(#fffaf2, #f7ead8)', '#7a1424',
     '#c9a24a', {'A': '💍', 'K': '👑', 'Q': '💎', 'J': '🗡️'}, ink='#2a1018', red='#b3203a', edge='#f2d27a', backfx='lightshift')
epic('e-frozen', 'Frozen Crystal', '#8fa8e8', 'A faceted ice crystal that catches every color of light.',
     'linear-gradient(150deg, rgba(220,230,255,.8), transparent 45%), linear-gradient(#f7f9ff, #e6ecfb)', '#5a6fc0',
     '#9aa6c8', {'A': '💠', 'K': '🧊', 'Q': '❄️', 'J': '🔷'}, ink='#1e2850', red='#c93b6b', edge='#ffffff', backfx='lightshift')
legend('l-monarch', 'Divine Monarch', '#e8b93a', 'A crowned monarch in a halo of gold, flanked by lions. Played cards leave a shower of gold.',
       'radial-gradient(ellipse at 50% -10%, rgba(232,185,58,.3), transparent 60%), linear-gradient(#fffaf0, #f5e8cc)', '#2a1a4a',
       '#d4a640', {'A': '👑', 'K': '🦁', 'Q': '👸', 'J': '⚜️'}, 'stardust', 'Played cards leave a shower of gold',
       '#2a1a3a', '#b3203a', '#f2d27a', '0 0 9px rgba(232,185,58,.55)', 'lightshift', spark='#ffe08a')
legend('l-singularity', 'Singularity', '#e04fd8', 'A black hole swirling in neon pink and cyan. Your cards are pulled out of the void when dealt.',
       'radial-gradient(ellipse at 50% 120%, rgba(224,79,216,.25), transparent 60%), linear-gradient(#17112a, #0b0816)', '#0b0816',
       '#e04fd8', {'A': '🌀', 'K': '🪐', 'Q': '💫', 'J': '☄️'}, 'portal', 'Cards are pulled out of the void when dealt',
       '#f2d0ff', '#ff6fa8', '#e04fd8', '0 0 9px rgba(224,79,216,.55)', 'pulse', spark='#7ff3ff')

def _koi(kid, body, patches, fin):
    return (f"<g id='{kid}'><path d='M-7 0L-11.5 -3.4Q-10.2 0 -11.5 3.4Z' fill='{fin}' opacity='.9'><animateTransform attributeName='transform' type='rotate' values='-18 -7 0;18 -7 0;-18 -7 0' dur='.9s' repeatCount='indefinite'/></path>"
            f"<ellipse cx='0' cy='-2.9' rx='1.6' ry='.8' fill='{fin}' opacity='.8' transform='rotate(-30 0 -2.9)'/><ellipse cx='0' cy='2.9' rx='1.6' ry='.8' fill='{fin}' opacity='.8' transform='rotate(30 0 2.9)'/>"
            f"<path d='M7 0C6 -2.4 2.4 -3 -1.6 -2.5C-4.6 -2 -6.6 -1 -7.4 0C-6.6 1 -4.6 2 -1.6 2.5C2.4 3 6 2.4 7 0Z' fill='{body}'/>{patches}"
            "<circle cx='5' cy='-1' r='.35' fill='#111'/><circle cx='5' cy='1' r='.35' fill='#111'/></g>")
KOI_SVG = ("<defs><radialGradient id='w' cx='50%' cy='45%' r='75%'><stop offset='0' stop-color='#1f6f8b'/><stop offset='.6' stop-color='#123f63'/><stop offset='1' stop-color='#081c33'/></radialGradient>"
           + _koi('k1', '#fffaf2', "<path d='M4.6 -1.6C3 -2.4 1 -1.6 .4 0C1 1.4 3.2 1.8 4.4 .8Z' fill='#e8482a'/><path d='M-1 -2.2C-3 -1.6 -4 .2 -2.6 1.4C-1 2 .2 .4 -1 -2.2Z' fill='#e8482a'/>", '#fff2e6')
           + _koi('k2', '#f2a91a', "<path d='M5 -1.4C3.6 -2.2 2 -1.6 1.6 0C2 1.4 3.6 1.8 4.8 .8Z' fill='#ffd76a'/><path d='M-3 -1.8L-1 -2.2-2 1.8z' fill='#ffd76a' opacity='.7'/>", '#ffcf5a')
           + _koi('k3', '#ffffff', "<circle cx='2' cy='-1' r='.9' fill='#1b1b22'/><circle cx='-2.6' cy='.8' r='1' fill='#1b1b22'/><path d='M4.8 -1.2C3.8 -1.8 2.8 -1.2 3 0C3.4 1 4.6 1.2 5.2 .4Z' fill='#e8482a'/>", '#f4f4f4')
           + "</defs><rect width='50' height='70' fill='url(#w)'/>"
           + ''.join(f"<ellipse cx='{x}' cy='{y}' rx='{r}' ry='{r * .55}' fill='none' stroke='#9fe3ee' stroke-width='.35' opacity='0'><animate attributeName='rx' values='{r * .3};{r}' dur='{d}s' begin='{b}s' repeatCount='indefinite'/><animate attributeName='ry' values='{r * .17};{r * .55}' dur='{d}s' begin='{b}s' repeatCount='indefinite'/><animate attributeName='opacity' values='.7;0' dur='{d}s' begin='{b}s' repeatCount='indefinite'/></ellipse>" for x, y, r, d, b in ((14, 22, 8, 4, 0), (36, 48, 9, 5, 1.6), (30, 16, 6, 3.6, 2.4)))
           + "<g opacity='.95'><circle cx='6' cy='8' r='6.2' fill='#2f7a4f'/><path d='M6 8L12.4 5.6L11.6 9.6Z' fill='#123f63'/><circle cx='45' cy='63' r='6.6' fill='#2f7a4f'/><path d='M45 63L38.6 60.6L39.4 64.6Z' fill='#123f63'/><circle cx='44' cy='12' r='3.6' fill='#3d8f5c'/><path d='M44 12L47.6 10L47.4 13Z' fill='#123f63'/></g>"
           + "".join(f"<g transform='translate({x} {y}) scale({k})'>" + ''.join(f"<ellipse cx='0' cy='-2.6' rx='1.3' ry='2.8' fill='{c}' transform='rotate({a})'/>" for a, c in ((0, '#ffd1dc'), (60, '#ffc0cf'), (120, '#ffd1dc'), (180, '#ffc0cf'), (240, '#ffd1dc'), (300, '#ffc0cf'))) + "<circle r='1.2' fill='#ffd76a'/></g>" for x, y, k in ((8, 9, .85), (43, 62, .9)))
           + ''.join(f"<g><animateMotion dur='{d}s' repeatCount='indefinite' rotate='auto' path='{pth}'/><use href='#{kid}' transform='scale(1.2)'/></g>" for kid, d, pth in (
               ('k1', 16, 'M12 56C2 40 12 14 25 14C40 15 47 38 38 54C30 64 18 64 12 56Z'),
               ('k2', 12, 'M35 16C44 26 41 43 30 43C17 42 11 27 19 18C25 11 30 11 35 16Z'),
               ('k3', 19, 'M25 62C10 61 8 50 15 42C24 33 41 36 41 49C41 58 34 63 25 62Z')))
           + "<rect x='1.6' y='1.6' width='46.8' height='66.8' rx='3.4' fill='none' stroke='#e2b64a' stroke-width='1.3'/><rect x='3.4' y='3.4' width='43.2' height='63.2' rx='2.4' fill='none' stroke='#e2b64a' stroke-width='.4' opacity='.8'/>"
           + ''.join(f"<path d='M{x} {y}l2 -2 2 2 -2 2z' fill='#e2b64a'/>" for x, y in ((23, 1.6), (23, 68.4))))
legend('l-koi', 'Koi Pond', '#e8482a', 'Living koi swim across the back of every card. Each play sends a ripple across the pond.',
       'radial-gradient(ellipse at 50% 120%, rgba(31,111,139,.25), transparent 55%), linear-gradient(#f6fbfb, #e2f1f2)',
       f"{url(svg(KOI_SVG))} center / cover no-repeat, #123f63",
       '#d4a640', {'A': '🐟', 'K': '🐉', 'Q': '🪷', 'J': '🎐'}, 'ripple', 'Each play sends a ripple across the pond',
       '#10283a', '#d63a2a', '#e2b64a', '0 0 9px rgba(232,72,42,.45)', 'lightshift', spark='#ffd76a')

rare('r-forest', 'Forest Floor', '#5f7a3a', 'Toadstools, ferns and squirrels in a storybook woodland.', "<rect width='50' height='70' fill='#efe4c8'/>",
     'linear-gradient(#fdfaf0, #f3ecd6)', "<g opacity='.14'><path d='M17 40q8-12 16 0z' fill='#b5432a'/><rect x='23' y='40' width='4' height='8' fill='#8a7a5a'/></g>", '#5f7a3a', ink='#2a2a14')
epic('e-sugar', 'Sugar Glass', '#e7a6e8', 'Iridescent spun-sugar glass in pastel pink and lilac.',
     'radial-gradient(ellipse at 25% 15%, rgba(255,200,240,.7), transparent 45%), radial-gradient(ellipse at 80% 80%, rgba(210,200,255,.7), transparent 50%), #fffafd', '#e7a6e8',
     '#d9a6e0', {'A': '🍬', 'K': '🍭', 'Q': '🧁', 'J': '🍡'}, ink='#4a2a4a', red='#d6407a', edge='#ffffff', backfx='lightshift')

# names that match the painted collections
for s in SKINS:
    s['name'] = {'u-seigaiha': 'Ocean Waves', 'r-woodland': 'Woodland'}.get(s['id'], s['name'])
    if s['id'] == 'u-seigaiha': s['desc'] = 'Rolling seigaiha waves in deep sea blue.'
# painted card backs: one image per deck in img/backs (paths are relative to css/skins.css)
BACK_IMG = {f[:-5] for f in os.listdir(os.path.join(ROOT, 'img', 'backs')) if f.endswith('.webp') and '-fish' not in f}
for s in SKINS:
    if s['id'] in BACK_IMG:
        s['back'] = f"url('../img/backs/{s['id']}.webp') center / cover no-repeat, {s['color']}"
        if s.get('backfx'): s['backfx'] = 'koiswim' if s['id'] == 'l-koi' else 'sheen'
ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary']
SKINS.sort(key=lambda s: ORDER.index(s['rarity']))

# ---------------------------------------------------------------- odds: 50 / 30 / 14 / 5 / 1 by rarity
SHARE = {'common': 50, 'uncommon': 30, 'rare': 14, 'epic': 5, 'legendary': 1}
COUNT = {r: sum(1 for s in SKINS if s['rarity'] == r) for r in SHARE}
for s in SKINS:
    s['weight'] = round(SHARE[s['rarity']] * 840 / COUNT[s['rarity']])

# ---------------------------------------------------------------- CSS
F = ':is(.card:not(.back):not(.joker), .gcard:not(.wild):not(.lvl):not(.jk))'
B = ':is(.card.back, .gd-bk)'
css = ["/* Generated by tools/build_skins.py: edit the catalog there, not this file. */",
       '[data-skin="classic"] { --sk-face: #fffdf7; --sk-border: #d8d2c2; --sk-ink: #1d1d1d; --sk-red: #d64545; --sk-back: repeating-linear-gradient(45deg, #7a2323 0 4px, #8e2f2f 4px 8px); --sk-edge: #fff; }',
       f'[data-skin]:not([data-skin="classic"]) {F} {{ background: var(--sk-face); border-color: var(--sk-border); color: var(--sk-ink); box-shadow: 0 2px 5px rgba(0,0,0,.35), inset 0 0 0 1.5px var(--sk-inline, transparent), var(--sk-glow, 0 0 0 transparent); }}',
       '[data-skin]:not([data-skin="classic"]) :is(.card.red:not(.back):not(.joker), .gcard.red:not(.wild):not(.lvl):not(.jk)) { color: var(--sk-red); }',
       f'[data-skin]:not([data-skin="classic"]) {B} {{ background: var(--sk-back); border-color: var(--sk-edge); }}',
       '[data-skin]:not([data-skin="classic"]) .card.back { position: relative; overflow: hidden; }',
       '[data-skin]:not([data-skin="classic"]) .hideable :is(.card, .gcard)::after { background: var(--sk-back); box-shadow: inset 0 0 0 3px var(--sk-edge); }',
       ]
for s in SKINS:
    v = [f"--sk-face: {s['face']}", f"--sk-border: {s['border']}", f"--sk-ink: {s['ink']}", f"--sk-red: {s['red']}",
         f"--sk-back: {s['back']}", f"--sk-edge: {s['edge']}"]
    if s.get('inline'): v.append(f"--sk-inline: {s['inline']}")
    if s.get('glow'): v.append(f"--sk-glow: {s['glow']}")
    if s.get('spark'): v.append(f"--sk-spark: {s['spark']}")
    if s.get('art'):
        for k, a in art_for(s['id']).items(): v.append(f"--art-{k}: {url(a)}")
    css.append(f'[data-skin="{s["id"]}"] {{ ' + '; '.join(v) + '; }')

ART = [s['id'] for s in SKINS if s.get('art')]
EPIC = [s['id'] for s in SKINS if s['rarity'] == 'epic']
LEG = [s['id'] for s in SKINS if s['rarity'] == 'legendary']
sk = lambda ids: ':is(' + ', '.join(f'[data-skin="{i}"]' for i in ids) + ')'
# court art: replaces the big suit on aces and face cards (playing cards use data-c; Guandan cards end in 11-14)
for rank, gd in (('A', '14'), ('K', '13'), ('Q', '12'), ('J', '11')):
    extra = ':not(.joker)' if rank == 'J' else ''
    css.append(f"{sk(ART)} :is(.card[data-c^='{rank}']:not(.back){extra}, .gcard[data-id$='{gd}']) .cs {{ color: transparent; font-size: calc(var(--w) * .6); right: 1px; bottom: 0; }}")
    css.append(f"{sk(ART)} :is(.card[data-c^='{rank}']:not(.back){extra}, .gcard[data-id$='{gd}']) .cs::before {{ content: ''; position: absolute; right: 0; bottom: 1px; width: calc(var(--w) * .7); height: calc(var(--w) * .8); background: var(--art-{rank}) center bottom / contain no-repeat; filter: drop-shadow(0 1px 1px rgba(0,0,0,.25)); transform-origin: 50% 100%; }}")
# Epic: a slow, soft shimmer on the faces and a gentle light shift on the backs
css.append(f"{sk(EPIC)} {F}::before {{ content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; background: linear-gradient(115deg, transparent 40%, rgba(255,255,255,.38) 50%, transparent 60%) 0 0 / 300% 100%; background-position: 150% 0; animation: skShimmer 9s ease-in-out infinite; }}")
# Legendary: a brighter, quicker sheen, bobbing sparkling court art, glowing edges
css.append(f"{sk(LEG)} {F}::before {{ content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; background: linear-gradient(115deg, transparent 38%, rgba(255,255,255,.65) 48%, rgba(255,255,255,.2) 52%, transparent 62%) 0 0 / 300% 100%; background-position: 150% 0; animation: skShimmer 4.5s ease-in-out infinite; }}")
css.append(f"{sk(LEG)} :is(.card, .gcard) .cs::before {{ animation: skBob 2.4s ease-in-out infinite; }}")
css.append(f"{sk(LEG)} :is(.card[data-c^='A'], .card[data-c^='K'], .card[data-c^='Q'], .card[data-c^='J']:not(.joker), .gcard[data-id$='14'], .gcard[data-id$='13'], .gcard[data-id$='12'], .gcard[data-id$='11']):not(.back) .cs::after {{ content: '✦'; position: absolute; right: 62%; bottom: 70%; font-size: calc(var(--w) * .2); color: var(--sk-spark, #fff); text-shadow: 0 0 4px var(--sk-spark, #fff); animation: skTwinkle 2.6s ease-in-out infinite; }}")
# animated back layers
BACKFX = {
    'holoshift': ("background: inherit; background-size: 100% 100%, 300% 300%; animation: skHoloShift 10s linear infinite; inset: 0;", ''),
    'lightshift': ("background: radial-gradient(circle at 30% 20%, rgba(255,240,200,.55), transparent 45%); animation: skLightShift 8s ease-in-out infinite alternate; inset: 0;", ''),
    'goldglow': ("background: radial-gradient(ellipse at 40% 35%, rgba(226,182,74,.35), transparent 55%); animation: skPulse 5s ease-in-out infinite; inset: 0;", ''),
    'aurora': ("background: linear-gradient(100deg, transparent 20%, rgba(43,217,160,.35) 40%, rgba(123,108,255,.3) 55%, transparent 75%) 0 0 / 250% 100%; animation: skAurora 9s ease-in-out infinite alternate; inset: 0;", ''),
    'pulse': ("background: radial-gradient(circle at 50% 50%, rgba(127,243,255,.35), transparent 40%); animation: skPulse 3s ease-in-out infinite; inset: 0;", ''),
    'gears': ("inset: 18% 10%; background: " + url("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'><g fill='none' stroke='#3e2810' stroke-width='3' stroke-dasharray='2.6 2'><circle cx='20' cy='20' r='14'/></g><circle cx='20' cy='20' r='6' fill='none' stroke='#3e2810' stroke-width='1.5'/></svg>") + " center / contain no-repeat; opacity: .55; animation: skSpin 24s linear infinite;", ''),
    'blackhole': ("inset: -30%; border-radius: 50%; background: radial-gradient(circle, #000 0 15%, rgba(0,0,0,.9) 18%, transparent 21%), conic-gradient(from 0deg, transparent, rgba(232,193,90,.9) 12%, transparent 24%, rgba(255,226,150,.6) 40%, transparent 52%, rgba(232,193,90,.85) 70%, transparent 82%, rgba(255,240,200,.5) 92%, transparent); -webkit-mask: radial-gradient(circle, #000 0 40%, transparent 42%); mask: radial-gradient(circle, #000 0 40%, transparent 42%); animation: skSpin 7s linear infinite;", ''),
    'flame': ("inset: 0; background: radial-gradient(ellipse at 50% 85%, rgba(255,220,120,.6), transparent 55%); animation: skFlicker 1.6s ease-in-out infinite;", ''),
    'orbit': ("inset: 14%; border-radius: 50%; border: 1px dashed rgba(232,193,90,.7); background: radial-gradient(circle at 50% 0, #ffe9a8 0 4%, transparent 5%), radial-gradient(circle at 50% 100%, #d7def0 0 3.5%, transparent 4.5%); animation: skSpin 16s linear infinite;", ''),
    'bubbles': ("inset: 0; background: radial-gradient(circle, rgba(191,247,255,.7) 0 1.4px, transparent 2px) 0 0 / 14px 22px, radial-gradient(circle, rgba(191,247,255,.5) 0 1px, transparent 1.6px) 7px 9px / 18px 26px; animation: skRise 6s linear infinite;", ''),
    'fireflies': ("inset: 0; background: radial-gradient(circle, rgba(246,229,141,.9) 0 1.2px, transparent 2.5px) 3px 4px / 17px 21px, radial-gradient(circle, rgba(246,229,141,.7) 0 1px, transparent 2px) 11px 13px / 23px 19px; animation: skFireflies 3.4s ease-in-out infinite alternate;", ''),
    'frost': ("inset: 0; background: linear-gradient(120deg, transparent 35%, rgba(255,255,255,.75) 47%, transparent 58%) 0 0 / 300% 100%; animation: skShimmer 5s ease-in-out infinite;", ''),
    'koiswim': ("inset: 0; background: url('../img/backs/l-koi-fish.webp') 50% 49.5% / 92% auto no-repeat; animation: skSpin 36s linear infinite;", ''),
    'sheen': ("inset: 0; background: linear-gradient(115deg, transparent 38%, rgba(255,255,255,.45) 48%, transparent 58%) 0 0 / 300% 100%; animation: skShimmer 6s ease-in-out infinite;", ''),
    'clouds': ("inset: 0; background: radial-gradient(ellipse 30% 9% at 50% 50%, rgba(255,250,255,.85), transparent 70%) 0 30% / 60px 100% repeat-x, radial-gradient(ellipse 25% 7% at 50% 50%, rgba(255,250,255,.6), transparent 70%) 0 78% / 46px 100% repeat-x; animation: skDrift 14s linear infinite;", ''),
}
for s in SKINS:
    fx = s.get('backfx')
    if not fx: continue
    rule, _ = BACKFX[fx]
    css.append(f'[data-skin="{s["id"]}"] .card.back::before {{ content: ""; position: absolute; pointer-events: none; {rule} }}')
css += [
    '@keyframes skShimmer { 0%, 45% { background-position: 150% 0; } 100% { background-position: -50% 0; } }',
    '@keyframes skBob { 50% { transform: translateY(-1.5px); } }',
    '@keyframes skTwinkle { 0%, 100% { opacity: 0; transform: scale(.4); } 45% { opacity: 1; transform: scale(1.1) rotate(25deg); } 60% { opacity: 0; } }',
    '@keyframes skEdge { 50% { box-shadow: 0 2px 5px rgba(0,0,0,.35), inset 0 0 0 1.5px var(--sk-inline, transparent), var(--sk-glow, 0 0 0 transparent); filter: brightness(1.06); } }',
    '@keyframes skHoloShift { to { background-position: 0 0, 300% 0; } }',
    '@keyframes skLightShift { from { transform: translate(-10%, -6%); } to { transform: translate(18%, 30%); } }',
    '@keyframes skPulse { 50% { opacity: .35; } }',
    '@keyframes skAurora { from { background-position: 0 0; } to { background-position: 100% 0; } }',
    '@keyframes skSpin { to { transform: rotate(360deg); } }',
    '@keyframes skFlicker { 0%, 100% { opacity: .85; transform: scaleY(1); } 30% { opacity: 1; transform: scaleY(1.06); } 60% { opacity: .7; transform: scaleY(.97); } }',
    '@keyframes skRise { to { background-position: 0 -110px, 7px -121px; } }',
    '@keyframes skFireflies { from { opacity: .4; transform: translate(0, 0); } to { opacity: 1; transform: translate(3px, -4px); } }',
    '@keyframes skDrift { to { background-position: 60px 30%, -46px 78%; } }',
    '@media (prefers-reduced-motion: reduce) { [data-skin] :is(.card, .gcard), [data-skin] :is(.card, .gcard)::before, [data-skin] .cs::before, [data-skin] .cs::after { animation: none !important; } }',
]
open(os.path.join(ROOT, 'css', 'skins.css'), 'w').write('\n'.join(css) + '\n')

# ---------------------------------------------------------------- JS catalog
ICON = {'l-koi': '🐟', 'c-cream': '🍦', 'r-forest': '🍄', 'e-sugar': '🍬', 'c-seafoam': '🌊', 'c-burgundy': '🍷', 'c-iceblue': '🧊', 'c-neon': '🟪', 'u-starfield': '✨', 'u-ivy': '🍃', 'u-fleur': '⚜️', 'u-snow': '❄️', 'u-circuit': '🔌', 'r-royalcourt': '🏰', 'r-wintervillage': '🏘️', 'c-crimson': '🟥', 'c-midnight': '🌑', 'c-sage': '🌿', 'c-lavender': '💜', 'c-ocean': '🟦', 'c-peach': '🍑', 'c-matcha': '🍵',
        'c-rose': '🌷', 'c-espresso': '☕', 'c-ivory': '🤍', 'c-butter': '🧈', 'c-slate': '🩶',
        'u-checker': '♟️', 'u-waves': '〰️', 'u-blossom': '🌸', 'u-argyle': '🔷', 'u-terrazzo': '🪨', 'u-deco': '🎷', 'u-seigaiha': '🎐', 'u-gingham': '🧺', 'u-topo': '🗺️',
        'r-koi': '🎏', 'r-woodland': '🍄', 'r-moonlit': '🌙', 'r-deepsea': '🐙', 'r-strawberry': '🍓', 'r-wildwest': '🌵', 'r-retro': '🌆', 'r-porcelain': '🏺'}
EMOJI = {'common': '🎨', 'uncommon': '🧩', 'rare': '🖼️', 'epic': '💠', 'legendary': '🌟'}
js_skins = [{'id': 'classic', 'name': 'Classic', 'rarity': 'common', 'color': '#8e2f2f', 'emoji': '🃏', 'free': True, 'desc': 'The original Card Night deck.'}]
for s in SKINS:
    e = ICON.get(s['id']) or s.get('art', {}).get('A') or EMOJI[s['rarity']]
    item = {'id': s['id'], 'name': s['name'], 'rarity': s['rarity'], 'color': s['color'], 'emoji': e, 'weight': s['weight'], 'desc': s['desc']}
    if s.get('effect'): item['effect'] = s['effect']; item['effectName'] = s['effectName']
    js_skins.append(item)
js = ("// Generated by tools/build_skins.py: edit the catalog there, not this file.\n"
      "export const RARITY = {\n"
      "  common: { label: 'Common', color: '#3d8bff' },\n  uncommon: { label: 'Uncommon', color: '#2fbf5b' },\n"
      "  rare: { label: 'Rare', color: '#e5484d' },\n  epic: { label: 'Epic', color: '#a35bff' },\n  legendary: { label: 'Legendary', color: '#ffbf2e' },\n};\n"
      "export const SKINS = " + json.dumps(js_skins, ensure_ascii=False, indent=1) + ";\n")
open(os.path.join(ROOT, 'js', 'skins.js'), 'w').write(js)

# ---------------------------------------------------------------- SQL for the server catalog
sql = "delete from public.cg_skins;\ninsert into public.cg_skins (id, rarity, weight) values\n" + ',\n'.join(f"  ('{s['id']}','{s['rarity']}',{s['weight']})" for s in SKINS) + ";\n"
open(os.path.join(ROOT, 'tools', 'skins.sql'), 'w').write(sql)
print(len(SKINS), 'skins;', {r: COUNT[r] for r in SHARE}, 'css', len('\n'.join(css)) // 1024, 'KB')
