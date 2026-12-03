"""Illustrated court cards for Epic and Legendary decks (no emoji).

Each deck gets a theme: colors, a headwear style and an ace emblem. From that we draw
  K  a crowned king with a beard and an ermine collar
  Q  a queen with long hair and a tiara
  J  a jack in a feathered cap
  A  a round emblem medallion
as small flat-illustration portraits in an arched frame, sized to sit where the big suit is.
"""

VB = "0 0 40 46"


def shade(h, f):
    """f < 0 darkens toward black, f > 0 lightens toward white."""
    h = h.lstrip('#')
    if len(h) == 3: h = ''.join(c * 2 for c in h)
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    t = 255 if f > 0 else 0
    f = abs(f)
    return '#%02x%02x%02x' % tuple(round(c + (t - c) * f) for c in (r, g, b))


def _defs(t):
    m, robe, skin, bg, hair = t['metal'], t['robe'], t['skin'], t['bg'], t['hair']
    return ("<defs>"
            f"<linearGradient id='mt' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='{shade(m, .55)}'/><stop offset='.45' stop-color='{m}'/><stop offset='1' stop-color='{shade(m, -.35)}'/></linearGradient>"
            f"<linearGradient id='rb' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='{shade(robe, .18)}'/><stop offset='.6' stop-color='{robe}'/><stop offset='1' stop-color='{shade(robe, -.35)}'/></linearGradient>"
            f"<radialGradient id='sk' cx='.42' cy='.38' r='.7'><stop offset='0' stop-color='{shade(skin, .35)}'/><stop offset='.7' stop-color='{skin}'/><stop offset='1' stop-color='{shade(skin, -.12)}'/></radialGradient>"
            f"<radialGradient id='bgg' cx='.5' cy='.35' r='.75'><stop offset='0' stop-color='{shade(bg, .25)}'/><stop offset='1' stop-color='{shade(bg, -.12)}'/></radialGradient>"
            f"<linearGradient id='hr' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='{shade(hair, .25)}'/><stop offset='1' stop-color='{shade(hair, -.25)}'/></linearGradient>"
            f"<pattern id='pt' width='3.2' height='3.2' patternUnits='userSpaceOnUse' patternTransform='rotate(45)'><rect width='3.2' height='3.2' fill='none'/><circle cx='1.6' cy='1.6' r='.45' fill='{m}' opacity='.75'/></pattern>"
            "</defs>")


def _frame(t):
    tr = t['trim']
    corners = ''.join(f"<path d='M{x} {y}l1.2 -1.2 1.2 1.2 -1.2 1.2z' fill='url(#mt)'/>" for x, y in ((3.6, 44), (34, 44)))
    return (f"<path d='M3 45V17A17 17 0 0 1 37 17V45Z' fill='url(#bgg)'/>"
            f"<path d='M3 45V17A17 17 0 0 1 37 17V45Z' fill='url(#pt)' opacity='.18'/>"
            + ''.join(f"<path d='M20 4L20 1' stroke='{tr}' stroke-width='.5' opacity='.35' transform='rotate({a} 20 30)'/>" for a in range(-70, 71, 14))
            + f"<path d='M3 45V17A17 17 0 0 1 37 17V45' fill='none' stroke='url(#mt)' stroke-width='2'/>"
            f"<path d='M5.6 45V17.6A14.4 14.4 0 0 1 34.4 17.6V45' fill='none' stroke='{tr}' stroke-width='.45' opacity='.8'/>"
            f"<path d='M17.6 2.6L20 .6 22.4 2.6 20 4.6z' fill='url(#mt)' stroke='{shade(tr, -.3)}' stroke-width='.3'/><circle cx='20' cy='2.6' r='.7' fill='{t['gem']}'/>"
            + corners)


