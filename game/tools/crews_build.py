"""The people of the crews, dressed: python crews_build.py scuffler gate ... | all. Writes assets/crews/crew_<kind>.bin, _far.bin and their entries (CREWS_OUT for a scratch folder).
What comes out has 14,000 to 20,000 triangles and is not for the game yet: build into a scratch folder, then crews_lean.py <folder> <lean folder> (8,000 near, 2,300 far), then crews_ship.py <lean folder>.
Every look is ours. The same few cuts serve many people, so a garment is hung once and worn often; what tells them apart is what they wear over it, the outline of the head and the colours."""
import sys
from crews_body import *
import crews_wear as w
SKIN = [(.44, .245, .155), (.33, .172, .100), (.56, .335, .235), (.205, .105, .062), (.115, .058, .036)]
def pal(skin=0, **k):      # name=(colour, rough[, metal[, light]])
    out = [dict(mat('skin', SKIN[skin], .52))]
    for n, q in k.items(): out.append(mat(n.replace('_', ' '), q[0], q[1] if len(q) > 1 else .85, q[2] if len(q) > 2 else 0., q[3] if len(q) > 3 else (0, 0, 0)))
    return out
RUB, LEA, STEEL, GLASS = ((.030, .030, .034), .62), ((.075, .050, .034), .55), ((.30, .31, .33), .38, 1.), ((.012, .016, .020), .10)
KIND = {}
def kind(f): KIND[f.__name__] = f; return f
def who(id, skin=0, **k): return Crew('crew_'+id, pal(skin, **k))

# ---------------------------------------------------------------- Loose Change: whatever was on the hook by the door
@kind
def scuffler():
    C = who('scuffler', trousers_cloth=((.070, .080, .105), .9), coat_cloth=((.20, .135, .085), .85), scarf=((.33, .11, .07), .95), knit=((.10, .12, .12), .95), sole=((.35, .33, .29), .8), rubber=((.055, .055, .06), .6), steel=STEEL); w.boots(C, 'rubber', 'sole', .150); w.trousers(C, 'trousers cloth'); w.jacket(C, 'coat cloth'); w.hood_down(C, 'coat cloth'); w.scarf(C, 'scarf', up=.030); w.beanie(C, 'knit'); w.head(C); w.hands(C)
    C.line(['jacket'], np.stack([np.zeros(9), np.linspace(.95, 1.53, 9), np.full(9, .3)], 1), .012, 'steel', .0040, .012, name='zip'); return C
# ---------------------------------------------------------------- the Tollmen: canvas, tyre rubber, a brass token
@kind
def gate():
    C = who('gate', 1, trousers_cloth=((.085, .075, .062), .9), coat_cloth=((.085, .115, .150), .85), scarf=((.42, .29, .06), .9), leather=LEA, rubber=RUB, brass_metal=((.62, .42, .14), .35, 1.), knit=((.060, .060, .066), .95), sole=RUB); w.boots(C, 'rubber', 'sole', .230, wide=1.06); w.trousers(C, 'trousers cloth'); w.jacket(C, 'coat cloth', wide=.026, sleeve=.022); w.apron(C, 'leather'); w.scarf(C, 'scarf', up=.034); w.beanie(C, 'knit'); w.head(C); w.gloves(C, 'leather', .05, .005); w.shoulders(C, 'rubber', (.030, .048)); w.forearms(C, 'rubber', (.024, .034), .5); w.belt(C, 'leather', 'brass metal', on=('apron', 'jacket', 'trousers')); w.box_at(C, 'token', 'brass metal', (0, 1.36, .2), (0, 0, 1), (.026, .026, .004), ('apron', 'jacket')); return C
# ---------------------------------------------------------------- Ostler Contract: grey green, everything has a number
@kind
def breacher():
    C = who('breacher', 0, trousers_cloth=((.082, .072, .062), .85), coat_cloth=((.070, .061, .053), .85), panel=((.185, .088, .050), .58), rubber=RUB, orange_lacquer=((.62, .24, .03), .45), visor_glass=GLASS, sole=RUB, lamp=((.05, .04, .03), .4, 0., (1.5, .62, .10)), strap_cloth=((.050, .050, .046), .9)); w.boots(C, 'rubber', 'sole', .250, wide=1.05); w.trousers(C, 'trousers cloth', wide=.012, calf=.014, cuff=.17, tuck=True); w.jacket(C, 'coat cloth', wide=.014, sleeve=.013); w.gloves(C, 'rubber', .05, .005); w.chest_plate(C, 'panel', (.022, .040)); w.bumper(C, 'orange lacquer'); w.knees(C, 'panel'); w.shins(C, 'panel'); w.forearms(C, 'panel', (.018, .034), .66); w.full_helmet(C, 'panel', 'visor glass', 'lamp'); w.scarf(C, 'strap cloth', fat=.8); w.belt(C, 'strap cloth', 'panel', wide=.050); w.pouches(C, 'strap cloth', (-70, -45, 45, 70, 150, 200)); return C
