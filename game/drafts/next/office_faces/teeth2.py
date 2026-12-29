import sys, os; O='$WORK/ofaces'; sys.path[:0]=[O+'/build']
import numpy as np, people_build as P
from figure import *; print('turn', P.TURN)
R=rot_m((0,P.TURN*.5,0)); print('axis z of a tooth on the left side (wanted x > 0):', R[:,2].round(2))