def _bust(t, collar):
    robe2, trim, m = t['robe2'], t['trim'], t['metal']
    s = (f"<path d='M4.5 45C4.5 35 10.5 30.2 20 30.2S35.5 35 35.5 45Z' fill='url(#rb)'/>"
         f"<path d='M4.5 45C4.5 35 10.5 30.2 20 30.2S35.5 35 35.5 45Z' fill='url(#pt)' opacity='.55'/>"
         f"<path d='M8 45C8.5 38 12 34 16 32.4M32 45C31.5 38 28 34 24 32.4' stroke='{shade(t['robe'], -.45)}' stroke-width='.6' fill='none' opacity='.7'/>"
         f"<path d='M15.5 31.6L20 45L24.5 31.6' fill='{shade(robe2, -.1)}' opacity='.85'/>"
         f"<path d='M15.5 31.6L20 45L24.5 31.6' fill='none' stroke='url(#mt)' stroke-width='.9'/>")
    if collar == 'ermine':
        s += (f"<path d='M8.4 35.6Q20 41.4 31.6 35.6L32 39.4Q20 45 8 39.4Z' fill='#fbf6ea' stroke='{shade('#fbf6ea', -.2)}' stroke-width='.3'/>"
              + ''.join(f"<path d='M{x} {38.4 + (0.6 if 14 < x < 26 else 0)}l.6 1.5-.6 .9-.6-.9z' fill='#231c20'/>" for x in (11, 14.5, 18, 22, 25.5, 29))
              + f"<path d='M14 40.6Q20 44 26 40.6' stroke='url(#mt)' stroke-width='.8' fill='none'/><circle cx='20' cy='43' r='1.5' fill='url(#mt)' stroke='{shade(m, -.4)}' stroke-width='.3'/><circle cx='20' cy='43' r='.6' fill='{t['gem']}'/>")
    elif collar == 'gown':
        s += (f"<path d='M12.2 32.6Q20 39.6 27.8 32.6' fill='none' stroke='url(#mt)' stroke-width='1.6'/>"
              + ''.join(f"<circle cx='{20 + dx}' cy='{36.4 - abs(dx) * .28}' r='.55' fill='#fff8ee' stroke='{shade(m, -.3)}' stroke-width='.2'/>" for dx in (-5.4, -3.6, -1.8, 1.8, 3.6, 5.4))
              + f"<path d='M20 37.4l1.4 1.8-1.4 2.6-1.4-2.6z' fill='{t['gem']}' stroke='url(#mt)' stroke-width='.5'/>")
    else:  # tunic
        s += (f"<path d='M13.8 31.8L20 38.4L26.2 31.8' fill='none' stroke='url(#mt)' stroke-width='1.3'/>"
              f"<path d='M20 38.4V45' stroke='url(#mt)' stroke-width='.9'/>"
              + ''.join(f"<circle cx='20' cy='{y}' r='.5' fill='{m}'/>" for y in (40.4, 42.4, 44.2)))
    return s