# ---------------------------------------------------------------- the Unlit: nothing that catches a lamp
@kind
def veil():
    C = who('veil', 2, dark_cloth=((.018, .020, .028), .95), wrap=((.030, .032, .042), .95), veil_cloth=((.012, .013, .018), .98), leather=((.022, .020, .022), .7), sole=RUB, lamp=((.02, .03, .04), .5, 0., (.12, .85, 1.25))); w.boots(C, 'leather', 'sole', .240, wide=.92); w.trousers(C, 'dark cloth', wide=.010, calf=.010, cuff=.17, tuck=True, long=1.05); w.jacket(C, 'dark cloth', wide=.010, sleeve=.009, long=1.05, arms=1.06); w.hood_up(C, 'dark cloth'); w.tail(C, 'dark cloth'); w.veil(C, 'veil cloth', 'lamp'); w.wraps(C, 'wrap'); w.gloves(C, 'leather', .03, .002); w.sash(C, 'wrap'); w.strap(C, 'leather', 1, .026); return C
# ---------------------------------------------------------------- the Nine Stairs: undyed linen, wide trousers, a cloth over mouth and nose that comes off for friends
@kind
def answer():
    C = who('answer', 3, trousers_cloth=((.075, .075, .082), .9), linen_cloth=((.36, .325, .255), .9), sash_cloth=((.040, .066, .150), .85), ink=((.030, .048, .105), .7), wrap=((.26, .235, .185), .95), hair=((.020, .015, .013), .6), sole=((.10, .08, .06), .9), leather=LEA); w.boots(C, 'leather', 'sole', .105, wide=.94); w.trousers(C, 'trousers cloth', wide=.034, calf=.050, long=1.0, cuff=.150); w.jacket(C, 'linen cloth', wide=.022, sleeve=.030, hem=.88, short=.13, vee=.15, long=1.05, band=False); w.wraps(C, 'wrap', 6); w.head(C); w.gloves(C, 'ink', .01, .0012); w.beanie(C, 'wrap', low=.034, tall=-.004, fold=False); w.ribbons(C, 'wrap'); w.scarf(C, 'wrap', up=.032, fat=.8); w.sash(C, 'sash cloth')
    for s in (1, -1): C.line(['jacket'], np.stack([np.linspace(.075, -.085, 12)*s, np.linspace(1.56, 1.06, 12), np.full(12, .3)], 1), .030, 'sash cloth' if s > 0 else 'wrap', .006 if s > 0 else .005, .012, name='collar')
    return C
# ---------------------------------------------------------------- freelancers: they built it themselves
@kind
def hive():
    C = who('hive', 2, trousers_cloth=((.080, .086, .100), .9), coat_cloth=((.50, .465, .385), .85), shirt_cloth=((.095, .105, .12), .9), rubber=RUB, leather=LEA, visor_glass=((.10, .045, .010), .10), orange_lacquer=((.62, .32, .05), .45), sole=((.30, .28, .25), .8), knit=((.13, .12, .11), .95)); w.boots(C, 'leather', 'sole', .20); w.trousers(C, 'trousers cloth'); w.jacket(C, 'shirt cloth', wide=.012, sleeve=.010, hem=.95, long=1.04, arms=1.04); w.coat(C, 'coat cloth', hem=.56, open_=.045, wide=.028, sleeve=.026); w.hood_down(C, 'coat cloth'); w.head(C); w.beanie(C, 'knit', fold=False); w.goggles(C, 'rubber', 'visor glass'); w.half_mask(C, 'rubber', 'orange lacquer'); w.gloves(C, 'rubber', .05, .004); return C

# ================================================================ the rest of the 25
def street(id, skin, coat, trousers, scarf, knit, up=.030, sole=((.35, .33, .29), .8), **k): return who(id, skin, trousers_cloth=(trousers, .9), coat_cloth=(coat, .85), scarf=(scarf, .95), knit=(knit, .95), sole=sole, rubber=((.055, .055, .06), .6), leather=LEA, steel=STEEL, **k)
@kind
def bottler():
    C = street('bottler', 0, (.115, .175, .130), (.095, .085, .075), (.27, .235, .13), (.16, .10, .07), glass=((.05, .16, .08), .12)); w.boots(C, 'leather', 'sole', .20); w.trousers(C, 'trousers cloth'); w.coat(C, 'coat cloth', hem=.60, open_=.02); w.scarf(C, 'scarf', up=.030); w.beanie(C, 'knit', fold=False); w.head(C); w.hands(C); w.bag(C, 'leather'); w.strap(C, 'leather', -1, .034)
    for i, z in enumerate((-.055, -.015, .025)): c = V(.225, 1.02+.01*(i%2), z); C.solid(f'neck{i}', union(cone(c-V(0, .06, 0), c+V(0, .02, 0), .018, .016), cone(c+V(0, .02, 0), c+V(0, .055, 0), .012, .007), k=.01), 'glass', (c-.10, c+.09), .006, 60, 'hips', key=f'bottle{i}')
    return C
@kind
def prybar():
    C = street('prybar', 3, (.125, .105, .095), (.15, .13, .105), (.12, .13, .14), (.40, .28, .07), orange=((.55, .30, .05), .5)); w.boots(C, 'leather', 'sole', .230, wide=1.05); w.trousers(C, 'trousers cloth'); w.jacket(C, 'coat cloth', wide=.026, sleeve=.022); w.scarf(C, 'scarf', up=.030); w.beanie(C, 'knit'); w.head(C); w.gloves(C, 'leather', .05, .005); w.knees(C, 'leather'); w.belt(C, 'leather', 'steel', on=('jacket', 'trousers'), wide=.036); w.pouches(C, 'leather', (55, 80, -75)); return C
