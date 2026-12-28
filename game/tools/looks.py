"""Ready-made people for the crowd kit (kit.py writes them into kit.json). A look names one part per slot and a build; colours not named here are picked from COLOURS by the person's seed."""
def L(build, head, hair, top, bottom, shoes, bag=None, hold=None, **colours):
    p = dict(head='head_'+head, hair=hair, top='top_'+top, bottom='bottom_'+bottom, shoes='shoes_'+shoes)
    if bag: p['bag'] = 'bag_'+bag
    if hold: p['hold'] = hold
    p['handL'] = 'handL_'+('grip' if hold == 'bag_shopping' else 'open'); p['handR'] = 'handR_'+('grip' if hold and hold != 'bag_shopping' else 'open')
    return dict(build=build, parts=p, colours=colours)
YELLOW, RUST, TEAL, NAVY, CREAM, MOSS = (.52, .33, .055), (.30, .095, .045), (.045, .17, .175), (.040, .058, .105), (.46, .41, .32), (.11, .135, .062)
WHITE, INK, PLUM, SKY = (.60, .58, .54), (.028, .030, .036), (.135, .050, .095), (.17, .27, .36)
LOOKS = dict(
    commuter=L('average', 'mira', 'hair_bob', 'raincoat', 'slim', 'low', hold='umbrella_open'),
    clerk=L('slim', 'yun', 'hair_swept', 'long', 'trousers', 'low', 'satchel', 'umbrella_shut'),
    docker=L('broad', 'oleg', 'hat_beanie', 'work', 'loose', 'boots', top=RUST, trim=NAVY),
    lamp_fitter=L('average', 'sam', 'hat_hard', 'work', 'trousers', 'boots', 'satchel', top=TEAL, trim=INK, hat=YELLOW),
    cook=L('heavy', 'ines', 'hat_scarf', 'apron', 'loose', 'low', top=WHITE, accent=CREAM),
    fishmonger=L('broad', 'abe', 'hat_cap', 'bib', 'trousers', 'boots', bottom=MOSS),
    vendor=L('curvy', 'noor', 'hair_bun', 'apron', 'skirt', 'low', accent=TEAL),
    courier=L('slim', 'sam', 'hat_cap', 'puffer', 'slim', 'low', 'courier', bag=YELLOW),
    student=L('slim', 'yun', 'hair_long', 'hoodie', 'loose', 'low', 'pack'),
    grandmother=L('elder', 'noor', 'hat_scarf', 'tunic', 'skirt', 'low', hold='bag_shopping'),
    grandfather=L('elder', 'abe', 'hair_thin', 'sweater', 'trousers', 'low', hold='umbrella_shut'),
    shopper=L('curvy', 'ines', 'hair_curls', 'puffer', 'slim', 'boots', hold='bag_shopping'),
    sweeper=L('average', 'abe', 'hat_rain', 'raincoat', 'loose', 'boots', top=YELLOW, trim=INK),
    musician=L('average', 'sam', 'hair_curls', 'long', 'slim', 'boots', top=PLUM),
    nurse=L('average', 'mira', 'hair_bun', 'tunic', 'slim', 'low', top=SKY, accent=WHITE),
    big_man=L('heavy', 'oleg', 'hair_short', 'raincoat', 'trousers', 'low', hold='umbrella_open'),
    mechanic=L('curvy', 'mira', 'hair_swept', 'bib', 'loose', 'boots', bottom=NAVY),
    elder_woman=L('elder', 'ines', 'hair_bun', 'long', 'skirt', 'low', hold='umbrella_open'),
    tailor=L('slim', 'abe', 'hair_swept', 'sweater', 'trousers', 'low'),
    schoolgirl=L('child', 'pip', 'hair_bob', 'raincoat', 'slim', 'boots', 'pack', top=YELLOW),
    schoolboy=L('child', 'pip', 'hat_beanie', 'puffer', 'trousers', 'low', 'pack'),
    little_one=L('small_child', 'pip', 'hair_curls', 'hoodie', 'loose', 'low'))
COLOURS = dict(
    hair=[(.018, .012, .010), (.045, .024, .014), (.11, .058, .028), (.010, .009, .010), (.075, .030, .016)], grey=[(.20, .19, .18), (.33, .32, .30), (.11, .105, .10)],
    top=[(.125, .165, .205), RUST, TEAL, NAVY, CREAM, MOSS, PLUM, SKY, YELLOW, (.21, .21, .20), (.25, .16, .10), (.36, .15, .13)], trim=[(.075, .085, .10), INK, (.16, .12, .08), CREAM, NAVY],
    bottom=[(.060, .058, .066), (.045, .060, .095), (.13, .105, .075), INK, (.10, .115, .085), (.16, .16, .165)], shoes=[(.075, .055, .045), INK, (.16, .085, .045), (.27, .26, .24)], accent=[(.42, .30, .12), TEAL, RUST, CREAM, PLUM, SKY],
    umbrella=[(.10, .22, .24), (.40, .09, .06), YELLOW, INK, (.23, .11, .21), (.44, .42, .38), (.06, .11, .24)], hat=[(.10, .09, .10), RUST, TEAL, (.33, .30, .25), NAVY, MOSS], bag=[(.16, .12, .08), NAVY, RUST, (.30, .29, .26), MOSS, TEAL])
