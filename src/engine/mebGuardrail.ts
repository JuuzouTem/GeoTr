/**
 * MEB 2018 Ortaöğretim Matematik Dersi (9-12. Sınıflar) Geometri
 * Otomatik Müfredat Dışı Terim, Formül ve Sembol Denetleyicisi (Guardrail).
 */

export interface GuardrailRule {
  id: string;
  kazanimRef: string;
  description: string;
  pattern: RegExp;
}

export const FORBIDDEN_MEB_RULES: GuardrailRule[] = [
  {
    id: 'no-internal-external-bisector-length',
    kazanimRef: '9.4.3.1-b',
    description: 'İç ve dış açıortay uzunluk formülleri müfredat dışıdır.',
    pattern: /(?:iç|dış)\s+açıortay\s+uzunlu[kğ]u?\s+formül|n_A\^2\s*=|n'_A\^2\s*=/i,
  },
  {
    id: 'no-median-length-formula',
    kazanimRef: '9.4.3.2-ç',
    description: 'Kenarortay uzunluk formülü müfredat dışıdır.',
    pattern: /kenarortay\s+uzunlu[kğ]u?\s+formül|2\s*V_?a\^2|2\s*v_?a\^2/i,
  },
  {
    id: 'no-heron-or-banned-area-formulas',
    kazanimRef: '9.4.5.1',
    description: 'Heron, u·r ve abc/4R üçgen alan formülleri müfredat dışıdır.',
    pattern: /\bheron\b|\\sqrt\s*\{\s*u\s*\(u\s*-|u\s*\\cdot\s*r|\babc\s*\/\s*4R|\\frac\{abc\}\{4R\}/i,
  },
  {
    id: 'no-polygon-diagonal-formula',
    kazanimRef: '10.5.1.1-c',
    description: 'Çokgenlerde köşegen sayısı formülü ve genel çokgen alan problemleri yasaktır.',
    pattern: /n\s*\(\s*n\s*-\s*3\s*\)\s*\/\s*2|\\frac\{n\(n-3\)\}\{2\}|köşegen\s+sayısı\s+formül/i,
  },
  {
    id: 'no-oblique-solids',
    kazanimRef: '10.6.1.1-a / 11.6.1.1',
    description: 'Eğik prizma, eğik piramit, eğik silindir ve eğik koni müfredat dışıdır.',
    pattern: /eğik\s+(?:prizma|piramit|silindir|koni)|(?:beşgen|yedigen|sekizgen)\s+(?:dik\s+)?(?:prizma|piramit)/i,
  },
  {
    id: 'no-circle-power-or-common-tangent',
    kazanimRef: '11.5.3.1-c',
    description: 'İki çemberin ortak teğeti ve çemberde kuvvet formülleri yasaktır.',
    pattern: /ortak\s+(?:iç|dış)?\s*teğet|çemberde\s+kuvvet|teğet-kesen\s+kuvvet|kuvvet\s+ekseni/i,
  },
  {
    id: 'no-banned-analytic-geometry',
    kazanimRef: '11.2.1 / 12.4.1.1-b',
    description: 'İki doğru arası açının tanjantı, açıortay denklemi, determinant alan ve doğrunun doğruya simetrisi yasaktır.',
    pattern: /iki\s+doğru\s+arasındaki\s+(?:dar\s+)?açının\s+tanjant|açıortay\s+doğrusu\s+denklem|determinant(?:la)?\s+alan|doğrunun\s+doğruya\s+göre\s+simetri/i,
  },
  {
    id: 'no-conics-or-parametric-circle',
    kazanimRef: '12.7.1',
    description: 'Elips, hiperbol, parametrik çember denklemi ve teğet ezber formülleri yasaktır.',
    pattern: /\belips\b|\bhiperbol\b|parametrik\s+çember/i,
  },
  {
    id: 'meb-symbol-triangle-notation',
    kazanimRef: 'MEB 2018 Sembol Standardı',
    description: 'MEB 2018 standardında \\triangle yerine \\widehat{ABC} (veya \\mebtri{ABC}) kullanılır.',
    pattern: /\\triangle\s*[A-Z]{3}|\\angle\s*[A-Z]{3}/,
  },
];

export interface GuardrailViolation {
  sourceId: string;
  ruleId: string;
  kazanimRef: string;
  description: string;
  matchedText: string;
}

export function auditContentEntry(sourceId: string, text: string): GuardrailViolation[] {
  const violations: GuardrailViolation[] = [];
  const lowerTr = text.toLocaleLowerCase('tr-TR');
  for (const rule of FORBIDDEN_MEB_RULES) {
    const target = rule.id.startsWith('meb-symbol-') ? text : lowerTr;
    const match = target.match(rule.pattern);
    if (match) {
      violations.push({
        sourceId,
        ruleId: rule.id,
        kazanimRef: rule.kazanimRef,
        description: rule.description,
        matchedText: match[0],
      });
    }
  }
  return violations;
}

export function auditCurriculumEntries(entries: Array<{ id: string; text: string }>): GuardrailViolation[] {
  const all: GuardrailViolation[] = [];
  for (const entry of entries) {
    all.push(...auditContentEntry(entry.id, entry.text));
  }
  return all;
}
