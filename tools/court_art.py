"""Illustrated court cards for Epic and Legendary decks (no emoji).

Each deck gets a theme: colors, a headwear style and an ace emblem. From that we draw
  K  a crowned king with a beard and an ermine collar
  Q  a queen with long hair and a tiara
  J  a jack in a feathered cap
  A  a round emblem medallion
as small flat-illustration portraits in an arched frame, sized to sit where the big suit is.
"""

VB = "0 0 40 46"


def _frame(t):
    # arched portrait frame
    return (f"<path d='M3 45V17A17 17 0 0 1 37 17V45Z' fill='{t['bg']}' stroke='{t['trim']}' stroke-width='1.6'/>"
            f"<path d='M5.5 45V17.5A14.5 14.5 0 0 1 34.5 17.5V45' fill='none' stroke='{t['trim']}' stroke-width='.5' opacity='.7'/>")


def _bust(t, collar):
    robe, trim = t['robe'], t['trim']
    s = (f"<path d='M5 45C5 35 11 30.5 20 30.5S35 35 35 45Z' fill='{robe}'/>"
         f"<path d='M20 30.5L15 45M20 30.5L25 45' stroke='{t['robe2']}' stroke-width='1.2' opacity='.6'/>")
    if collar == 'ermine':
        s += (f"<path d='M9 36Q20 41 31 36L31 39Q20 44 9 39Z' fill='#fbf6ea'/>"
              + ''.join(f"<path d='M{x} 38.2l.6 1.4-.6 .9-.6-.9z' fill='#2a2226'/>" for x in (12, 16, 20, 24, 28)))
    elif collar == 'gown':
        s += f"<path d='M12 33Q20 39 28 33' fill='none' stroke='{trim}' stroke-width='1.6'/><circle cx='20' cy='37.6' r='1.4' fill='{t['gem']}' stroke='{trim}' stroke-width='.5'/>"
    else:  # tunic
        s += f"<path d='M14 32L20 38L26 32' fill='none' stroke='{trim}' stroke-width='1.4'/><path d='M20 38V45' stroke='{trim}' stroke-width='1'/>"
    return s


def _head(t, beard=False, long_hair=False, fringe=False):
    skin, hair = t['skin'], t['hair']
    s = ''
    if long_hair:
        s += f"<path d='M12 18C11 28 10 33 13 36L27 36C30 33 29 28 28 18Z' fill='{hair}'/>"
    s += f"<rect x='17.5' y='25' width='5' height='6' rx='2' fill='{skin}'/>"
    s += f"<ellipse cx='20' cy='19.5' rx='6.6' ry='7.4' fill='{skin}'/>"
    if t.get('visor'):  # robot royalty: a glowing visor instead of eyes
        s += f"<rect x='14' y='17' width='12' height='4.2' rx='2.1' fill='#0b1420'/><rect x='15' y='18.2' width='10' height='1.8' rx='.9' fill='{t['gem']}'/>"
    else:
        s += f"<circle cx='17.6' cy='19.6' r='.9' fill='#2a1d1d'/><circle cx='22.4' cy='19.6' r='.9' fill='#2a1d1d'/>"
        s += "<ellipse cx='16' cy='22.2' rx='1.4' ry='.8' fill='#ff9aa8' opacity='.55'/><ellipse cx='24' cy='22.2' rx='1.4' ry='.8' fill='#ff9aa8' opacity='.55'/>"
        s += "<path d='M18.6 23q1.4 1.1 2.8 0' stroke='#7a3b3b' stroke-width='.7' fill='none' stroke-linecap='round'/>"
    # hair on top
    if long_hair:
        s += f"<path d='M13.4 18.5C13.4 12 17 11 20 11S26.6 12 26.6 18.5C25 15.5 22.5 14.6 20 14.6S15 15.5 13.4 18.5Z' fill='{hair}'/>"
    elif fringe:
        s += f"<path d='M13.4 19C13.2 13 16.6 11.4 20 11.4S26.8 13 26.6 19C25.6 16.4 24 15.6 22 16.6C20.6 15.4 18 15.6 16.6 16.8C15.4 16 14.2 17 13.4 19Z' fill='{hair}'/>"
    else:
        s += f"<path d='M13.4 18C13.6 13 16.6 11.6 20 11.6S26.4 13 26.6 18C25 16 22.8 15.6 20 15.6S15 16 13.4 18Z' fill='{hair}'/>"
    if beard and not t.get('visor'):
        s += f"<path d='M14 21C14.5 27.5 17 29.5 20 29.5S25.5 27.5 26 21C24.6 24 22.6 25 20 25S15.4 24 14 21Z' fill='{hair}'/>"
        s += f"<path d='M18.4 24.4q1.6 .9 3.2 0' stroke='{t['skin']}' stroke-width='.8' fill='none'/>"
    return s


