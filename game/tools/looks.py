"""Ready-made people for the crowd kit (kit.py writes them into kit.json). A look names one part per slot and a build; colours not named here are picked from COLOURS by the person's seed."""
# No coral and no orange, and no quilted coats: the Choir must stay easy to pick out by colour and by shape.
def L(build, head, hair, upper, lower, feet, pack=None, **colours):
    p = dict(head='head_'+head, hair=hair, top='top_'+upper, bottom='bottom_'+lower, shoes='shoes_'+feet)
    if pack: p['bag'] = 'bag_'+pack
    p['handL'], p['handR'] = 'handL_open', 'handR_open'
    return dict(build=build, parts=p, colours=colours)
YELLOW, WINE, TEAL, NAVY, CREAM, MOSS = (.44, .47, .12), (.115, .026, .034), (.045, .17, .175), (.040, .058, .105), (.46, .41, .32), (.11, .135, .062)
WHITE, INK, PLUM, SKY = (.60, .58, .54), (.028, .030, .036), (.135, .050, .095), (.17, .27, .36)
LOOKS = dict(
    neighbour=L('elder', 'noor', 'hair_bob', 'raincoat', 'skirt', 'boots', top=PLUM),
    old_porter=L('elder', 'abe', 'hair_thin', 'work', 'loose', 'boots', top=MOSS, trim=INK),
    errand_girl=L('child', 'pip', 'hair_bob', 'raincoat', 'trousers', 'boots', top=YELLOW),
    errand_boy=L('child', 'pip', 'hair_short', 'raincoat', 'trousers', 'low', top=TEAL),
    toddler=L('small_child', 'pip', 'hat_rain', 'raincoat', 'loose', 'boots', top=YELLOW, hat=YELLOW),
    baker=L('broad', 'sam', 'hair_short', 'apron', 'trousers', 'low', top=SKY, accent=CREAM),
    stallholder=L('curvy', 'mira', 'hair_bun', 'apron', 'skirt', 'boots', accent=MOSS),
    porter=L('average', 'sam', 'hat_cap', 'work', 'trousers', 'boots', top=NAVY, trim=INK),
    walker=L('slim', 'mira', 'hair_bun', 'raincoat', 'trousers', 'low'),
    commuter=L('average', 'mira', 'hair_bob', 'raincoat', 'slim', 'low'),
    clerk=L('slim', 'yun', 'hair_swept', 'long', 'trousers', 'low', 'satchel'),
    docker=L('broad', 'oleg', 'hat_beanie', 'work', 'loose', 'boots', top=WINE, trim=NAVY),
    lamp_fitter=L('average', 'sam', 'hat_hard', 'work', 'trousers', 'boots', 'satchel', top=TEAL, trim=INK, hat=YELLOW),
    cook=L('heavy', 'ines', 'hat_scarf', 'apron', 'loose', 'low', top=WHITE, accent=CREAM),
    fishmonger=L('broad', 'abe', 'hat_cap', 'bib', 'trousers', 'boots', bottom=MOSS),
    vendor=L('curvy', 'noor', 'hair_bun', 'apron', 'skirt', 'low', accent=TEAL),
    courier=L('slim', 'sam', 'hat_cap', 'hoodie', 'slim', 'low', 'courier', bag=YELLOW),
    student=L('slim', 'yun', 'hair_long', 'hoodie', 'loose', 'low', 'pack'),
    grandmother=L('elder', 'noor', 'hat_scarf', 'tunic', 'skirt', 'low'),
    grandfather=L('elder', 'abe', 'hair_thin', 'sweater', 'trousers', 'low'),
    shopper=L('curvy', 'ines', 'hair_curls', 'raincoat', 'slim', 'boots'),
    sweeper=L('average', 'abe', 'hat_rain', 'raincoat', 'loose', 'boots', top=YELLOW, trim=INK),
    musician=L('average', 'sam', 'hair_curls', 'long', 'slim', 'boots', top=PLUM),
    nurse=L('average', 'mira', 'hair_bun', 'tunic', 'slim', 'low', top=SKY, accent=WHITE),
    big_man=L('heavy', 'oleg', 'hair_short', 'raincoat', 'trousers', 'low'),
    mechanic=L('curvy', 'mira', 'hair_swept', 'bib', 'loose', 'boots', bottom=NAVY),
    elder_woman=L('elder', 'ines', 'hair_bun', 'long', 'skirt', 'low'),
    tailor=L('slim', 'abe', 'hair_swept', 'sweater', 'trousers', 'low'),
    schoolgirl=L('child', 'pip', 'hair_bob', 'raincoat', 'slim', 'boots', 'pack', top=YELLOW),
    schoolboy=L('child', 'pip', 'hat_beanie', 'raincoat', 'trousers', 'low', 'pack'),
    little_one=L('small_child', 'pip', 'hair_curls', 'hoodie', 'loose', 'low'))
COLOURS = dict(
    hair=[(.018, .012, .010), (.045, .024, .014), (.11, .058, .028), (.010, .009, .010), (.075, .030, .016)], grey=[(.20, .19, .18), (.33, .32, .30), (.11, .105, .10)],
    top=[(.125, .165, .205), WINE, TEAL, NAVY, CREAM, MOSS, PLUM, SKY, YELLOW, (.21, .21, .20), (.17, .12, .080)], trim=[(.075, .085, .10), INK, (.16, .12, .08), CREAM, NAVY],
    bottom=[(.060, .058, .066), (.045, .060, .095), (.13, .105, .075), INK, (.10, .115, .085), (.16, .16, .165)], shoes=[(.075, .055, .045), INK, (.16, .085, .045), (.27, .26, .24)], accent=[(.30, .25, .13), TEAL, WINE, CREAM, PLUM, SKY],
    umbrella=[(.10, .22, .24), WINE, YELLOW, INK, (.23, .11, .21), (.44, .42, .38), (.06, .11, .24)], hat=[(.10, .09, .10), WINE, TEAL, (.33, .30, .25), NAVY, MOSS], bag=[(.16, .12, .08), NAVY, WINE, (.30, .29, .26), MOSS, TEAL])