@kind
def lookout():
    C = street('lookout', 1, (.24, .31, .34), (.085, .095, .12), (.10, .11, .12), (.10, .10, .10)); w.boots(C, 'rubber', 'sole', .150, wide=.95); w.trousers(C, 'trousers cloth', wide=.010, calf=.012); w.jacket(C, 'coat cloth'); w.scarf(C, 'scarf', up=.030); w.hood_up(C, 'coat cloth'); w.head(C); w.hands(C); C.line(['jacket'], np.stack([np.zeros(9), np.linspace(.95, 1.53, 9), np.full(9, .3)], 1), .012, 'steel', .0040, .012, name='zip'); return C
@kind
def chainhand():
    C = who('chainhand', 3, trousers_cloth=((.090, .095, .110), .9), shirt_cloth=((.30, .28, .24), .9), vest_cloth=((.135, .085, .060), .8), scarf=((.42, .29, .06), .9), leather=LEA, rubber=RUB, steel=STEEL, knit=((.07, .07, .075), .95), sole=RUB); w.boots(C, 'leather', 'sole', .230, wide=1.03); w.trousers(C, 'trousers cloth'); w.jacket(C, 'shirt cloth', wide=.018, sleeve=.020, short=.17); w.jacket(C, 'vest cloth', wide=.030, sleeve=.020, short=.42, arms=1.0, hem=.95, open_=.03, name='jacket2', tris=2400); w.wraps(C, 'leather', 8); w.gloves(C, 'leather', .04, .005); w.scarf(C, 'scarf', up=.034); w.beanie(C, 'knit', fold=False); w.head(C); w.belt(C, 'leather', 'steel', on=('jacket', 'trousers')); return C
@kind
def stoker():
    C = who('stoker', 1, trousers_cloth=((.070, .068, .066), .9), hide_leather=((.150, .070, .040), .55), rubber=RUB, visor_glass=((.14, .040, .008), .10), brass_metal=((.55, .34, .12), .4, 1.), sole=RUB, scarf=((.10, .09, .08), .9)); w.boots(C, 'rubber', 'sole', .250, wide=1.08); w.trousers(C, 'trousers cloth'); w.coat(C, 'hide leather', hem=.58, open_=0, wide=.030, sleeve=.028); w.gloves(C, 'rubber', .07, .007); w.scarf(C, 'scarf'); w.hood_up(C, 'hide leather'); w.head(C); w.goggles(C, 'rubber', 'visor glass'); w.half_mask(C, 'rubber', 'brass metal'); w.belt(C, 'rubber', 'brass metal', on=('coat',), wide=.05); return C
@kind
def barker():
    C = who('barker', 4, trousers_cloth=((.090, .080, .065), .9), coat_cloth=((.045, .125, .135), .7), shirt_cloth=((.42, .38, .30), .9), hat_cloth=((.055, .050, .060), .9), scarf=((.50, .36, .08), .85), leather=LEA, brass_metal=((.62, .42, .14), .35, 1.), sole=RUB); w.boots(C, 'leather', 'sole', .16); w.trousers(C, 'trousers cloth', wide=.010); w.jacket(C, 'shirt cloth', wide=.012, sleeve=.010, long=1.04, arms=1.04, hem=.95); w.coat(C, 'coat cloth', hem=.52, open_=.05, wide=.026, sleeve=.022, flare=1.08); w.scarf(C, 'scarf', up=.032); w.head(C); w.hair(C, 'hat cloth'); w.hat(C, 'hat cloth', 'scarf', wide=.055, tall=.10); w.gloves(C, 'leather', .03, .003); w.belt(C, 'leather', 'brass metal', on=('jacket', 'trousers')); return C
def ostler(id, skin=0, **k): return who(id, skin, trousers_cloth=((.082, .072, .062), .85), coat_cloth=((.070, .061, .053), .85), panel=((.185, .088, .050), .58), rubber=RUB, orange_lacquer=((.62, .24, .03), .45), visor_glass=GLASS, sole=RUB, strap_cloth=((.050, .050, .046), .9), **k)
@kind
def longeye():
    C = ostler('longeye', 2, cape_cloth=((.105, .118, .108), .95), lamp=((.02, .04, .04), .4, 0., (.10, .95, 1.1))); w.boots(C, 'rubber', 'sole', .240); w.trousers(C, 'trousers cloth', wide=.012, calf=.014, cuff=.17, tuck=True); w.jacket(C, 'coat cloth', wide=.014, sleeve=.013); w.gloves(C, 'rubber', .05, .003); w.cape(C, 'cape cloth', hem=.80, wide=.92); w.head(C); w.beanie(C, 'cape cloth', low=.036, tall=.004, fold=False); w.peak(C, 'panel'); w.scarf(C, 'strap cloth', up=.030); w.goggles(C, 'rubber', 'visor glass'); w.belt(C, 'strap cloth', 'panel', on=('jacket', 'trousers')); w.knees(C, 'panel'); return C