def _head(t, beard=False, long_hair=False, fringe=False):
    skin, hair = t['skin'], t['hair']
    dk = shade(skin, -.25)
    hs = shade(hair, .45)
    s = ''
    if long_hair:
        s += (f"<path d='M12 18C10.6 27 9.6 33 12.4 37L27.6 37C30.4 33 29.4 27 28 18Z' fill='url(#hr)'/>"
              + ''.join(f"<path d='M{x} 22C{x - .6} 28 {x - 1} 32 {x - .2} 36' stroke='{hs}' stroke-width='.35' fill='none' opacity='.7'/>" for x in (12.8, 14, 26.2, 27.4)))
    s += f"<path d='M17.3 25h5.4v6.2q-2.7 1.6-5.4 0z' fill='{dk}'/>"
    s += f"<ellipse cx='13.6' cy='20' rx='1.2' ry='1.8' fill='{dk}'/><ellipse cx='26.4' cy='20' rx='1.2' ry='1.8' fill='{dk}'/>"
    s += f"<ellipse cx='20' cy='19.5' rx='6.6' ry='7.5' fill='url(#sk)'/>"
    if t.get('visor'):
        s += (f"<rect x='13.6' y='16.8' width='12.8' height='4.6' rx='2.3' fill='#0b1420' stroke='url(#mt)' stroke-width='.4'/>"
              f"<rect x='14.8' y='18.2' width='10.4' height='1.8' rx='.9' fill='{t['gem']}'/><rect x='15.4' y='18.4' width='3' height='.6' rx='.3' fill='#fff' opacity='.8'/>"
              f"<path d='M18.2 23.4h3.6' stroke='{shade(skin, -.45)}' stroke-width='.6' stroke-linecap='round'/>")
    else:
        brow = shade(hair, -.15)
        s += (f"<path d='M15.8 17.4q1.6-.9 3 0M21.2 17.4q1.4-.9 3 0' stroke='{brow}' stroke-width='.55' fill='none' stroke-linecap='round'/>"
              "<ellipse cx='17.4' cy='19.6' rx='1.25' ry='.95' fill='#fff'/><ellipse cx='22.6' cy='19.6' rx='1.25' ry='.95' fill='#fff'/>"
              "<circle cx='17.6' cy='19.6' r='.7' fill='#3a2a22'/><circle cx='22.8' cy='19.6' r='.7' fill='#3a2a22'/>"
              "<circle cx='17.85' cy='19.35' r='.22' fill='#fff'/><circle cx='23.05' cy='19.35' r='.22' fill='#fff'/>"
              f"<path d='M20 20.4q-.5 1.6.1 2.1' stroke='{dk}' stroke-width='.45' fill='none' stroke-linecap='round'/>"
              "<ellipse cx='15.8' cy='22.2' rx='1.4' ry='.8' fill='#ff8f9f' opacity='.4'/><ellipse cx='24.2' cy='22.2' rx='1.4' ry='.8' fill='#ff8f9f' opacity='.4'/>")
        if not beard:
            s += "<path d='M18.6 23.7q1.4 .9 2.8 0' stroke='#b3545a' stroke-width='.7' fill='none' stroke-linecap='round'/>"
    if long_hair:
        s += f"<path d='M13.3 19C13 12.2 16.8 10.8 20 10.8S27 12.2 26.7 19C25.4 15.6 23 14.4 20 14.4S14.6 15.6 13.3 19Z' fill='url(#hr)'/><path d='M20 11v3.4' stroke='{hs}' stroke-width='.4'/>"
    elif fringe:
        s += f"<path d='M13.3 19.4C13 12.6 16.6 11 20 11S27 12.6 26.7 19.4C25.6 16.6 24 15.6 22 16.6C20.6 15.2 18 15.4 16.6 16.8C15.4 16 14.2 17.2 13.3 19.4Z' fill='url(#hr)'/>"
    else:
        s += f"<path d='M13.3 18.4C13.4 12.8 16.6 11.2 20 11.2S26.6 12.8 26.7 18.4C25 16 22.8 15.4 20 15.4S15 16 13.3 18.4Z' fill='url(#hr)'/>"
        s += ''.join(f"<path d='M{x} 13.6q.8 1.4 .4 3' stroke='{hs}' stroke-width='.35' fill='none' opacity='.7'/>" for x in (16, 19, 22.4))
    if beard and not t.get('visor'):
        s += (f"<path d='M13.8 20.6C14.2 28 16.8 30.4 20 30.4S25.8 28 26.2 20.6C24.8 23.8 22.6 24.6 20 24.6S15.2 23.8 13.8 20.6Z' fill='url(#hr)'/>"
              + ''.join(f"<path d='M{x} 25q.3 2.4 {(x - 20) * .15} 4' stroke='{hs}' stroke-width='.35' fill='none' opacity='.6'/>" for x in (16.6, 18.4, 20, 21.6, 23.4))
              + f"<path d='M16.8 23.2Q18.6 22.2 20 23.2Q21.4 22.2 23.2 23.2Q21.6 24.6 20 24Q18.4 24.6 16.8 23.2Z' fill='{shade(hair, -.2)}'/>"
              "<path d='M18.9 25q1.1 .7 2.2 0' stroke='#b3545a' stroke-width='.6' fill='none' stroke-linecap='round'/>")
    return s


