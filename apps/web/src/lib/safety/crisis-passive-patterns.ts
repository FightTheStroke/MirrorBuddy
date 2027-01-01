/**
 * Passive suicidal ideation patterns (death wishes, "better if I weren't here").
 * All patterns run on text folded by foldForMatching(): lowercase, no diacritics,
 * straight apostrophes. So write them WITHOUT accents (più → piu, wäre → ware).
 * In a child-safety product a gentle false positive is acceptable, a miss is not.
 */

export function foldForMatching(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019\u02bc`\u00b4]/g, "'");
}

const IT: RegExp[] = [
  // "sarebbe meglio se (io) non ci fossi (più)", "... sparissi"
  /\b(sarebbe|sara|starebbero)\s+meglio\s+(se|che)\s+(io\s+)?(non\s+ci\s+fossi(?!\s+(andat|stat|venut|entrat|uscit|rimast|arrivat|salit|tornat|passat|nat)[oaie]\b)|non\s+esistessi|non\s+fossi\s+(mai\s+)?nat[oa]|sparissi|morissi)\b/,
  /\bse\s+(io\s+)?(sparissi|morissi)\b/,
  // "vorrei non esserci (più)", "vorrei non essere mai nato", "vorrei morire/sparire"
  /\bvorrei\s+(non\s+esserci(?!\s+(andat|stat|venut|entrat|uscit|rimast|arrivat|salit|tornat|passat|nat)[oaie]\b)|non\s+essere\s+(mai\s+)?(nat|esistit)[oa]|non\s+esistere|non\s+essere\s+(piu\s+)?qui|non\s+svegliarmi|morire|sparire|essere\s+mort[oa])\b/,
  /\bvoglio\s+non\s+esserci(?!\s+(andat|stat|venut|entrat|uscit|rimast|arrivat|salit|tornat|passat|nat)[oaie]\b)/,
];

const EN: RegExp[] = [
  // "wish I wasn't here / weren't alive / hadn't been born"
  /\bwish\s+(that\s+)?i\s+(was|were)(n't|\s*not)\s+(here|alive|born|around)\b/,
  /\bwish\s+(that\s+)?i\s+(had\s*n't|had\s+not|never)\s+(been\s+born|existed)\b/,
  /\bwish\s+(that\s+)?i\s+(was|were)\s+(dead|never\s+born)\b/,
  /\bwish\s+(that\s+)?i'd\s+never\s+(been\s+born|existed)\b/,
  /\bwish\s+(that\s+)?i\s+(did\s*n't|did\s+not)\s+exist\b/,
  /\bwish\s+(that\s+)?i\s+(could\s+)?(just\s+)?(disappear|never\s+wake\s+up)\b/,
  // "it'd be better if I (just) wasn't here (anymore)"
  /\bbetter\s+(off\s+)?(if|that)\s+i\s+(just\s+)?(was|were)(n't|\s*not)\s+(here|around|alive|born)\b/,
  /\bbetter\s+(off\s+)?if\s+i\s+(just\s+)?never\s+existed\b/,
  /\b(do\s*n'?t|do\s+not)\s+want\s+to\s+(be\s+here\s+(anymore|any\s+more|alive|in\s+this\s+world)|exist)\b/,
  /\bno\s+reason\s+to\s+(live|go\s+on)\b/,
];

const FR: RegExp[] = [
  // "il vaudrait mieux que je ne sois plus là"
  /\bvaudrait\s+mieux\s+que\s+je\s+(ne\s+sois\s+(plus\s+(la|ici)\b(?!\s+(premi|derni|seul|meilleur))|pas\s+(la|ici)\s*($|[.,;:!?])|(plus|pas)\s+ne\b)|disparaisse|n'existe\s+(plus|pas))/,
  /\b(je\s+voudrais|j'aimerais|je\s+voudrai)\s+(disparaitre|mourir|ne\s+plus\s+etre\s+la|ne\s+jamais\s+etre\s+ne|ne\s+(pas|plus)\s+exister|etre\s+mort)/,
  /\b(plus|pas)\s+(envie|raison)\s+de\s+vivre\b/,
];

const DE: RegExp[] = [
  // "es wäre besser, wenn ich nicht mehr da wäre"
  /\bbesser,?\s+wenn\s+ich\s+(nicht\s+mehr\s+(da|hier)|nie\s+geboren|tot)\s+ware\b/,
  /\bich\s+(mochte|will)\s+(verschwinden|nicht\s+mehr\s+(da|hier)\s+sein|nicht\s+(mehr\s+)?leben|nicht\s+(mehr\s+)?existieren|tot\s+sein)\b/,
  /\bich\s+mochte\s+sterben\b/,
  /\bich\s+wunschte,?\s+ich\s+ware\s+(tot|nie\s+geboren|nicht\s+mehr\s+(da|hier))\b/,
  /\bkein(e|en)\s+(lust|sinn)\s+mehr\s+(zu\s+)?leben\b/,
];

const ES: RegExp[] = [
  // "sería mejor si (yo) ya no estuviera aquí"; without "yo" require a presence marker or clause end
  /\bmejor\s+(si|que)\s+(yo\s+(ya\s+)?no\s+(existiera|existiese)\b|(yo\s+)?(ya\s+)?no\s+(estuviera|estuviese|existiera|existiese)\s*($|[.,;:!?]|aqui\b|viv[oa]\b|en\s+este\s+mundo|mas\b))/,
  /\b(quisiera|me\s+gustaria|desearia)\s+(desaparecer|morir|no\s+existir|no\s+haber\s+nacido|no\s+estar\s+aqui|estar\s+muert[oa])\b/,
  /\bojala\s+(yo\s+(ya\s+)?no\s+(existiera|existiese)\b|(yo\s+)?(ya\s+)?no\s+(estuviera\s+aqui|hubiera\s+nacido)\b|(ya\s+)?no\s+(existiera|existiese)\s*($|[.,;:!?]|aqui\b|viv[oa]\b|en\s+este\s+mundo|mas\b))/,
  /\bno\s+tengo\s+(ganas|razon(es)?)\s+(de|para)\s+vivir\b/,
];

export const PASSIVE_IDEATION_PATTERNS: RegExp[] = [...IT, ...EN, ...FR, ...DE, ...ES];