@kind
def mender():
    C = ostler('mender', 4, pale_cloth=((.33, .34, .30), .85), green=((.02, .06, .035), .5, 0., (.06, .75, .32))); w.boots(C, 'rubber', 'sole', .230); w.trousers(C, 'trousers cloth', wide=.012, calf=.014, cuff=.17, tuck=True); w.jacket(C, 'pale cloth', wide=.018, sleeve=.015); w.gloves(C, 'rubber', .05, .003); w.scarf(C, 'strap cloth', fat=.8); w.head(C); w.beanie(C, 'strap cloth', fold=False); w.peak(C, 'strap cloth'); w.half_mask(C, 'pale cloth'); w.goggles(C, 'rubber', 'visor glass', up=.052); w.bag(C, 'strap cloth', -1, (.120, .095, .050)); w.strap(C, 'strap cloth', 1, .045); w.belt(C, 'strap cloth', 'panel'); w.pouches(C, 'panel', (40, 75, 150)); w.box_at(C, 'badge', 'green', (.085, 1.40, .2), (.2, 0, 1), (.016, .016, .003)); return C
@kind
def bracket():
    C = ostler('bracket', 1, bone_lacquer=((.55, .52, .46), .45)); w.boots(C, 'rubber', 'sole', .240); w.trousers(C, 'trousers cloth', wide=.012, calf=.014, cuff=.17, tuck=True); w.jacket(C, 'coat cloth', wide=.014, sleeve=.013); w.gloves(C, 'rubber', .05, .005); w.chest_plate(C, 'panel', (.022, .036)); w.scarf(C, 'strap cloth', fat=.8, up=.02); w.head(C); w.open_helmet(C, 'bone lacquer'); w.visor(C, 'visor glass'); w.knees(C, 'bone lacquer'); w.forearms(C, 'bone lacquer', (.018, .032), .6); w.belt(C, 'strap cloth', 'panel', wide=.05); w.pouches(C, 'strap cloth', (-60, 60, 160, 200)); return C
def unlit(id, skin=2, **k): return who(id, skin, dark_cloth=((.018, .020, .028), .95), wrap=((.030, .032, .042), .95), veil_cloth=((.012, .013, .018), .98), leather=((.022, .020, .022), .7), sole=RUB, **k)
def tight(C, sash='wrap'): w.boots(C, 'leather', 'sole', .240, wide=.92); w.trousers(C, 'dark cloth', wide=.010, calf=.010, cuff=.17, tuck=True, long=1.05); w.jacket(C, 'dark cloth', wide=.010, sleeve=.009, long=1.05, arms=1.06); w.wraps(C, 'wrap'); w.gloves(C, 'leather', .03, .002); w.sash(C, sash)
@kind
def thread():
    C = unlit('thread', 1, copper_metal=((.60, .20, .12), .35, 1.), wine=((.13, .018, .045), .9), hair=((.012, .010, .010), .55)); tight(C, 'wine'); w.scarf(C, 'wine', up=.034); w.head(C); w.hair(C, 'hair', knot=True); w.goggles(C, 'leather', 'copper metal', wide=.024); w.strap(C, 'leather', 1, .05); w.strap(C, 'leather', -1, .03)
    for i in range(7): t = i/6; w.box_at(C, 'needle', 'copper metal', (.10-.20*t, 1.44-.26*t, .2), (0, .1, 1), (.004, .032, .004), ('strap', 'jacket'))
    return C
def twin(id):
    C = unlit(id, 2, ash_cloth=((.10, .10, .125), .95), bone_lacquer=((.44, .43, .50), .35)); tight(C, 'ash cloth'); w.cape(C, 'ash cloth', hem=1.16, wide=.86, tris=1300); w.hood_up(C, 'ash cloth'); w.veil(C, 'veil cloth', 'bone lacquer', at=(-.022, .002, .026)); return C
@kind
def twice(): return twin('twice')
@kind
def shade(): return twin('shade')
@kind
def snuffer():
    C = unlit('snuffer', 0, brass_metal=((.50, .33, .10), .4, 1.), ember_glass=((.30, .13, .02), .15, 0., (.55, .22, .03))); w.boots(C, 'leather', 'sole', .22); w.trousers(C, 'dark cloth', wide=.012); w.coat(C, 'dark cloth', hem=.42, open_=0, wide=.018, sleeve=.018, flare=.92); w.hood_up(C, 'dark cloth', room=.030); w.veil(C, 'veil cloth', 'ember glass'); w.gloves(C, 'leather', .03, .003); w.belt(C, 'wrap', 'brass metal', on=('coat',)); c = V(-.225, .90, .02); C.solid('jar', cone(c-V(0, .045, 0), c+V(0, .04, 0), .044, .036), 'ember glass', (c-.10, c+.10), .008, 160, 'hips', hard=False, key='jar'); C.solid('lid', union(cone(c+V(0, .045, 0), c+V(0, .062, 0), .040, .020), cone(c-V(0, .058, 0), c-V(0, .046, 0), .046, .046), k=.002), 'brass metal', (c-.11, c+.11), .006, 180, 'hips', key='lid'); return C
