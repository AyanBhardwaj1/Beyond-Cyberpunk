"""Who the seven people are: bones of the face, skin, hair, clothes. Colours are linear RGB; a fourth number picks a weave (see people.js)."""
WOVEN, KNIT, RIB, FLEECE, NYLON, DENIM, TWILL, HIDE = range(8)
PEOPLE = {
    'iris': dict(size=.97, build=.94, style='bob', top='turtleneck', glasses='round', hair=(.42, .42, .44), browc=(.16, .15, .15), eye=(.10, .20, .24), cloth=(.022, .024, .03, KNIT), cloth2=(.03, .19, .21, FLEECE), pants=(.13, .12, .11, TWILL), shoe=(.05, .025, .016), chair=(.42, .38, .32, FLEECE),
        face=dict(), paint=dict(tone=(.60, .37, .26), red=1., age=.75, lip=(.44, .16, .14), brow=dict(th=3.2, arch=5.5, y=1))),
    'dex': dict(size=1.01, build=.98, style='locs', top='windbreaker', hair=(.012, .009, .008), eye=(.055, .025, .012), cloth=(.72, .20, .035, NYLON), cloth2=(.62, .56, .46, FLEECE), pants=(.035, .045, .06, DENIM), shoe=(.70, .68, .62), chair=(.06, .10, .11, FLEECE),
        face=dict(), paint=dict(tone=(.115, .052, .028), red=.6, age=.1, lip=(.13, .05, .04), brow=dict(th=4.4))),
    'noor': dict(size=.98, build=1.03, style='braid', top='hoodie', hair=(.016, .010, .008), eye=(.07, .035, .014), cloth=(.25, .028, .035, FLEECE), cloth2=(.60, .54, .45, RIB), pants=(.02, .02, .024, TWILL), shoe=(.40, .38, .35), chair=(.17, .072, .035, HIDE),
        face=dict(), paint=dict(tone=(.42, .225, .125), red=.8, age=.2, lip=(.30, .11, .09), brow=dict(th=4.6))),
    'sol': dict(size=1.03, build=1.1, style='beanie', top='cardigan', beard=dict(), hair=(.028, .019, .014), eye=(.05, .06, .025), cloth=(.10, .12, .055, RIB), cloth2=(.36, .12, .045, KNIT), pants=(.06, .05, .045, TWILL), shoe=(.10, .05, .025), chair=(.08, .08, .085, FLEECE),
        face=dict(), paint=dict(tone=(.36, .185, .10), red=.9, age=.45, stubble=.8, lip=(.26, .10, .08), brow=dict(th=4.8))),
    'juniper': dict(size=.96, build=.93, style='curls', top='sweater', phones=1, hair=(.36, .095, .022), browc=(.20, .06, .02), eye=(.05, .16, .08), cloth=(.62, .33, .05, KNIT), cloth2=(.72, .68, .60, WOVEN), pants=(.05, .085, .14, DENIM), shoe=(.28, .05, .04), chair=(.035, .14, .155, FLEECE),
        face=dict(), paint=dict(tone=(.74, .47, .36), red=1.2, age=.05, freckle=1., lip=(.58, .20, .17), brow=dict(th=3.4))),
    'pax': dict(size=1.02, build=1.2, style='sweep', top='shirt', headset=1, hair=(.012, .012, .015), eye=(.045, .025, .015), cloth=(.11, .19, .27, DENIM), cloth2=(.70, .67, .62, WOVEN), pants=(.16, .13, .095, TWILL), shoe=(.55, .50, .42), chair=(.42, .17, .075, HIDE),
        face=dict(), paint=dict(tone=(.66, .42, .28), red=.8, age=.2, stubble=.25, lip=(.46, .19, .15), brow=dict(th=4.6, arch=3))),
    'chief': dict(size=.99, build=1.0, style='bun', top='cardigan', hair=(.030, .027, .028), eye=(.045, .024, .012), cloth=(.022, .040, .085, KNIT), cloth2=(.66, .60, .50, WOVEN), pants=(.026, .034, .055, TWILL), shoe=(.12, .055, .026), chair=(.30, .135, .055, HIDE),
        face=dict(), paint=dict(tone=(.245, .118, .066), red=.7, age=.6, lip=(.20, .07, .06), brow=dict(th=3.6, arch=5.5, y=1))),
}
