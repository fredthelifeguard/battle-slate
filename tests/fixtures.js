"use strict";
/* Made-up rosters in each format the importers read. Stats here are placeholders, not real datasheets. */
const FIX = {};

/* Official app export: title, faction, detachment and battle size up top, bulleted wargear. */
FIX.gwApp = `Iron Tide (1,000 Points)

Chaos Space Marines
Soulforged Warpack
Incursion (1,000 Points)

CHARACTERS

Lord Discordant on Helstalker (195 Points)
  • Warlord
  • 1x Baleflamer
  • 1x Bladed limbs
  • 1x Impaler chainglaive
  • Enhancements: Conduit of Chaos (20 pts)

Warpsmith (70 Points)
  • 1x Forge weapon
  • 1x Plasma pistol

BATTLELINE

Legionaries (90 Points)
  • 1x Aspiring Champion
     ◦ 1x Astartes chainsword
     ◦ 1x Plasma pistol
  • 4x Legionary
     ◦ 4x Astartes chainsword
     ◦ 4x Bolt pistol

OTHER DATASHEETS

Forgefiend (645 Points)
  • 2x Ectoplasma cannon
  • 1x Armoured limbs

Exported with App Version: v1.40.0 (1), Data Version: v700
`;

/* BattleScribe text export: plus-sign headings, square-bracket points, dotted model lines. */
FIX.battlescribe = `++ Army Roster (Chaos - Chaos Space Marines) [1,000pts] ++

+ Configuration +

Battle Size: 1. Incursion (1000 Point limit)

Detachment: Soulforged Warpack

+ Character +

Lord Discordant on Helstalker [195pts]: Baleflamer, Impaler chainglaive, Conduit of Chaos [20pts]

Warpsmith [70pts]: Forge weapon, Plasma pistol

+ Battleline +

Legionaries [90pts]
. Aspiring Champion: Astartes chainsword, Plasma pistol
. 4x Legionary: 4x Astartes chainsword, 4x Bolt pistol

+ Vehicle +

Forgefiend [645pts]: 2x Ectoplasma cannon, Armoured limbs

++ Total: [1,000pts] ++
`;

/* Tournament-style compact export. */
FIX.wtc = `+++++++++++++++++++++++++++++++++++++++++++++++
+ FACTION KEYWORD: Chaos - Chaos Space Marines
+ DETACHMENT: Soulforged Warpack
+ TOTAL ARMY POINTS: 1000pts
+
+ WARLORD: Char1: Lord Discordant on Helstalker
+ ENHANCEMENT: Conduit of Chaos (on Char1: Lord Discordant on Helstalker)
+ NUMBER OF UNITS: 4
+++++++++++++++++++++++++++++++++++++++++++++++

Char1: 1x Lord Discordant on Helstalker (195 pts): Warlord, Baleflamer, Impaler chainglaive
Enhancement: Conduit of Chaos (+20 pts)
Char2: 1x Warpsmith (70 pts): Forge weapon, Plasma pistol

5x Legionaries (90 pts)
• 1x Aspiring Champion: Astartes chainsword, Plasma pistol
• 4x Legionary: 4 with Astartes chainsword, Bolt pistol

1x Forgefiend (645 pts): 2x Ectoplasma cannon, Armoured limbs
`;

/* Typed by hand, units as a bulleted list with no blank lines. */
FIX.handTyped = `Friday game
- Lord Discordant on Helstalker (195 pts)
- Warpsmith - 70pts
- Legionaries (90 pts)
1. Forgefiend: 645 points
Total: 1000 pts
`;