def stairs(id, skin, sash, linen=(.36, .325, .255), trousers=(.075, .075, .082), **k): return who(id, skin, trousers_cloth=(trousers, .9), linen_cloth=(linen, .9), sash_cloth=(sash, .85), wrap=((.26, .235, .185), .95), hair=((.020, .015, .013), .6), sole=((.10, .08, .06), .9), leather=LEA, **k)
@kind
def anchor():
    C = stairs('anchor', 4, (.36, .19, .05), (.17, .135, .10)); w.boots(C, 'leather', 'sole', .105, wide=1.08); w.trousers(C, 'trousers cloth', wide=.040, calf=.055, long=1.0, cuff=.150); w.jacket(C, 'linen cloth', wide=.024, sleeve=.022, hem=.90, short=.42, vee=.16, long=1.04, arms=1.0, band=False); w.wraps(C, 'wrap', 9); w.head(C); w.hands(C); w.beanie(C, 'sash cloth', low=.034, tall=-.004, fold=False); w.scarf(C, 'wrap', up=.028); w.sash(C, 'sash cloth', tall=.065); w.shoulders(C, 'leather', (.012, .026)); return C
@kind
def reel():
    C = stairs('reel', 1, (.62, .44, .16), (.42, .105, .085), (.095, .085, .10)); w.boots(C, 'leather', 'sole', .13, wide=.94); w.trousers(C, 'trousers cloth', wide=.036, calf=.052, long=1.0, cuff=.150); w.jacket(C, 'linen cloth', wide=.020, sleeve=.040, hem=.90, short=.05, vee=.13, long=1.05, arms=1.10, band=False); w.head(C); w.hands(C); w.hair(C, 'hair', knot=True); w.scarf(C, 'sash cloth', up=.034, fat=.8); w.sash(C, 'sash cloth', ends=.52); w.sash(C, 'wrap', ends=.40, y=1.10, tall=.026, side=-1); return C
@kind
def longstaff():
    C = stairs('longstaff', 2, (.42, .30, .12), (.135, .195, .175)); w.boots(C, 'leather', 'sole', .18); w.trousers(C, 'trousers cloth', wide=.030, calf=.040, long=1.0, cuff=.150); w.jacket(C, 'wrap', wide=.012, sleeve=.012, long=1.04, arms=1.04, hem=.95); w.coat(C, 'linen cloth', hem=.46, open_=.03, wide=.024, sleeve=.028, short=.12, vee=.12); w.wraps(C, 'wrap', 6); w.head(C); w.hands(C); w.scarf(C, 'wrap', up=.032); w.hair(C, 'hair', knot=True); w.beanie(C, 'sash cloth', low=.034, tall=-.004, fold=False); w.sash(C, 'sash cloth'); return C
def maker(id, skin, coat, trousers, accent, glass=(.012, .016, .020), **k): return who(id, skin, trousers_cloth=(trousers, .9), coat_cloth=(coat, .85), shirt_cloth=((.095, .105, .12), .9), rubber=RUB, leather=LEA, visor_glass=(glass, .10), accent_lacquer=(accent, .45), sole=((.30, .28, .25), .8), knit=((.13, .12, .11), .95), **k)
@kind
def fuse():
    C = maker('fuse', 3, (.095, .155, .30), (.095, .155, .30), (.80, .62, .10), (.02, .10, .16), copper_metal=((.60, .28, .12), .35, 1.)); w.boots(C, 'rubber', 'sole', .250, wide=1.08); w.trousers(C, 'trousers cloth'); w.jacket(C, 'coat cloth', wide=.024, sleeve=.020); w.hood_down(C, 'coat cloth'); w.apron(C, 'rubber', .70); w.head(C); w.beanie(C, 'knit', fold=False); w.goggles(C, 'rubber', 'visor glass'); w.scarf(C, 'knit', up=.030, fat=.8); w.gloves(C, 'rubber', .05, .006); w.forearms(C, 'accent lacquer', (.022, .032), .55); w.belt(C, 'leather', 'copper metal', on=('apron', 'jacket', 'trousers')); w.roll(C, 'copper metal'); return C
@kind
def jammer():
    C = maker('jammer', 0, (.195, .235, .115), (.095, .105, .095), (.52, .66, .14), lamp=((.03, .04, .01), .4, 0., (.45, .75, .08))); w.boots(C, 'leather', 'sole', .20); w.trousers(C, 'trousers cloth'); w.jacket(C, 'shirt cloth', wide=.014, sleeve=.012); w.cape(C, 'coat cloth', hem=.92, wide=.94, open_=0.); w.head(C); w.beanie(C, 'knit'); w.visor(C, 'visor glass', -.030, .030); w.half_mask(C, 'knit'); w.ears(C, 'accent lacquer', 'lamp'); w.gloves(C, 'leather', .03, .003); return C
@kind
def downdraft():
    C = maker('downdraft', 2, (.27, .325, .275), (.075, .075, .080), (.66, .63, .52), (.05, .045, .02)); w.boots(C, 'rubber', 'sole', .250, wide=1.03); w.trousers(C, 'trousers cloth', cuff=.17, tuck=True); w.jacket(C, 'coat cloth', wide=.028, sleeve=.024, arms=1.16); w.scarf(C, 'knit', fat=1.1); w.head(C); w.open_helmet(C, 'accent lacquer'); w.goggles(C, 'rubber', 'visor glass'); w.half_mask(C, 'rubber'); w.gloves(C, 'leather', .06, .005); w.strap(C, 'leather', 1, .05); w.strap(C, 'leather', -1, .05); w.belt(C, 'leather', 'accent lacquer', wide=.055); w.knees(C, 'accent lacquer'); return C