# ---- headwear: crowns for kings, tiaras for queens, a badge on the jack's cap ----
def _crown(t, kind, scale=1.0, y=12.6):
    g, gem = t['metal'], t['gem']
    w = 13 * scale
    x0 = 20 - w / 2
    if kind == 'sun':
        rays = ''.join(f"<path d='M20 {y - 1}l0 -{5 * scale}' stroke='{g}' stroke-width='1.3' stroke-linecap='round' transform='rotate({a} 20 {y + 2})'/>" for a in (-60, -30, 0, 30, 60))
        return rays + f"<path d='M{x0} {y}A{w / 2} {w / 2.4} 0 0 1 {x0 + w} {y}Z' fill='url(#mt)'/><circle cx='20' cy='{y - 1.6}' r='1.3' fill='{gem}'/>"
    if kind == 'moon':
        return f"<path d='M{x0} {y}A{w / 2} 3 0 0 1 {x0 + w} {y}' fill='none' stroke='{g}' stroke-width='1.2'/><path d='M21.8 {y - 7}a3.4 3.4 0 1 0 0 6.2a2.7 2.7 0 1 1 0 -6.2z' fill='url(#mt)'/>"
    if kind == 'flame':
        return (f"<path d='M{x0} {y}C{x0} {y - 4} {x0 + 2} {y - 5} {x0 + 3} {y - 7}C{x0 + 4} {y - 4} {x0 + 5} {y - 4} {x0 + 6.5} {y - 8.5}"
                f"C{x0 + 8} {y - 4} {x0 + 9} {y - 4} {x0 + 10} {y - 7}C{x0 + 11} {y - 5} {x0 + w} {y - 4} {x0 + w} {y}Z' fill='url(#mt)'/>"
                f"<path d='M{x0 + 4} {y}C{x0 + 4} {y - 2.5} {x0 + 5.5} {y - 3} {x0 + 6.5} {y - 5.5}C{x0 + 7.5} {y - 3} {x0 + 9} {y - 2.5} {x0 + 9} {y}Z' fill='{gem}'/>")
    if kind == 'trident':
        return (f"<rect x='{x0}' y='{y - 2}' width='{w}' height='2.4' rx='1' fill='url(#mt)'/>"
                + ''.join(f"<path d='M{x} {y - 2}V{y - 7.5}l-1.2 1.6M{x} {y - 7.5}l1.2 1.6' stroke='{g}' stroke-width='1.2' fill='none' stroke-linecap='round'/>" for x in (x0 + 2, 20, x0 + w - 2))
                + f"<circle cx='20' cy='{y - .8}' r='.9' fill='{gem}'/>")
    if kind == 'leaf':
        leaves = ''.join(f"<ellipse cx='{20 + dx}' cy='{y - 2.2 - abs(dx) * -0.05}' rx='1.5' ry='3' fill='url(#mt)' transform='rotate({dx * 9} {20 + dx} {y - 2})'/>" for dx in (-5, -3, -1, 1, 3, 5))
        return f"<path d='M{x0} {y}Q20 {y - 2.5} {x0 + w} {y}' stroke='{t['robe2']}' stroke-width='1.2' fill='none'/>" + leaves + f"<circle cx='20' cy='{y - 3.6}' r='1.1' fill='{gem}'/>"
    if kind == 'ice':
        pts = [(x0, y), (x0 + 1.5, y - 4), (x0 + 3.5, y - 1.5), (x0 + 5, y - 7), (20, y - 2), (x0 + w - 5, y - 7), (x0 + w - 3.5, y - 1.5), (x0 + w - 1.5, y - 4), (x0 + w, y)]
        return (f"<path d='M{' L'.join(f'{a:.1f} {b:.1f}' for a, b in pts)}Z' fill='url(#mt)' stroke='#ffffff' stroke-width='.5' stroke-linejoin='round'/>"
                f"<path d='M{x0 + 5} {y - 6}L{x0 + 5} {y}M{x0 + w - 5} {y - 6}L{x0 + w - 5} {y}' stroke='#fff' stroke-width='.5' opacity='.8'/>")
    if kind == 'star':
        return (f"<path d='M{x0} {y}A{w / 2} 3 0 0 1 {x0 + w} {y}' fill='none' stroke='{g}' stroke-width='1.3'/>"
                f"<path d='M20 {y - 9}l1.3 2.7 3 .4-2.2 2 .6 3-2.7-1.5-2.7 1.5.6-3-2.2-2 3-.4z' fill='url(#mt)'/>"
                f"<circle cx='{x0 + 1.5}' cy='{y - 4}' r='.8' fill='{gem}'/><circle cx='{x0 + w - 1.5}' cy='{y - 4}' r='.8' fill='{gem}'/>")
    if kind == 'ring':
        return (f"<path d='M{x0 + 1} {y}l1 -5 3 3 2 -5 2 5 3 -3 1 5z' fill='url(#mt)'/>"
                f"<ellipse cx='20' cy='{y - 3.5}' rx='{w / 2 + 2.5}' ry='1.8' fill='none' stroke='{gem}' stroke-width='1' transform='rotate(-12 20 {y - 3.5})'/>")
    if kind == 'gear':
        teeth = ''.join(f"<rect x='19.2' y='{y - 10}' width='1.6' height='2.4' fill='url(#mt)' transform='rotate({a} 20 {y - 5.5})'/>" for a in range(0, 360, 45))
        return f"<rect x='{x0}' y='{y - 2.2}' width='{w}' height='2.6' rx='1' fill='url(#mt)'/>" + teeth + f"<circle cx='20' cy='{y - 5.5}' r='3.6' fill='url(#mt)'/><circle cx='20' cy='{y - 5.5}' r='1.5' fill='{t['robe']}'/>"
    if kind == 'antler':
        return (f"<path d='M{x0} {y}Q20 {y - 2.5} {x0 + w} {y}' stroke='{g}' stroke-width='1.4' fill='none'/>"
                f"<path d='M15 {y - 1}C13 {y - 4} 12 {y - 6} 12.5 {y - 9}M13.3 {y - 5}L10.8 {y - 6.2}M25 {y - 1}C27 {y - 4} 28 {y - 6} 27.5 {y - 9}M26.7 {y - 5}L29.2 {y - 6.2}' stroke='{g}' stroke-width='1.3' fill='none' stroke-linecap='round'/>")
    if kind == 'shell':
        ribs = ''.join(f"<path d='M20 {y}L{20 + dx} {y - 6.5}' stroke='{t['robe2']}' stroke-width='.5'/>" for dx in (-4, -2, 0, 2, 4))
        return f"<path d='M14.5 {y}C14.5 {y - 9} 25.5 {y - 9} 25.5 {y}Z' fill='url(#mt)'/>" + ribs + f"<circle cx='20' cy='{y + .4}' r='1' fill='{gem}'/>"
    if kind == 'rainbow':
        arcs = ''.join(f"<path d='M{20 - r} {y}A{r} {r} 0 0 1 {20 + r} {y}' stroke='{c}' stroke-width='1.2' fill='none'/>" for r, c in ((7, '#ff7eb6'), (5.8, '#ffd36b'), (4.6, '#7ee0a8'), (3.4, '#7eb6ff')))
        return arcs + f"<path d='M20 {y - 9.5}l1.4 2-1.4 2-1.4-2z' fill='#fff' stroke='{g}' stroke-width='.4'/>"
    if kind == 'halo':
        return f"<ellipse cx='20' cy='{y - 4}' rx='7' ry='2' fill='none' stroke='{g}' stroke-width='1.4'/>"
    # classic crown with jewels
    pts = f"M{x0} {y}L{x0} {y - 5.5}L{x0 + w * .22} {y - 2.6}L20 {y - 7.5}L{x0 + w * .78} {y - 2.6}L{x0 + w} {y - 5.5}L{x0 + w} {y}Z"
    return (f"<path d='{pts}' fill='url(#mt)' stroke='{t['trim']}' stroke-width='.4' stroke-linejoin='round'/>"
            f"<circle cx='20' cy='{y - 2}' r='1.2' fill='{gem}'/><circle cx='{x0 + 1.6}' cy='{y - 1.6}' r='.7' fill='{gem}'/><circle cx='{x0 + w - 1.6}' cy='{y - 1.6}' r='.7' fill='{gem}'/>")