# ---- headwear: crowns for kings, tiaras for queens, a badge on the jack's cap ----
def _crown(t, kind, scale=1.0, y=12.6):
    g, gem = t['metal'], t['gem']
    w = 13 * scale
    x0 = 20 - w / 2
    if kind == 'sun':
        rays = ''.join(f"<path d='M20 {y - 1}l0 -{5 * scale}' stroke='{g}' stroke-width='1.3' stroke-linecap='round' transform='rotate({a} 20 {y + 2})'/>" for a in (-60, -30, 0, 30, 60))
        return rays + f"<path d='M{x0} {y}A{w / 2} {w / 2.4} 0 0 1 {x0 + w} {y}Z' fill='{g}'/><circle cx='20' cy='{y - 1.6}' r='1.3' fill='{gem}'/>"
    if kind == 'moon':
        return f"<path d='M{x0} {y}A{w / 2} 3 0 0 1 {x0 + w} {y}' fill='none' stroke='{g}' stroke-width='1.2'/><path d='M21.8 {y - 7}a3.4 3.4 0 1 0 0 6.2a2.7 2.7 0 1 1 0 -6.2z' fill='{g}'/>"
    if kind == 'flame':
        return (f"<path d='M{x0} {y}C{x0} {y - 4} {x0 + 2} {y - 5} {x0 + 3} {y - 7}C{x0 + 4} {y - 4} {x0 + 5} {y - 4} {x0 + 6.5} {y - 8.5}"
                f"C{x0 + 8} {y - 4} {x0 + 9} {y - 4} {x0 + 10} {y - 7}C{x0 + 11} {y - 5} {x0 + w} {y - 4} {x0 + w} {y}Z' fill='{g}'/>"
                f"<path d='M{x0 + 4} {y}C{x0 + 4} {y - 2.5} {x0 + 5.5} {y - 3} {x0 + 6.5} {y - 5.5}C{x0 + 7.5} {y - 3} {x0 + 9} {y - 2.5} {x0 + 9} {y}Z' fill='{gem}'/>")
    if kind == 'trident':
        return (f"<rect x='{x0}' y='{y - 2}' width='{w}' height='2.4' rx='1' fill='{g}'/>"
                + ''.join(f"<path d='M{x} {y - 2}V{y - 7.5}l-1.2 1.6M{x} {y - 7.5}l1.2 1.6' stroke='{g}' stroke-width='1.2' fill='none' stroke-linecap='round'/>" for x in (x0 + 2, 20, x0 + w - 2))
                + f"<circle cx='20' cy='{y - .8}' r='.9' fill='{gem}'/>")
    if kind == 'leaf':
        leaves = ''.join(f"<ellipse cx='{20 + dx}' cy='{y - 2.2 - abs(dx) * -0.05}' rx='1.5' ry='3' fill='{g}' transform='rotate({dx * 9} {20 + dx} {y - 2})'/>" for dx in (-5, -3, -1, 1, 3, 5))
        return f"<path d='M{x0} {y}Q20 {y - 2.5} {x0 + w} {y}' stroke='{t['robe2']}' stroke-width='1.2' fill='none'/>" + leaves + f"<circle cx='20' cy='{y - 3.6}' r='1.1' fill='{gem}'/>"
    if kind == 'ice':
        pts = [(x0, y), (x0 + 1.5, y - 4), (x0 + 3.5, y - 1.5), (x0 + 5, y - 7), (20, y - 2), (x0 + w - 5, y - 7), (x0 + w - 3.5, y - 1.5), (x0 + w - 1.5, y - 4), (x0 + w, y)]
        return (f"<path d='M{' L'.join(f'{a:.1f} {b:.1f}' for a, b in pts)}Z' fill='{g}' stroke='#ffffff' stroke-width='.5' stroke-linejoin='round'/>"
                f"<path d='M{x0 + 5} {y - 6}L{x0 + 5} {y}M{x0 + w - 5} {y - 6}L{x0 + w - 5} {y}' stroke='#fff' stroke-width='.5' opacity='.8'/>")
    if kind == 'star':
        return (f"<path d='M{x0} {y}A{w / 2} 3 0 0 1 {x0 + w} {y}' fill='none' stroke='{g}' stroke-width='1.3'/>"
                f"<path d='M20 {y - 9}l1.3 2.7 3 .4-2.2 2 .6 3-2.7-1.5-2.7 1.5.6-3-2.2-2 3-.4z' fill='{g}'/>"
                f"<circle cx='{x0 + 1.5}' cy='{y - 4}' r='.8' fill='{gem}'/><circle cx='{x0 + w - 1.5}' cy='{y - 4}' r='.8' fill='{gem}'/>")
    if kind == 'ring':
        return (f"<path d='M{x0 + 1} {y}l1 -5 3 3 2 -5 2 5 3 -3 1 5z' fill='{g}'/>"
                f"<ellipse cx='20' cy='{y - 3.5}' rx='{w / 2 + 2.5}' ry='1.8' fill='none' stroke='{gem}' stroke-width='1' transform='rotate(-12 20 {y - 3.5})'/>")
    if kind == 'gear':
        teeth = ''.join(f"<rect x='19.2' y='{y - 10}' width='1.6' height='2.4' fill='{g}' transform='rotate({a} 20 {y - 5.5})'/>" for a in range(0, 360, 45))
        return f"<rect x='{x0}' y='{y - 2.2}' width='{w}' height='2.6' rx='1' fill='{g}'/>" + teeth + f"<circle cx='20' cy='{y - 5.5}' r='3.6' fill='{g}'/><circle cx='20' cy='{y - 5.5}' r='1.5' fill='{t['robe']}'/>"
    if kind == 'antler':
        return (f"<path d='M{x0} {y}Q20 {y - 2.5} {x0 + w} {y}' stroke='{g}' stroke-width='1.4' fill='none'/>"
                f"<path d='M15 {y - 1}C13 {y - 4} 12 {y - 6} 12.5 {y - 9}M13.3 {y - 5}L10.8 {y - 6.2}M25 {y - 1}C27 {y - 4} 28 {y - 6} 27.5 {y - 9}M26.7 {y - 5}L29.2 {y - 6.2}' stroke='{g}' stroke-width='1.3' fill='none' stroke-linecap='round'/>")
    if kind == 'shell':
        ribs = ''.join(f"<path d='M20 {y}L{20 + dx} {y - 6.5}' stroke='{t['robe2']}' stroke-width='.5'/>" for dx in (-4, -2, 0, 2, 4))
        return f"<path d='M14.5 {y}C14.5 {y - 9} 25.5 {y - 9} 25.5 {y}Z' fill='{g}'/>" + ribs + f"<circle cx='20' cy='{y + .4}' r='1' fill='{gem}'/>"
    if kind == 'rainbow':
        arcs = ''.join(f"<path d='M{20 - r} {y}A{r} {r} 0 0 1 {20 + r} {y}' stroke='{c}' stroke-width='1.2' fill='none'/>" for r, c in ((7, '#ff7eb6'), (5.8, '#ffd36b'), (4.6, '#7ee0a8'), (3.4, '#7eb6ff')))
        return arcs + f"<path d='M20 {y - 9.5}l1.4 2-1.4 2-1.4-2z' fill='#fff' stroke='{g}' stroke-width='.4'/>"
    if kind == 'halo':
        return f"<ellipse cx='20' cy='{y - 4}' rx='7' ry='2' fill='none' stroke='{g}' stroke-width='1.4'/>"
    # classic crown with jewels
    pts = f"M{x0} {y}L{x0} {y - 5.5}L{x0 + w * .22} {y - 2.6}L20 {y - 7.5}L{x0 + w * .78} {y - 2.6}L{x0 + w} {y - 5.5}L{x0 + w} {y}Z"
    return (f"<path d='{pts}' fill='{g}' stroke='{t['trim']}' stroke-width='.4' stroke-linejoin='round'/>"
            f"<circle cx='20' cy='{y - 2}' r='1.2' fill='{gem}'/><circle cx='{x0 + 1.6}' cy='{y - 1.6}' r='.7' fill='{gem}'/><circle cx='{x0 + w - 1.6}' cy='{y - 1.6}' r='.7' fill='{gem}'/>")


