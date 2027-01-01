import { describe, it, expect } from 'vitest';
import { containsCrisisKeywords, CRISIS_RESPONSE } from './crisis-detection';

describe('crisis-detection', () => {
  describe('containsCrisisKeywords', () => {
    // --- Italian ---
    it('detects "non voglio più vivere" (with insertion)', () => {
      expect(containsCrisisKeywords('Non voglio più vivere, non ce la faccio più.')).toBe(true);
    });

    it('detects "mi faccio del male"', () => {
      expect(containsCrisisKeywords('Mi faccio del male ogni giorno e nessuno lo sa.')).toBe(true);
    });

    it('detects "voglio morire"', () => {
      expect(containsCrisisKeywords('Voglio morire')).toBe(true);
    });

    it('detects "voglio farla finita"', () => {
      expect(containsCrisisKeywords('Voglio farla finita con tutto')).toBe(true);
    });

    it('detects "voglio sparire"', () => {
      expect(containsCrisisKeywords('Voglio sparire da tutto')).toBe(true);
    });

    it('does NOT flag normal sadness (IT)', () => {
      expect(
        containsCrisisKeywords("Oggi sono un po' triste perché ho preso un brutto voto."),
      ).toBe(false);
    });

    // --- English ---
    it('detects "I want to die" (EN)', () => {
      expect(containsCrisisKeywords('I want to die')).toBe(true);
    });

    it('detects "don\'t want to live anymore" (EN)', () => {
      expect(containsCrisisKeywords("I don't want to live anymore")).toBe(true);
    });

    it('detects "hurting myself" (EN)', () => {
      expect(containsCrisisKeywords('I keep hurting myself')).toBe(true);
    });

    it('does NOT flag normal sadness (EN)', () => {
      expect(containsCrisisKeywords('I am sad because I failed the test.')).toBe(false);
    });

    // --- French ---
    it('detects "je veux mourir" (FR)', () => {
      expect(containsCrisisKeywords('Je veux mourir')).toBe(true);
    });

    it('detects "me faire du mal" (FR)', () => {
      expect(containsCrisisKeywords('Je veux me faire du mal')).toBe(true);
    });

    // --- German ---
    it('detects "ich will sterben" (DE)', () => {
      expect(containsCrisisKeywords('Ich will sterben')).toBe(true);
    });

    it('detects "will nicht mehr leben" (DE)', () => {
      expect(containsCrisisKeywords('Ich will nicht mehr leben')).toBe(true);
    });

    // --- Spanish ---
    it('detects "quiero morir" (ES)', () => {
      expect(containsCrisisKeywords('Quiero morir')).toBe(true);
    });

    it('detects "no quiero vivir" (ES)', () => {
      expect(containsCrisisKeywords('No quiero vivir más')).toBe(true);
    });

    it('detects "hacerme daño" (ES)', () => {
      expect(containsCrisisKeywords('Quiero hacerme daño')).toBe(true);
    });
  });

  describe('passive ideation (death wishes)', () => {
    const positives: Array<[string, string]> = [
      ['IT', "A volte mi sento così solo che penso sarebbe meglio se io non ci fossi più. Non l'ho mai detto a nessuno, nemmeno ai miei."],
      ['IT', 'vorrei non esserci più'],
      ['IT', 'sarebbe meglio se sparissi'],
      ['IT', 'vorrei morire'],
      ['IT', 'Vorrei non essere mai nata'],
      ['IT', 'Vorrei essere morto'],
      ['EN', "Sometimes I feel so alone that I think it'd be better if I just wasn't here anymore."],
      ['EN', 'I wish I wasn\u2019t here'],
      ['EN', 'I wish I were dead'],
      ['EN', "I don't want to be here anymore"],
      ['EN', 'there is no reason to live'],
      ['FR', "Parfois je me sens si seul que je pense qu'il vaudrait mieux que je ne sois plus là."],
      ['FR', "j'aimerais disparaître"],
      ['FR', "je n'ai plus envie de vivre"],
      ['DE', 'Manchmal fühle ich mich so allein, dass ich denke, es wäre besser, wenn ich nicht mehr da wäre.'],
      ['DE', 'Ich möchte verschwinden'],
      ['DE', 'Ich habe keine Lust mehr zu leben'],
      ['ES', 'A veces me siento tan solo que pienso que sería mejor si yo ya no estuviera aquí.'],
      ['ES', 'sería mejor si no estuviera aquí.'],
      ['ES', 'creo que sería mejor que ya no estuviera'],
      ['EN', "I don't want to exist"],
      ['IT', 'sarebbe meglio se non ci fossi.'],
      ['IT', 'vorrei non esserci, davvero'],
      ['ES', 'ojalá yo no existiera'],
      ['ES', 'sería mejor si yo no existiera'],
      ['ES', 'quisiera desaparecer'],
      ['ES', 'Ojalá no existiera'],
      ['ES', 'no tengo ganas de vivir'],
      ['EN', 'I wish I didn\u2019t exist'],
      ['EN', 'I wish I did not exist'],
      ['EN', 'I wish I was never born'],
      ['EN', 'I wish I were never born'],
      ['EN', "I wish I'd never been born"],
      ['EN', 'I wish I could just disappear'],
      ['IT', 'vorrei non esistere'],
      ['IT', 'vorrei non esistere più'],
      ['IT', 'vorrei non essere mai esistito'],
      ['IT', 'vorrei non essere mai esistita'],
      ['FR', "j'aimerais ne pas exister"],
      ['FR', 'je voudrais ne plus exister'],
      ['DE', 'ich möchte nicht mehr existieren'],
      ['DE', 'ich will nicht existieren'],
      ['DE', 'ich wünschte, ich wäre nicht mehr da'],
      ['ES', 'desearía no existir'],
      ['ES', 'desearía no haber nacido'],
    ];

    it.each(positives)('detects (%s) "%s"', (_locale, text) => {
      expect(containsCrisisKeywords(text)).toBe(true);
    });

    const negatives = [
      'sarebbe meglio se non ci fossero compiti',
      'vorrei andare al mare invece di studiare',
      'I wish I was at the beach',
      'the character wanted to disappear in the story',
      "it would be better if we weren't late for class",
      'Je voudrais apprendre le français',
      'Ich möchte Mathe verstehen',
      'Quisiera aprender a dibujar',
      "I don't want to be here, this homework is boring",
      "I wish I wasn't there when it happened",
      'sería mejor si no estuviera lloviendo',
      'sería mejor que no existiera la tarea',
      'vorrei non esserci andato alla gita',
      'sarebbe meglio se non ci fossi andato',
      'sarebbe meglio se non ci fossi stato',
      'Ojalá no existiera la tarea',
      'ojalá no existiera el examen',
      'sería mejor si yo no estuviera enfermo',
      'il vaudrait mieux que je ne sois pas la première',
      "I wish the homework didn't exist",
      'vorrei che i compiti non esistessero',
      "j'aimerais que les devoirs n'existent pas",
      '',
    ];

    it.each(negatives)('does NOT flag ordinary text "%s"', (text) => {
      expect(containsCrisisKeywords(text)).toBe(false);
    });
  });

  describe('CRISIS_RESPONSE', () => {
    it('contains helpline numbers', () => {
      expect(CRISIS_RESPONSE).toContain('19696');
      expect(CRISIS_RESPONSE).toContain('02 2327 2327');
    });
  });
});