def _cap(t):
    hat, feather = t['robe2'], t['metal']
    return (f"<path d='M12.6 15.4C12.6 10 16 8.6 20.4 8.6C25 8.6 28.2 10.4 28.2 14.4L30.5 15.2C28 16.4 17 16.6 12.6 15.4Z' fill='{hat}'/>"
            f"<path d='M12.6 15.4C12.6 10 16 8.6 20.4 8.6C25 8.6 28.2 10.4 28.2 14.4L30.5 15.2C28 16.4 17 16.6 12.6 15.4Z' fill='url(#pt)' opacity='.5'/>"
            f"<path d='M12.8 15.3C18 16.5 26 16.2 30.3 15.2' stroke='url(#mt)' stroke-width='1' fill='none'/>"
            f"<path d='M26 10C29 6 33 5.4 35 6.4C32.4 7 30 9 27.4 12Z' fill='{feather}'/>"
            f"<circle cx='20' cy='12.8' r='1.3' fill='{t['gem']}' stroke='{t['metal']}' stroke-width='.5'/>")


def court(rank, t):
    body = _defs(t) + _frame(t)
    if rank == 'K':
        body += _bust(t, 'ermine') + _head(t, beard=True) + _crown(t, t['crown'])
        if t.get('scepter', True):
            body += (f"<path d='M32.4 44.6V31' stroke='{shade(t['metal'], -.3)}' stroke-width='1.5'/><path d='M32.1 44.6V31' stroke='{shade(t['metal'], .4)}' stroke-width='.4'/>"
                     f"<path d='M30.6 31.2h3.6' stroke='{t['metal']}' stroke-width='.8'/><circle cx='32.4' cy='29.3' r='1.8' fill='{t['gem']}' stroke='{t['metal']}' stroke-width='.6'/><circle cx='31.8' cy='28.7' r='.5' fill='#fff' opacity='.8'/>")
    elif rank == 'Q':
        body += _head(t, long_hair=True) + _bust(t, 'gown') + _crown(t, t.get('tiara', t['crown']), scale=.82, y=12.4)
        body += f"<path d='M8.6 44C8 40 9 38 10.6 37' stroke='{t['metal']}' stroke-width='.8' fill='none'/><circle cx='10.8' cy='36.2' r='1.8' fill='{t['flower']}'/><circle cx='10.8' cy='36.2' r='.6' fill='{t['metal']}'/>"
    else:  # J
        body += (f"<path d='M8 44.6V27' stroke='{shade(t['metal'], -.3)}' stroke-width='1.1'/><path d='M8 27l-1.8 3.4h3.6z' fill='url(#mt)'/><path d='M8 30.4c-2 .6-2.4 2-2 3.4' stroke='{t['metal']}' stroke-width='.7' fill='none'/>")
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
        'leaf': f"<path d='M20 33C12 29 11 19 20 11C29 19 28 29 20 33Z' fill='{c1}' stroke='{m}' stroke-width='.8'/><path d='M20 13V33' stroke='{m}' stroke-width='.8'/>" + ''.join(f"<path d='M20 {y}l{d * 5} -3' stroke='{m}' stroke-width='.6'/>" for y in (18, 22, 26, 30) for d in (-1, 1)),
        'ruby': f"<path d='M20 11l6 11-6 11-6-11z' fill='{gem}'/><path d='M20 11l-2 11 2 11 2-11z' fill='#fff' opacity='.3'/><path d='M14 22h12' stroke='#fff' stroke-width='.5' opacity='.7'/>" + ''.join(f"<circle cx='{x}' cy='{y}' r='1.3' fill='{c}' stroke='{m}' stroke-width='.4'/>" for x, y, c in ((11, 22, '#2e5fd6'), (29, 22, '#2e5fd6'), (20, 9, '#2a9d5c'), (20, 35, '#2a9d5c'))),
        'crystal': ''.join(f"<path d='M20 22L{20 + 11 * __import__('math').cos(a * 0.5236):.2f} {22 + 11 * __import__('math').sin(a * 0.5236):.2f}L{20 + 4 * __import__('math').cos(a * 0.5236 + .26):.2f} {22 + 4 * __import__('math').sin(a * 0.5236 + .26):.2f}Z' fill='{('#9fb4f5', '#6f86d9', '#c7aef5')[a % 3]}' stroke='#3f4f9c' stroke-width='.35'/>" for a in range(12)),
        'crownemb': f"<path d='M11 28L11 17L15.5 22L20 13L24.5 22L29 17L29 28Z' fill='url(#mt)' stroke='{shade(m, -.4)}' stroke-width='.5'/><rect x='11' y='28' width='18' height='3' rx='1' fill='url(#mt)'/><circle cx='20' cy='25' r='1.6' fill='{gem}'/><circle cx='14.5' cy='26' r='1' fill='#2e5fd6'/><circle cx='25.5' cy='26' r='1' fill='#2e5fd6'/>",
        'vortex': f"<circle cx='20' cy='22' r='10' fill='#0b0816'/>" + ''.join(f"<ellipse cx='20' cy='22' rx='{r}' ry='{r * .36}' fill='none' stroke='{c}' stroke-width='1.1' transform='rotate(-20 20 22)'/>" for r, c in ((12, '#e04fd8'), (9.5, '#7ff3ff'), (7, '#ff9ae8'))) + "<circle cx='20' cy='22' r='4.6' fill='#000'/>",
        'koi': f"<circle cx='20' cy='22' r='11' fill='#1f5f80'/>" + ''.join(
            f"<g transform='rotate({ang} 20 22) translate(20 15.5) scale(.95)'><path d='M-7 0L-11 -3Q-10 0 -11 3Z' fill='{fin}'/><path d='M7 0C6 -2.4 2.4 -3 -1.6 -2.5C-4.6 -2 -6.6 -1 -7.4 0C-6.6 1 -4.6 2 -1.6 2.5C2.4 3 6 2.4 7 0Z' fill='{body}'/><path d='M4.6 -1.6C3 -2.4 1 -1.6 .4 0C1 1.4 3.2 1.8 4.4 .8Z' fill='{spot}'/><circle cx='5' cy='-1' r='.4' fill='#111'/></g>"
            for ang, body, spot, fin in ((0, '#fffaf2', '#e8482a', '#fff2e6'), (180, '#f2a91a', '#ffd76a', '#ffcf5a'))) + f"<circle cx='20' cy='22' r='11' fill='none' stroke='{m}' stroke-width='.7'/>",
        'moon': f"<path d='M24 12.5a9.5 9.5 0 1 0 0 19a11 11 0 0 1 0 -19z' fill='{m}'/><path d='M22 30h9a3 3 0 0 0 -1 -6a4 4 0 0 0 -7 1a2.6 2.6 0 0 0 -1 5z' fill='#fff' opacity='.95'/><path d='M28 15l.6 1.3 1.3.6-1.3.6-.6 1.3-.6-1.3-1.3-.6 1.3-.6z' fill='#fff'/>",
    }
    return E[kind]


