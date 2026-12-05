// v2 environment art, packed into public/assets/env.png|json by the generator.
// Each module exports `art`: an array of { name, img, anchor? } — anchor is the ground-contact point in sprite px
// (defaults to bottom-centre). Glow companions are named `<name>@glow`.
import { art as ground } from './ground.mjs';
import { art as cafe } from './cafe.mjs';
import { art as street } from './street.mjs';
import { art as vehicles } from './vehicles.mjs';
import { art as interior } from './interior.mjs';
import { art as library } from './library.mjs';
import { art as boardgame } from './boardgame.mjs';
import { art as lounge } from './lounge.mjs';
import { art as gym } from './gym.mjs';
import { art as florist } from './florist.mjs';
import { art as rooms } from './rooms.mjs';

export const ENV = [...ground, ...cafe, ...street, ...vehicles, ...interior, ...library, ...boardgame, ...lounge, ...gym, ...florist, ...rooms];
