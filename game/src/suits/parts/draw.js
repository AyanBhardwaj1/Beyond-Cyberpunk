// Lines, panes and small solids of light for every suit: the batch of the gear (src/gear/draw.js: seg line arc flat face pool tri quad text mesh solid ghost), an own copy of its buffers, filled anew every picture.
// suits.js calls begin() before the first and end() after the last glow of a picture, so a suit or a part only adds to it: const D = await X.part('draw'); in glow: D.seg(...), D.quad(...). In draw(vp): D.solid(vp, mesh, model, look).
import { createDraw } from '../../gear/draw.js';
export default W => createDraw(W);