@kind
def ferro():
    C = maker('ferro', 4, (.165, .092, .052), (.085, .092, .085), (.20, .43, .34), (.02, .09, .07), steel=STEEL, copper_metal=((.60, .28, .12), .35, 1.)); w.boots(C, 'leather', 'sole', .230, wide=1.03); w.trousers(C, 'trousers cloth'); w.jacket(C, 'shirt cloth', wide=.014, sleeve=.012, hem=.95); w.jacket(C, 'coat cloth', wide=.032, sleeve=.024, short=.16, open_=.04, hem=.92, name='jacket2'); w.hood_up(C, 'coat cloth'); w.head(C); w.goggles(C, 'rubber', 'visor glass'); w.scarf(C, 'knit', up=.030, fat=.8); w.gauntlet(C, 'steel'); w.forearms(C, 'copper metal', (.046, .054), .60, 200, 'coil', 'coilA', .05); w.gloves(C, 'steel', .02, .009); w.belt(C, 'leather', 'steel', on=('jacket', 'trousers')); return C

# ================================================================ the eight
@kind
def dunmore():
    C = who('dunmore', 2, trousers_cloth=((.10, .085, .10), .9), coat_cloth=((.23, .17, .27), .85), shirt_cloth=((.36, .29, .16), .9), scarf=((.52, .16, .20), .95), ticket=((.72, .62, .40), .9), ticket2=((.50, .62, .56), .9), leather=LEA, sole=RUB, hat_cloth=((.12, .10, .13), .9), hair=((.30, .24, .20), .6)); w.boots(C, 'leather', 'sole', .22); w.trousers(C, 'trousers cloth'); w.jacket(C, 'shirt cloth', wide=.014, sleeve=.012, hem=.95); w.coat(C, 'coat cloth', hem=.44, open_=.05, wide=.034, sleeve=.030, flare=1.12, arms=1.18); w.scarf(C, 'scarf', up=.032, fat=1.15); w.head(C); w.hair(C, 'hair', back=.008); w.beanie(C, 'hat cloth', low=.036, tall=-.002); w.peak(C, 'hat cloth'); w.hands(C); w.patchwork(C, ('ticket', 'ticket2', 'ticket')); w.bag(C, 'leather', -1); return C
@kind
def orrell():
    C = who('orrell', 1, trousers_cloth=((.085, .075, .062), .9), coat_cloth=((.075, .095, .125), .8), scarf=((.52, .36, .07), .9), leather=LEA, rubber=RUB, brass_metal=((.62, .42, .14), .35, 1.), sole=RUB, hair=((.14, .045, .020), .55)); w.boots(C, 'rubber', 'sole', .250, wide=1.08); w.trousers(C, 'trousers cloth'); w.coat(C, 'coat cloth', hem=.55, open_=.05, wide=.032, sleeve=.028); w.apron(C, 'leather', .66); w.scarf(C, 'scarf', up=.034); w.head(C); w.hair(C, 'hair', back=.006, knot=True); w.shoulders(C, 'rubber', (.036, .058), 'big'); w.forearms(C, 'brass metal', (.030, .040), .5); w.gloves(C, 'leather', .05, .006); w.belt(C, 'leather', 'brass metal', on=('apron', 'coat'), wide=.06)
    for x in (-.07, 0, .07): w.box_at(C, 'token', 'brass metal', (x, 1.37-.02*(x == 0), .22), (0, 0, 1), (.022, .022, .004), ('apron', 'coat'))
    return C
@kind
def corrow():
    C = ostler('corrow', 4, bone_lacquer=((.55, .52, .46), .45), hair=((.35, .34, .32), .6), lamp=((.05, .04, .03), .4, 0., (1.5, .62, .10))); w.boots(C, 'rubber', 'sole', .250); w.trousers(C, 'trousers cloth', wide=.012, calf=.014, cuff=.17, tuck=True); w.coat(C, 'coat cloth', hem=.48, open_=.012, wide=.022, sleeve=.018, flare=1.02); w.collar(C, 'coat cloth'); w.head(C); w.hair(C, 'hair'); w.beanie(C, 'coat cloth', low=.036, tall=.004, fold=False); w.peak(C, 'orange lacquer'); w.visor(C, 'visor glass', -.028, .030); w.shoulders(C, 'orange lacquer', (.024, .040)); w.forearms(C, 'panel', (.020, .034), .62); w.gloves(C, 'rubber', .04, .004); w.belt(C, 'strap cloth', 'orange lacquer', on=('coat',), wide=.055); w.strap(C, 'strap cloth', 1, .036); return C