def _cap(t):
    hat, feather = t['robe2'], t['metal']
    return (f"<path d='M12.6 15.4C12.6 10 16 8.6 20.4 8.6C25 8.6 28.2 10.4 28.2 14.4L30.5 15.2C28 16.4 17 16.6 12.6 15.4Z' fill='{hat}'/>"
            f"<path d='M26 10C29 6 33 5.4 35 6.4C32.4 7 30 9 27.4 12Z' fill='{feather}'/>"
            f"<circle cx='20' cy='12.8' r='1.3' fill='{t['gem']}' stroke='{t['metal']}' stroke-width='.5'/>")


def court(rank, t):
    body = _frame(t)
    if rank == 'K':
        body += _bust(t, 'ermine') + _head(t, beard=True) + _crown(t, t['crown'])
        if t.get('scepter', True):
            body += f"<path d='M32.5 44V31' stroke='{t['metal']}' stroke-width='1.3'/><circle cx='32.5' cy='30' r='1.6' fill='{t['gem']}' stroke='{t['metal']}' stroke-width='.5'/>"
    elif rank == 'Q':
        body += _head(t, long_hair=True) + _bust(t, 'gown') + _crown(t, t.get('tiara', t['crown']), scale=.82, y=12.4)
        body += f"<path d='M8.6 44C8 40 9 38 10.6 37' stroke='{t['metal']}' stroke-width='.8' fill='none'/><circle cx='10.8' cy='36.2' r='1.8' fill='{t['flower']}'/><circle cx='10.8' cy='36.2' r='.6' fill='{t['metal']}'/>"
    else:  # J
        body += _bust(t, 'tunic') + _head(t, fringe=True) + _cap(t)
    return f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='{VB}'>{body}</svg>"