/* What yellowscribe.link/get_army_by_id returns for an 11th edition roster (trimmed, with invented numbers). */
FIX.yellowscribe = JSON.stringify({
  edition: "11e",
  order: ["aaaa0001", "aaaa0002"],
  armyData: {
    "aaaa0002": {
      name: "Legionaries", uuid: "aaaa0002", isSingleModel: false, rules: [], unassignedWeapons: [],
      factionKeywords: ["Heretic Astartes"], keywords: ["Infantry", "Battleline", "Chaos", "Legionaries"],
      abilities: {
        "Veterans of the Long War": {name: "Veterans of the Long War", desc: "Re-roll a wound roll of 1.\nWithin 6\\\" of an objective, re-roll the wound roll."},
        "Faction": {name: "Faction", desc: "Dark Pacts"}
      },
      models: {totalNumberOfModels: 5, models: {
        "m1": {name: "Aspiring Champion", number: 1, abilities: ["Veterans of the Long War"], weapons: [{name: "Astartes chainsword", number: 1}, {name: "Plasma pistol - standard", number: 1}, {name: "Plasma pistol - supercharge", number: 1}]},
        "m2": {name: "Legionary", number: 4, abilities: ["Veterans of the Long War"], weapons: [{name: "Astartes chainsword", number: 1}, {name: "Bolt pistol", number: 1}]}
      }},
      modelProfiles: {"Legionaries": {name: "Legionaries", m: "6\\\"", t: "4", sv: "3+", w: "2", ld: "6+", oc: "2", insv: null}},
      weapons: {
        "Bolt pistol": {name: "Bolt pistol", range: "12\\\"", a: "1", bsws: "3+", s: "4", ap: "0", d: "1", number: 1, abilities: "Pistol", shortAbilities: "Pistol"},
        "Plasma pistol - standard": {name: "Plasma pistol - standard", range: "12\\\"", a: "1", bsws: "3+", s: "7", ap: "-2", d: "1", number: 1, abilities: "Pistol", shortAbilities: "Pistol"},
        "Plasma pistol - supercharge": {name: "Plasma pistol - supercharge", range: "12\\\"", a: "1", bsws: "3+", s: "8", ap: "-3", d: "2", number: 1, abilities: "Hazardous, Pistol", shortAbilities: "Hazardous, Pistol"},
        "Astartes chainsword": {name: "Astartes chainsword", range: "Melee", a: "4", bsws: "3+", s: "4", ap: "-1", d: "1", number: 1, abilities: "-", shortAbilities: "-"}
      }
    },
    "aaaa0001": {
      name: "Forgefiend", uuid: "aaaa0001", isSingleModel: true, rules: [], unassignedWeapons: [],
      factionKeywords: ["Heretic Astartes"], keywords: ["Vehicle", "Walker", "Daemon", "Chaos", "Forgefiend"],
      abilities: {"Core": {name: "Core", desc: "Deadly Demise D3"}, "Blazing Salvoes": {name: "Blazing Salvoes", desc: "Hits of 6 are ＞ ordinary hits and score 1 extra hit."}},
      models: {totalNumberOfModels: 1, models: {"m1": {name: "Forgefiend", number: 1, abilities: [], weapons: [{name: "Ectoplasma cannon", number: 2}, {name: "Armoured limbs", number: 1}]}}},
      modelProfiles: {"Forgefiend": {name: "Forgefiend", m: "8\\\"", t: "10", sv: "3+", w: "12", ld: "6+", oc: "3", insv: "5+"}},
      weapons: {
        "Ectoplasma cannon": {name: "Ectoplasma cannon", range: "36\\\"", a: "D3", bsws: "3+", s: "10", ap: "-3", d: "3", number: 2, abilities: "Blast, Anti-Vehicle 4+\nAnti-Vehicle 4+: ", shortAbilities: "Blast, Anti-Vehicle 4+"},
        "Armoured limbs": {name: "Armoured limbs", range: "Melee", a: "4", bsws: "3+", s: "6", ap: "0", d: "1", number: 1, abilities: "-", shortAbilities: "-"}
      }
    }
  },
  uiHeight: "700", uiWidth: "1200", decorativeNames: "", baseScript: "-- a long Lua script sits here\n"
});

FIX.yellowscribeExpired = '{ "err": "Your roster code appears to have expired, please upload it again and get a new code." }';