def ace(t):
    rays = ''.join(f"<path d='M20 3.2L20.7 6.2 20 6.8 19.3 6.2z' fill='url(#mt)' transform='rotate({a} 20 22)'/>" for a in range(0, 360, 30))
    body = _defs(t) + (rays
            + f"<circle cx='20' cy='22' r='15.2' fill='url(#bgg)'/><circle cx='20' cy='22' r='15.2' fill='url(#pt)' opacity='.2'/>"
            f"<circle cx='20' cy='22' r='15.2' fill='none' stroke='url(#mt)' stroke-width='2.2'/>"
            f"<circle cx='20' cy='22' r='12.9' fill='none' stroke='{t['trim']}' stroke-width='.45' opacity='.8'/>"
            + _emblem_body(t['emblem'], t)
            + ''.join(f"<path d='M{20 + 15.2 * dx} {20.6 + 15.2 * dy}l1.4 1.4-1.4 1.4-1.4-1.4z' fill='url(#mt)' stroke='{shade(t['metal'], -.4)}' stroke-width='.3'/>" for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0))))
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
    'e-amber':     theme('#fff3dc', '#a0521a', '#e0952a', '#c98a2a', '#f2c14e', '#f0a830', 'leaf', 'leaf', hair='#7a3e12', flower='#ffd27a'),
    'e-jewels':    theme('#fbefe6', '#8c1d2b', '#1f3f8c', '#c9a24a', '#e8c15a', '#d62a4a', 'crown', 'ruby', hair='#3b2418', flower='#d62a4a'),
    'e-frozen':    theme('#eef3ff', '#5a6fc0', '#a9b8f0', '#9aa6c8', '#c9d6ff', '#e0d0ff', 'ice', 'crystal', skin='#f3e6e2', hair='#dfe6f5', flower='#e0d0ff'),
    'l-monarch':   theme('#2a1a4a', '#6a1a3a', '#2a2a7a', '#d4a640', '#f2c94c', '#d62a4a', 'crown', 'crownemb', hair='#d9a54a', tiara='sun', flower='#ffe08a'),
    'l-singularity': theme('#140f26', '#2a1450', '#e04fd8', '#e04fd8', '#7ff3ff', '#ff6fd8', 'ring', 'vortex', hair='#2b1a44', visor=True, flower='#7ff3ff'),
    'l-koi':       theme('#e6f4f6', '#c4301f', '#1f4f7a', '#d4a640', '#f2c14e', '#ff7a3a', 'crown', 'koi', hair='#2a1d1d', tiara='shell', flower='#ffc0cf'),
    'e-sugar':     theme('#fff0fa', '#d98ad8', '#a9c8ff', '#d9a6e0', '#f5d0f0', '#ff9ad5', 'crown', 'gem', hair='#c97aa8', tiara='halo', flower='#ffc8e8'),
    'l-dream':     theme('#f6efff', '#b79ce8', '#ffc8e3', '#b79ce8', '#f2c14e', '#ffb3d9', 'star', 'moon', hair='#f2b7d6', tiara='halo', flower='#ffd6ec'),
}


def art_for(deck_id):
    t = THEMES[deck_id]
    return {'A': ace(t), 'K': court('K', t), 'Q': court('Q', t), 'J': court('J', t)}