# ---- ace emblems ----
def _emblem_body(kind, t):
    m, gem, c1, c2 = t['metal'], t['gem'], t['robe'], t['robe2']
    E = {
        'gem': f"<path d='M20 13l8 7-8 13-8-13z' fill='{gem}'/><path d='M12 20h16M20 13l-3 7 3 13 3-13z' stroke='#fff' stroke-width='.6' fill='none' opacity='.8'/><path d='M14 16l6-3 6 3' fill='none' stroke='#fff' stroke-width='.6'/>",
        'rose': ''.join(f"<path d='M20 23L20 13' stroke='{c}' stroke-width='3.6' transform='rotate({a} 20 23)'/>" for a, c in zip(range(0, 360, 45), ('#c0392b', '#2e86de', '#e1b12c', '#16a085', '#8e44ad', '#c0392b', '#2e86de', '#e1b12c'))) + f"<circle cx='20' cy='23' r='10' fill='none' stroke='#2a1d33' stroke-width='1'/><circle cx='20' cy='23' r='3' fill='{m}' stroke='#2a1d33' stroke-width='.8'/>",
        'vase': f"<path d='M16 13h8l-1 3c4 2 5 6 4 10-1 4-4 6-7 6s-6-2-7-6c-1-4 0-8 4-10z' fill='#24242a'/><path d='M15 21l4 2 3-3 4 3M19 23l-1 6' stroke='{m}' stroke-width='.9' fill='none' stroke-linecap='round'/>",
        'aurora': f"<path d='M11 22C14 15 17 20 20 14S26 18 29 13' stroke='#2bd9a0' stroke-width='2.4' fill='none' stroke-linecap='round'/><path d='M11 26C14 20 18 24 21 19S27 22 29 18' stroke='#7b6cff' stroke-width='1.6' fill='none' stroke-linecap='round' opacity='.85'/><path d='M10 32l5-6 4 4 4-5 7 7z' fill='#10283a'/>",
        'chip': f"<rect x='13' y='16' width='14' height='14' rx='2' fill='#0b1420' stroke='{gem}' stroke-width='1'/><rect x='17' y='20' width='6' height='6' fill='{gem}'/>" + ''.join(f"<path d='M{x} 16v-3M{x} 30v3' stroke='{gem}' stroke-width='.9'/>" for x in (16, 20, 24)) + ''.join(f"<path d='M13 {y}h-3M27 {y}h3' stroke='{gem}' stroke-width='.9'/>" for y in (19, 23, 27)),
        'shell': f"<path d='M20 31C12 30 10 22 12 16C15 13 25 13 28 16C30 22 28 30 20 31Z' fill='#fdf3f7' stroke='{m}' stroke-width='.8'/>" + ''.join(f"<path d='M20 31L{x} 15' stroke='{m}' stroke-width='.6'/>" for x in (14, 17, 20, 23, 26)) + f"<circle cx='20' cy='26' r='1.6' fill='#fff' stroke='{gem}' stroke-width='.4'/>",
        'gear': ''.join(f"<rect x='18.6' y='11' width='2.8' height='4' fill='{m}' transform='rotate({a} 20 22)'/>" for a in range(0, 360, 40)) + f"<circle cx='20' cy='22' r='8' fill='{m}'/><circle cx='20' cy='22' r='3.6' fill='{c1}'/><circle cx='20' cy='22' r='1.4' fill='{m}'/>",
        'blackhole': f"<ellipse cx='20' cy='22' rx='11' ry='3.6' fill='none' stroke='{m}' stroke-width='1.8'/><circle cx='20' cy='22' r='5.6' fill='#000' stroke='{gem}' stroke-width='1.2'/><path d='M9 22a11 3.6 0 0 0 22 0' fill='none' stroke='{m}' stroke-width='2.2'/><circle cx='12' cy='14' r='.7' fill='#fff'/><circle cx='29' cy='29' r='.6' fill='#fff'/>",
        'phoenix': f"<path d='M20 30C17 26 13 24 9 13C14 17 17 18 19.2 21C19 18 19.5 16 20 14.5C20.5 16 21 18 20.8 21C23 18 26 17 31 13C27 24 23 26 20 30Z' fill='{m}'/><path d='M20 29C18.5 31.5 17 32.5 15 33.5M20 29V34M20 29C21.5 31.5 23 32.5 25 33.5' stroke='{gem}' stroke-width='1.3' fill='none' stroke-linecap='round'/><circle cx='20' cy='13.4' r='1.6' fill='{m}'/><path d='M20 11.8l.9-1.8M20 11.8l-.9-1.8' stroke='{gem}' stroke-width='.8'/>",
        'eclipse': ''.join(f"<path d='M20 9.5v3' stroke='{m}' stroke-width='1.1' stroke-linecap='round' transform='rotate({a} 20 22)'/>" for a in range(0, 360, 30)) + f"<circle cx='20' cy='22' r='7.4' fill='{m}'/><circle cx='22.6' cy='20.8' r='6.8' fill='#0d1328'/>",
        'trident': f"<path d='M20 33V15M14 15v-2.5c0 3 2 4.5 6 4.5s6-1.5 6-4.5V15M14 12.5l-1.3 2M14 12.5l1.3 2M26 12.5l-1.3 2M26 12.5l1.3 2M20 11l-1.3 2.2M20 11l1.3 2.2' stroke='{m}' stroke-width='1.5' fill='none' stroke-linecap='round'/><path d='M16 28q4 2 8 0' stroke='{gem}' stroke-width='1' fill='none'/>",
        'tree': f"<path d='M19 33V24c-3-1-5-3-5-3M21 33V24c3-1 5-3 5-3' stroke='#6b4a2a' stroke-width='1.8' fill='none' stroke-linecap='round'/><circle cx='20' cy='18' r='6.5' fill='{c1}'/><circle cx='14.6' cy='21' r='4' fill='{c1}'/><circle cx='25.4' cy='21' r='4' fill='{c1}'/><path d='M14 33q6-3 12 0' stroke='{m}' stroke-width='1' fill='none'/><circle cx='17' cy='17' r='.7' fill='{m}'/><circle cx='23' cy='19' r='.7' fill='{m}'/>",
        'snow': ''.join(f"<g transform='rotate({a} 20 22)'><path d='M20 12v20M20 15.5l-2.4-2.4M20 15.5l2.4-2.4M20 28.5l-2.4 2.4M20 28.5l2.4 2.4' stroke='{c1}' stroke-width='1.3' fill='none' stroke-linecap='round'/></g>" for a in (0, 60, 120)) + f"<circle cx='20' cy='22' r='1.6' fill='{gem}'/>",
        'moon': f"<path d='M24 12.5a9.5 9.5 0 1 0 0 19a11 11 0 0 1 0 -19z' fill='{m}'/><path d='M22 30h9a3 3 0 0 0 -1 -6a4 4 0 0 0 -7 1a2.6 2.6 0 0 0 -1 5z' fill='#fff' opacity='.95'/><path d='M28 15l.6 1.3 1.3.6-1.3.6-.6 1.3-.6-1.3-1.3-.6 1.3-.6z' fill='#fff'/>",
    }
    return E[kind]


