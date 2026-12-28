from wing_plan import *
c_ = lambda *q: dict(color=list(q))
# Curfew: three window shutters a side, five level slats each, that spread. A bar carries the first one out; its two front slats reach his back, the other three leave room for his arm (armtest.py)
BROAD = Shutter(deep=.110, z0=-.176, tilt=36., sweep=6., panels=[dict(at=(.108, 1.500), long=.770, shut=-90, open=20, way=1, z=0., slats=5, slide=.462, spar=.046, over=.0115, steps=(.060, .165, .400, .470, .530), outs=(.738, .721, .704, .687, .670), post=2), dict(at=(.110, .730), long=.940, shut=90, open=13, way=-1, z=.046, slats=5, slide=.462, ends=(.035, .915)), dict(at=(.110, 1.664), long=.940, shut=-90, open=13, way=1, z=.082, slats=5, slide=.462, ends=(.018, .925))],
    mount=[(.044, 1.512), (.140, 1.512), (.140, 1.345), (.044, 1.345)])
# Overcast: long and narrow, three jointed panels of two slats that lie close together
HOODED = Shutter(z0=-.176, tilt=36., sweep=14., deep=.100, stair=.092, panels=[dict(at=(.115, 1.500), long=.800, shut=-90, open=34, way=1, z=0., slats=3, arm=1, deep=.046, stair=.057, pile=0., ends=(.215, .765)), dict(at=(.1270, .700), long=1.000, shut=90, open=6, way=-1, z=.018, slats=2, ends=(.02, .985)), dict(at=(.1270, 1.700), long=1.080, shut=-90, open=-22, way=1, z=.036, slats=2, ends=(.02, 1.080))],
    mount=[(.050, 1.512), (.146, 1.512), (.146, 1.345), (.050, 1.345)])
LIST = [('wings_broad', 'BROAD', {'cape cloth': c_(.0170, .0165, .0145), 'armour': c_(.027, .026, .023), 'armour below': c_(.0151, .0146, .0129), 'cape lining': c_(.135, .128, .070), 'worn edge': c_(.043, .042, .037), 'amber seam': c_(.135, .128, .070)}),
        ('wings_hooded', 'HOODED', {'cape cloth': c_(.060, .064, .070), 'armour': c_(.040, .043, .048), 'cape lining': c_(.34, .32, .275), 'worn edge': c_(.30, .29, .27), 'amber seam': dict(color=[.7, .85, 1], emit=[2.0, 2.6, 3.4])})]
