"""Builds the people of the game into assets/cast: python cast_build.py [id ...]   (the hero has its own script).
   CAST_OUT=dir writes somewhere else, RAYS=10 is quick shading, CAST_CACHE=dir keeps finished parts between runs."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import choir, civilian
MAKE = dict(choir_blade=choir.choir_blade, choir_brute=choir.choir_brute, choir_lantern=choir.choir_lantern, choir_conductor=choir.choir_conductor, civilian=civilian.civilian)
if __name__ == '__main__':
    for n in sys.argv[1:] or MAKE: MAKE[n]()