@kind
def voss():
    C = unlit('voss', 0, brass_metal=((.50, .33, .10), .4, 1.), ember_glass=((.35, .16, .03), .15, 0., (.9, .38, .06)), hat_cloth=((.040, .036, .034), .9), hair=((.42, .41, .40), .6)); w.boots(C, 'leather', 'sole', .24); w.trousers(C, 'dark cloth', wide=.012); w.jacket(C, 'wrap', wide=.014, sleeve=.012, hem=.95); w.coat(C, 'dark cloth', hem=.34, open_=.045, wide=.026, sleeve=.026, flare=1.15); w.scarf(C, 'wrap', up=.036); w.collar(C, 'dark cloth', .09); w.head(C); w.hair(C, 'hair', back=.004); w.hat(C, 'hat cloth', 'brass metal', wide=.095, tall=.150); w.gloves(C, 'leather', .03, .003); w.strap(C, 'leather', 1, .035, ('coat', 'jacket'))
    for i, a in enumerate((-60, -30, 35, 65)): b = np.radians(a); c = V(np.sin(b)*.25, .985, np.cos(b)*.215); C.solid(f'vial{i}', cone(c-V(0, .030, 0), c+V(0, .022, 0), .016, .013), 'ember glass', (c-.05, c+.05), .006, 60, 'hips', hard=False, key=f'vial{i}')
    w.belt(C, 'leather', 'brass metal', on=('jacket', 'coat')); return C
@kind
def adaeze():
    C = stairs('adaeze', 4, (.30, .075, .055), (.40, .36, .28), (.060, .055, .070), gold_cloth=((.55, .37, .09), .75), sea_cloth=((.05, .22, .24), .85)); w.boots(C, 'leather', 'sole', .105, wide=.94); w.trousers(C, 'trousers cloth', wide=.040, calf=.056, long=1.0, cuff=.150); w.jacket(C, 'linen cloth', wide=.022, sleeve=.034, hem=.86, short=.10, vee=.15, long=1.05, band=False); w.wraps(C, 'gold cloth', 9); w.head(C); w.hands(C); w.hair(C, 'hair', back=.010, knot=True); w.scarf(C, 'sea cloth', up=.033, fat=.8); w.sash(C, 'sash cloth', y=1.00, tall=.030); w.sash(C, 'gold cloth', y=1.065, tall=.024, side=-1, ends=.46); w.sash(C, 'sea cloth', y=1.12, tall=.020, ends=.56); return C
@kind
def marit():
    C = maker('marit', 2, (.33, .23, .075), (.10, .13, .165), (.80, .62, .10), (.02, .12, .18), copper_metal=((.60, .28, .12), .35, 1.), hair=((.46, .45, .43), .6), lamp=((.02, .04, .06), .4, 0., (.10, .55, 1.3))); w.boots(C, 'rubber', 'sole', .260, wide=1.08); w.trousers(C, 'trousers cloth'); w.jacket(C, 'trousers cloth', wide=.018, sleeve=.018); w.jacket(C, 'coat cloth', wide=.034, sleeve=.020, short=.42, arms=1.0, open_=.045, hem=.88, name='jacket2'); w.scarf(C, 'knit', up=.031); w.head(C); w.hair(C, 'hair', back=.007, knot=True); w.goggles(C, 'leather', 'visor glass'); w.gloves(C, 'rubber', .06, .007); w.forearms(C, 'copper metal', (.022, .030), .50); w.belt(C, 'leather', 'copper metal', on=('jacket', 'trousers'), wide=.055); w.pouches(C, 'leather', (-75, -45, 45, 75, 140, 220)); w.roll(C, 'copper metal'); w.box_at(C, 'meter', 'lamp', (-.09, 1.36, .2), (0, 0, 1), (.026, .014, .006), ('jacket2', 'jacket')); return C
@kind
def auctioneer():
    C = who('auctioneer', 0, trousers_cloth=((.075, .062, .050), .85), coat_cloth=((.33, .265, .175), .7), shirt_cloth=((.55, .52, .46), .85), brass_metal=((.66, .46, .16), .30, 1.), inside=((.008, .007, .010), .9), leather=((.030, .024, .028), .5), sole=RUB, hat_cloth=((.060, .048, .040), .7), silk=((.035, .155, .175), .5)); w.boots(C, 'leather', 'sole', .15, wide=.95); w.trousers(C, 'trousers cloth', wide=.010); w.jacket(C, 'shirt cloth', wide=.010, sleeve=.010, hem=.95, long=1.03, arms=1.04); w.coat(C, 'coat cloth', hem=.50, open_=.06, wide=.018, sleeve=.016, flare=.95, long=1.04); w.collar(C, 'coat cloth', .10); w.scarf(C, 'silk', fat=.8); w.head(C); w.full_mask(C, 'brass metal', 1); w.hair(C, 'hat cloth'); w.gloves(C, 'shirt cloth', .03, .002); w.sash(C, 'silk', ends=.20, tall=.035); return C
@kind
def quill():
    C = who('quill', 2, trousers_cloth=((.050, .055, .066), .85), coat_cloth=((.058, .064, .078), .75), paper=((.62, .60, .53), .9), steel=STEEL, inside=((.02, .05, .06), .5, 0., (.10, .80, .95)), black_lacquer=((.018, .019, .024), .22), leather=((.028, .028, .032), .5), sole=RUB); w.boots(C, 'leather', 'sole', .16, wide=.95); w.trousers(C, 'trousers cloth', wide=.010); w.coat(C, 'coat cloth', hem=.40, open_=0, wide=.016, sleeve=.013, flare=.90, long=1.03, arms=1.05); w.collar(C, 'coat cloth', .11); w.scarf(C, 'paper', fat=.75); w.head(C); w.full_mask(C, 'black lacquer', 2); w.hair(C, 'black lacquer'); w.gloves(C, 'leather', .03, .002); w.belt(C, 'leather', 'steel', on=('coat',)); w.bag(C, 'leather', -1, (.085, .11, .030)); w.strap(C, 'steel', 1, .014); return C