def ace(t):
    body = (f"<circle cx='20' cy='22' r='15.5' fill='{t['bg']}' stroke='{t['trim']}' stroke-width='1.6'/>"
            f"<circle cx='20' cy='22' r='13.4' fill='none' stroke='{t['trim']}' stroke-width='.5' opacity='.7'/>"
            + _emblem_body(t['emblem'], t)
            + ''.join(f"<circle cx='{20 + 15.5 * dx}' cy='{22 + 15.5 * dy}' r='1' fill='{t['metal']}'/>" for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0))))
    return f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='{VB}'>{body}</svg>"


# ---- deck themes ----
def theme(bg, robe, robe2, trim, metal, gem, crown, emblem, skin='#f6d7bf', hair='#5a3a28', tiara=None, flower='#ff7aa8', visor=False):
    return dict(bg=bg, robe=robe, robe2=robe2, trim=trim, metal=metal, gem=gem, crown=crown, emblem=emblem,
                skin=skin, hair=hair, tiara=tiara, flower=flower, visor=visor)


THEMES = {
    'e-prismatic': theme('#f3ecff', '#b59cff', '#7fc8ff', '#c6a8ff', '#ffd36b', '#ff7eb6', 'rainbow', 'gem', hair='#8a6bd6', tiara='rainbow'),
    'e-stained':   theme('#efe6f6', '#7a3fa0', '#2e86de', '#3b2a4a', '#e1b12c', '#c0392b', 'crown', 'rose', hair='#3b2a2a', flower='#c0392b'),
    'e-kintsugi':  theme('#f4efe6', '#24242a', '#3d3d46', '#c9a227', '#d4af37', '#7fd3c4', 'crown', 'vase', hair='#1d1b1b', flower='#f4a9c0'),
    'e-aurora':    theme('#e8f4f6', '#1f5f7a', '#2bb39a', '#2bb39a', '#cfe9ff', '#7b6cff', 'antler', 'aurora', hair='#6b4a2a', tiara='star', flower='#bde8ff'),
    'e-cyber':     theme('#e3f6fb', '#14303f', '#19c3e6', '#19c3e6', '#9fe7f5', '#19c3e6', 'crown', 'chip', skin='#c9d6de', hair='#1b2a36', visor=True, flower='#ff5fa2'),
    'e-pearl':     theme('#fbf3f8', '#c7c2e8', '#9fd6e8', '#b7b9c9', '#c9a0dc', '#ffd6e8', 'shell', 'shell', hair='#7a5a4a', flower='#ffc2d9'),
    'e-clockwork': theme('#f4ead8', '#6b4520', '#a8743a', '#7a4f1e', '#d9a45a', '#4fb3a9', 'gear', 'gear', hair='#4a3020', flower='#c0392b'),
    'l-horizon':   theme('#1d1830', '#2a2440', '#4a3f6b', '#d4a640', '#f2d27a', '#9fb7ff', 'ring', 'blackhole', hair='#e8e1d2', tiara='star', flower='#9fb7ff'),
    'l-phoenix':   theme('#fff0e0', '#c4301f', '#ff8a2a', '#d6402b', '#ffc23d', '#ff6a1a', 'flame', 'phoenix', hair='#a8301b', flower='#ffb347'),
    'l-eclipse':   theme('#1b2346', '#141b38', '#2b3566', '#e8c15a', '#f3d78a', '#ffcf5a', 'sun', 'eclipse', hair='#d8d2c2', tiara='moon', flower='#f3d78a'),
    'l-atlantis':  theme('#e2f6f7', '#1a7f8c', '#22b8c4', '#22b8c4', '#f2c14e', '#ff9ad5', 'trident', 'trident', hair='#2a5c6b', tiara='shell', flower='#ff9ad5'),
    'l-worldtree': theme('#eef6e4', '#2f7a4a', '#6fd18a', '#2f9e5b', '#e8c15a', '#f6e58d', 'leaf', 'tree', hair='#6b4a2a', flower='#f6a6c4'),
    'l-zero':      theme('#eef8ff', '#3f7fb0', '#8fd3ff', '#9fb7c9', '#6fb8e6', '#8fd3ff', 'ice', 'snow', skin='#f3e6e2', hair='#e9f2f8', flower='#cfe9ff'),
    'l-dream':     theme('#f6efff', '#b79ce8', '#ffc8e3', '#b79ce8', '#f2c14e', '#ffb3d9', 'star', 'moon', hair='#f2b7d6', tiara='halo', flower='#ffd6ec'),
}


def art_for(deck_id):
    t = THEMES[deck_id]
    return {'A': ace(t), 'K': court('K', t), 'Q': court('Q', t), 'J': court('J', t)}