# ================================================================ who has which body. Those who come in numbers have several, and every mesh comes in more than one colouring
BUILD = dict(bottler='short', prybar='broad', lookout='lean', chainhand='tall', stoker='heavy', barker='man', breacher='broad', longeye='lean', mender='woman', veil='lean', thread='woman', twice='lean', snuffer='tall', answer='man', anchor='heavy', reel='lean', longstaff='woman', hive='short', fuse='man', jammer='woman', downdraft='lean', ferro='broad',
    dunmore='woman', orrell='broad', corrow='tall', voss='old', adaeze='woman', marit='old', auctioneer='tall', quill='lean', scuffler='lean', gate='broad', bracket='man')
MORE = dict(scuffler=[('b', 'short', {'coat cloth': (.105, .125, .085), 'scarf': (.40, .33, .14), 'knit': (.24, .08, .06), 'skin': SKIN[3]}, ('cap', 'capfold')), ('c', 'woman', {'coat cloth': (.17, .055, .060), 'scarf': (.10, .13, .16), 'knit': (.30, .27, .20), 'skin': SKIN[1]}), ('d', 'heavy', {'coat cloth': (.085, .095, .125), 'scarf': (.16, .15, .14), 'knit': (.13, .10, .05), 'skin': SKIN[4]}, ('scarf',))],
    bottler=[('b', 'old', {'coat cloth': (.19, .15, .12), 'scarf': (.13, .17, .20), 'knit': (.07, .08, .07), 'skin': SKIN[1]}, ('cap', 'capfold'))], gate=[('b', 'heavy', {'coat cloth': (.125, .100, .075), 'knit': (.12, .07, .04), 'skin': SKIN[4]}, ('cap', 'capfold'))], bracket=[('b', 'woman', {'skin': SKIN[3]})], veil=[('b', 'woman', {'dark cloth': (.026, .020, .026), 'wrap': (.042, .030, .036)})], prybar=[('b', 'man', {'coat cloth': (.09, .11, .13), 'knit': (.10, .15, .12), 'skin': SKIN[0]}, ('scarf',))])
# whose face it is, and how they wear their hair. 'under': cropped, below a cap or a hood
FACE_OF = dict(scuffler=('anton', 'under'), scuffler_b=('wen', 'curls'), scuffler_c=('nadia', 'under'), scuffler_d=('bruno', 'under'), bottler=('sami', 'under'), bottler_b=('emil', 'thin'), prybar=('ilir', 'under'), prybar_b=('anton', 'under'), lookout=('wen', 'under'), gate=('bruno', 'under'), gate_b=('osei', 'buzz'), chainhand=('osei', 'under'), stoker=('bruno', 'under'), barker=('sami', 'side'), longeye=('wen', 'under'), mender=('ife', 'under'), bracket=('plain', 'under'), bracket_b=('ruth', 'under'),
    thread=('ruth', 'knot'), answer=('osei', 'under'), anchor=('ilir', 'under'), reel=('sami', 'knot'), longstaff=('mara', 'under'), hive=('emil', 'under'), fuse=('osei', 'under'), jammer=('nadia', 'under'), downdraft=('ilir', 'under'), ferro=('osei', 'under'), dunmore=('ruth', 'bob'), orrell=('mara', 'knot'), corrow=('emil', 'under'), voss=('emil', 'thin'), adaeze=('ife', 'knot'), marit=('ruth', 'knot'))
def shades(C):      # two more colourings of whatever they wear on top
    top = [p for p in C.palette if p['name'] in ('coat cloth', 'trousers cloth', 'scarf', 'knit', 'linen cloth', 'sash cloth', 'shirt cloth')]; f = lambda c, h, k: [round(float(x), 4) for x in np.clip(np.array(c)*k*(1+np.array(h)), .004, .7)]
    return [{p['name']: f(p['color'], h, k) for p in top} for h, k in (((.12, 0, -.14), .72), ((-.14, .02, .14), 1.22))]
if __name__ == '__main__':
    todo = [a for a in sys.argv[1:] if not a.startswith('-')]; todo = [k for k in KIND if k != 'shade'] if todo == ['all'] else todo
    for k in todo:
        C = KIND[k](); buf = C.buf; fin = shades(C) if k in ('scuffler', 'bottler', 'prybar', 'lookout', 'gate', 'chainhand', 'barker', 'answer', 'anchor', 'reel', 'longstaff') else (); C.save(build=BUILD.get(k, 'man'), finishes=fin, face=FACE_OF.get(k))
        for s, b, c, *less in MORE.get(k, ()): C.buf = buf; C.save(f'crew_{k}_{s}', b, c, fin, less=less[0] if less else (), face=FACE_OF.get(f'{k}_{s}'))
