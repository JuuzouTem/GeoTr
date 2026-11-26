import type { UnitDef } from '../types/geometry';
import { formatTrNumber } from '../engine/geometryKernel';

export const GRADE_12_UNITS: UnitDef[] = [
  // =========================================================================
  // 12.4.1. ANALİTİK DÜZLEMDE TEMEL DÖNÜŞÜMLER (18 saat)
  // =========================================================================
  {
    id: '12.4.1',
    grade: 12,
    code: '12.4.1',
    title: 'Analitik Düzlemde Temel Dönüşümler',
    hours: 18,
    available: true,
    kazanimCodes: ['12.4.1.1', '12.4.1.2'],
    forbiddenNotes: [
      'Doğrunun başka bir doğruya göre simetrisi MEB 12.4.1.1-b gereği kapsam dışıdır.',
    ],
    kazanimlar: [
      // 12.4.1.1
      {
        code: '12.4.1.1',
        shortTitle: 'Öteleme, Dönme ve Simetri',
        title: 'Analitik düzlemde koordinatları verilen bir noktanın öteleme, dönme ve simetri dönüşümleri altındaki görüntüsünün koordinatlarını bulur.',
        symbolsLatex: '$T_{(a,b)}(x,y)=(x+a, y+b),\\; R_{90^\\circ}(x,y)=(-y,x),\\; S_{y=x}(x,y)=(y,x)$',
        summary: 'Öteleme, orijin etrafında dönme ve nokta/eksen/doğruya göre simetri dönüşümleri uzunluk ve açıları koruyan eşlik dönüşümleridir.',
        steps: [
          {
            id: '12.4.1.1-rotate',
            kazanimCode: '12.4.1.1',
            phase: 'explore',
            title: 'Orijin Etrafında Dönme Laboratuvarı',
            microPromptLatex:
              'Dönme açısı sürgüsünü ($\\theta$) hareket ettir ve $P(x, y)$ noktasının orijin etrafında pozitif yönde (saat yönünün tersine) nasıl döndüğünü izle. $90^\\circ$, $180^\\circ$ ve $270^\\circ$ konumlarındaki koordinat dönüşümünü keşfet.',
            scene: {
              id: 'sc_12411_rotate',
              viewBoxWorld: { minX: -5.5, maxX: 5.5, minY: -5.0, maxY: 5.0 },
              showGrid: true,
              showAxes: true,
              sliders: [
                { id: 'rot_deg', label: 'Dönme Açısı (θ)', min: 0, max: 360, step: 15, initial: 45, unit: '°' },
              ],
              points: [
                { id: 'O', label: 'O', initial: { x: 0, y: 0 }, constraint: { kind: 'fixed' } },
                { id: 'P', label: 'P', initial: { x: 3, y: 1 }, constraint: { kind: 'free', bounds: { minX: -4, maxX: 4, minY: -4, maxY: 4 } }, draggable: true, showCoordinates: true, colorRole: 'primary' },
                { id: 'Pp', label: "P'", initial: { x: 1.4, y: 2.8 }, constraint: { kind: 'rotated_origin', source: 'P', angleParam: 'rot_deg' }, showCoordinates: true, colorRole: 'amber' },
              ],
              objects: [
                { type: 'circle', id: 'c_orbit', center: 'O', radiusPoint: 'P', style: 'dashed', colorRole: 'muted' },
                { type: 'segment', id: 's_OP', from: 'O', to: 'P', showLength: true, colorRole: 'primary' },
                { type: 'segment', id: 's_OPp', from: 'O', to: 'Pp', showLength: true, colorRole: 'amber' },
              ],
            },
            liveReadouts: [
              {
                labelLatex: '$P(x, y)$',
                compute: (r) => `(${formatTrNumber(r.points.P?.x ?? 0, 1)}; ${formatTrNumber(r.points.P?.y ?? 0, 1)})`,
              },
              {
                labelLatex: "$P'(x', y')$",
                highlightId: 's_OPp',
                compute: (r) => `(${formatTrNumber(r.points.Pp?.x ?? 0, 1)}; ${formatTrNumber(r.points.Pp?.y ?? 0, 1)})`,
              },
              {
                labelLatex: 'Dönme Açısı $\\theta$',
                compute: (r) => `${formatTrNumber(r.sliders.rot_deg ?? 0, 0)}°`,
              },
            ],
            question: {
              kind: 'manipulative_target',
              id: 'mq_12411_rot',
              promptLatex: 'Dönme açısını tam **$90^\\circ$** yap ve $P(x, y) \\mapsto P\'(-y, x)$ kuralının sağlandığını doğrula.',
              evaluate: (r) => {
                const deg = r.sliders.rot_deg ?? 0;
                const passed = Math.abs(deg - 90) < 1;
                return {
                  passed,
                  feedbackLatex: passed
                    ? `Doğru! $90^\\circ$ pozitif dönmede $P(${formatTrNumber(r.points.P?.x ?? 0, 1)}, ${formatTrNumber(r.points.P?.y ?? 0, 1)}) \\mapsto P'(${formatTrNumber(r.points.Pp?.x ?? 0, 1)}, ${formatTrNumber(r.points.Pp?.y ?? 0, 1)})$ olur.`
                    : `Şu an dönme açısı $${deg}^\\circ$. Sürgüyü $90^\\circ$ değerine getir.`,
                };
              },
              hints: [
                { level: 1, highlightIds: ['s_OPp'], promptLatex: 'Pozitif yön saat yönünün tersidir.' },
                { level: 2, highlightIds: ['s_OPp'], promptLatex: 'Dönme Açısı sürgüsünü $90^\\circ$ konumuna kaydır.' },
                { level: 3, highlightIds: ['s_OPp'], promptLatex: '$\\theta = 90^\\circ$ olduğunda $[OP] \\perp [OP\']$ ve $R_{90^\\circ}(x,y)=(-y,x)$ görülür.' },
              ],
            },
          },
          {
            id: '12.4.1.1-reflect',
            kazanimCode: '12.4.1.1',
            phase: 'formalize',
            title: 'y = x Doğrusuna Göre Simetri',
            microPromptLatex:
              '$A$ köşesini sürükleyerek $\\widehat{ABC}$ üçgeninin $y = x$ doğrusuna göre simetriği olan $\\widehat{A\'B\'C\'}$ üçgenini incele. Tüm köşelerde apsis ve ordinatın yer değiştirdiğini ($(x, y) \\mapsto (y, x)$) gözlemle.',
            scene: {
              id: 'sc_12411_reflect',
              viewBoxWorld: { minX: -5, maxX: 5.5, minY: -4.5, maxY: 5 },
              showGrid: true,
              showAxes: true,
              points: [
                { id: 'L1', label: '', initial: { x: -4.5, y: -4.5 }, constraint: { kind: 'fixed' }, hidden: true },
                { id: 'L2', label: '', initial: { x: 4.5, y: 4.5 }, constraint: { kind: 'fixed' }, hidden: true },
                { id: 'A', label: 'A', initial: { x: 1, y: 4 }, constraint: { kind: 'free', bounds: { minX: -3.5, maxX: 4, minY: -3.5, maxY: 4.5 } }, draggable: true, showCoordinates: true, colorRole: 'primary' },
                { id: 'B', label: 'B', initial: { x: -1, y: 2 }, constraint: { kind: 'fixed' }, colorRole: 'primary' },
                { id: 'C', label: 'C', initial: { x: 1, y: 2 }, constraint: { kind: 'fixed' }, colorRole: 'primary' },
                { id: 'Ap', label: "A'", initial: { x: 4, y: 1 }, constraint: { kind: 'reflected_line', source: 'A', a: 1, b: -1, c: 0 }, showCoordinates: true, colorRole: 'amber' },
                { id: 'Bp', label: "B'", initial: { x: 2, y: -1 }, constraint: { kind: 'reflected_line', source: 'B', a: 1, b: -1, c: 0 }, colorRole: 'amber' },
                { id: 'Cp', label: "C'", initial: { x: 2, y: 1 }, constraint: { kind: 'reflected_line', source: 'C', a: 1, b: -1, c: 0 }, colorRole: 'amber' },
              ],
              objects: [
                { type: 'line', id: 'l_yx', through: ['L1', 'L2'], label: 'y = x', style: 'dashed', colorRole: 'emerald' },
                { type: 'polygon', id: 'tri_orig', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.14 },
                { type: 'polygon', id: 'tri_img', vertices: ['Ap', 'Bp', 'Cp'], fillRole: 'amber', fillOpacity: 0.14 },
                { type: 'segment', id: 's_AB', from: 'A', to: 'B', colorRole: 'primary' },
                { type: 'segment', id: 's_BC', from: 'B', to: 'C', colorRole: 'primary' },
                { type: 'segment', id: 's_AC', from: 'A', to: 'C', colorRole: 'primary' },
                { type: 'segment', id: 's_ApBp', from: 'Ap', to: 'Bp', colorRole: 'amber' },
                { type: 'segment', id: 's_BpCp', from: 'Bp', to: 'Cp', colorRole: 'amber' },
                { type: 'segment', id: 's_ApCp', from: 'Ap', to: 'Cp', colorRole: 'amber' },
                { type: 'segment', id: 's_AAp', from: 'A', to: 'Ap', style: 'dotted', colorRole: 'muted' },
              ],
            },
            liveReadouts: [
              { labelLatex: '$A(x, y)$', compute: (r) => `(${formatTrNumber(r.points.A?.x ?? 0, 1)}; ${formatTrNumber(r.points.A?.y ?? 0, 1)})` },
              { labelLatex: "$A'(y, x)$", compute: (r) => `(${formatTrNumber(r.points.Ap?.x ?? 0, 1)}; ${formatTrNumber(r.points.Ap?.y ?? 0, 1)})` },
              { labelLatex: 'Alan Korunumu', compute: (r) => `${formatTrNumber(r.areas.tri_orig ?? 0, 2)} = ${formatTrNumber(r.areas.tri_img ?? 0, 2)}` },
            ],
          },
          {
            id: '12.4.1.1-verify',
            kazanimCode: '12.4.1.1',
            phase: 'verify',
            title: 'Temel Dönüşümler Uygulaması',
            microPromptLatex: 'Verilen dönüşüm kuralına göre görüntü noktasının koordinatlarını hesapla.',
            question: {
              kind: 'parametric',
              id: 'pq_12411',
              templateId: 'q_12411_basic_transforms',
              defaultSeed: 41,
            },
          },
        ],
      },

      // 12.4.1.2
      {
        code: '12.4.1.2',
        shortTitle: 'Dönüşüm Bileşkeleri',
        title: 'Temel dönüşümler ve bileşkeleriyle ilgili problemler çözer.',
        symbolsLatex: '$P \\xrightarrow{T} P_1 \\xrightarrow{R_\\theta} P\'$',
        summary: 'Birden fazla dönüşüm ardışık uygulandığında işlem sırası önemlidir; her bileşke yeni bir eşlik dönüşümüdür.',
        steps: [
          {
            id: '12.4.1.2-explore',
            kazanimCode: '12.4.1.2',
            phase: 'explore',
            title: 'Öteleme + Dönme Bileşke Sahnesi',
            microPromptLatex:
              'Önce $\\Delta x$ ve $\\Delta y$ sürgüleriyle $P$ noktasını $P_1$ konumuna ötele; ardından dönme açısıyla $P_1$ noktasını $P\'$ konumuna döndür. Ardışık iki dönüşümün bileşkesini canlı izle.',
            culturalNote: {
              title: 'Geleneksel Mimari Süslemelerde Dönüşüm Geometrisi',
              context: 'MEB 12.4.1.2-b Kültürel Bağlam',
              summary:
                'Selçuklu ve Osmanlı taş işçiliği, çini ve ahşap kündekâri süslemelerinde tek bir temel yıldız motifi; öteleme, dönme ve eksen simetrisi bileşkeleriyle tüm yüzeyi boşluksuz kaplayacak biçimde çoğaltılır.',
            },
            scene: {
              id: 'sc_12412_compose',
              viewBoxWorld: { minX: -6, maxX: 6, minY: -5.5, maxY: 5.5 },
              showGrid: true,
              showAxes: true,
              sliders: [
                { id: 'dx', label: 'Yatay Öteleme (Δx)', min: -3, max: 3, step: 1, initial: 2 },
                { id: 'dy', label: 'Dikey Öteleme (Δy)', min: -3, max: 3, step: 1, initial: 1 },
                { id: 'ang', label: 'Sonraki Dönme (θ)', min: 0, max: 270, step: 90, initial: 0, unit: '°' },
              ],
              points: [
                { id: 'O', label: 'O', initial: { x: 0, y: 0 }, constraint: { kind: 'fixed' } },
                { id: 'P', label: 'P', initial: { x: 1, y: 1 }, constraint: { kind: 'free', bounds: { minX: -2, maxX: 2, minY: -2, maxY: 2 } }, draggable: true, showCoordinates: true, colorRole: 'primary' },
                { id: 'P1', label: 'P₁', initial: { x: 3, y: 2 }, constraint: { kind: 'translated', source: 'P', dxParam: 'dx', dyParam: 'dy' }, showCoordinates: true, colorRole: 'emerald' },
                { id: 'P2', label: "P'", initial: { x: 3, y: 2 }, constraint: { kind: 'rotated_origin', source: 'P1', angleParam: 'ang' }, showCoordinates: true, colorRole: 'amber' },
              ],
              objects: [
                { type: 'segment', id: 's_PP1', from: 'P', to: 'P1', style: 'dashed', colorRole: 'emerald', strokeWidth: 2.2 },
                { type: 'segment', id: 's_P1P2', from: 'P1', to: 'P2', style: 'dashed', colorRole: 'amber', strokeWidth: 2.2 },
                { type: 'segment', id: 's_OP1', from: 'O', to: 'P1', style: 'dotted', colorRole: 'muted' },
                { type: 'segment', id: 's_OP2', from: 'O', to: 'P2', style: 'dotted', colorRole: 'muted' },
              ],
            },
            liveReadouts: [
              { labelLatex: '$P \\to P_1$ (Öteleme)', compute: (r) => `(${formatTrNumber(r.points.P1?.x ?? 0, 1)}; ${formatTrNumber(r.points.P1?.y ?? 0, 1)})` },
              { labelLatex: "$P_1 \\to P'$ (Dönme)", compute: (r) => `(${formatTrNumber(r.points.P2?.x ?? 0, 1)}; ${formatTrNumber(r.points.P2?.y ?? 0, 1)})` },
            ],
            question: {
              kind: 'manipulative_target',
              id: 'mq_12412',
              promptLatex: 'Dönme sürgüsünü **$90^\\circ$** yap ve öteleme + $90^\\circ$ dönme bileşkesinin $P\'$ görüntüsünü oluştur.',
              evaluate: (r) => {
                const ang = r.sliders.ang ?? 0;
                const passed = Math.abs(ang - 90) < 1;
                return {
                  passed,
                  feedbackLatex: passed
                    ? `Harika! $P_1(${formatTrNumber(r.points.P1?.x ?? 0, 1)}, ${formatTrNumber(r.points.P1?.y ?? 0, 1)})$ noktası $90^\\circ$ döndürülerek $P'(${formatTrNumber(r.points.P2?.x ?? 0, 1)}, ${formatTrNumber(r.points.P2?.y ?? 0, 1)})$ elde edildi.`
                    : `Şu an dönme açısı $${ang}^\\circ$. Sonraki Dönme sürgüsünü $90^\\circ$ yap.`,
                };
              },
              hints: [
                { level: 1, highlightIds: ['s_P1P2'], promptLatex: 'Üçüncü sürgü olan "Sonraki Dönme (θ)" değerini ayarla.' },
                { level: 2, highlightIds: ['s_P1P2'], promptLatex: 'Sürgüyü $90^\\circ$ konumuna getir.' },
                { level: 3, highlightIds: ['s_P1P2'], promptLatex: '$\\theta = 90^\\circ$ olduğunda bileşke tamamlanır.' },
              ],
            },
          },
          {
            id: '12.4.1.2-verify',
            kazanimCode: '12.4.1.2',
            phase: 'verify',
            title: 'Dönüşüm Bileşkesi Sorusu',
            microPromptLatex: 'İki dönüşümü verilen sırayla uygulayarak son koordinat toplamını bul.',
            question: {
              kind: 'parametric',
              id: 'pq_12412',
              templateId: 'q_12412_transform_composition',
              defaultSeed: 43,
            },
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 12.7.1. ÇEMBERİN ANALİTİK İNCELENMESİ (20 saat)
  // =========================================================================
  {
    id: '12.7.1',
    grade: 12,
    code: '12.7.1',
    title: 'Çemberin Analitik İncelenmesi',
    hours: 20,
    available: true,
    kazanimCodes: ['12.7.1.1', '12.7.1.2'],
    forbiddenNotes: [
      'Kuvvet ekseni, parametrik çember denklemi ve konikler (elips, hiperbol) MEB 12.7.1 kapsamında yer almaz.',
    ],
    kazanimlar: [
      // 12.7.1.1
      {
        code: '12.7.1.1',
        shortTitle: 'Standart ve Genel Denklem',
        title: 'Merkezi ve yarıçapı verilen çemberin denklemini oluşturur; genel denklemden merkez, yarıçap ve çember belirtme şartını inceler.',
        symbolsLatex: '$(x-a)^2 + (y-b)^2 = r^2,\\; x^2+y^2+Dx+Ey+F=0,\\; \\Delta = D^2+E^2-4F > 0$',
        summary: 'Çember denklemi merkezden sabit $r$ uzaklıktaki noktaların geometrik yeridir; genel formda $r = \\frac{1}{2}\\sqrt{D^2+E^2-4F}$ bulunur.',
        steps: [
          {
            id: '12.7.1.1-explore',
            kazanimCode: '12.7.1.1',
            phase: 'explore',
            title: 'Standart ve Genel Denklem Canlı Çevirici',
            microPromptLatex:
              'Merkez $M(a, b)$ noktasını sürükle ve yarıçap sürgüsünü ($r$) değiştir. Standart denklem ile genel denklem katsayılarının ($D = -2a,\\; E = -2b,\\; F = a^2+b^2-r^2$) anlık nasıl değiştiğini gözlemle.',
            scene: {
              id: 'sc_12711_explore',
              viewBoxWorld: { minX: -6.5, maxX: 6.5, minY: -5.5, maxY: 5.5 },
              showGrid: true,
              showAxes: true,
              analyticCircleMode: {
                centerPointId: 'M',
                radiusSliderId: 'rad',
              },
              sliders: [
                { id: 'rad', label: 'Yarıçap (r)', min: 1, max: 4.5, step: 0.5, initial: 2.5, unit: ' br' },
              ],
              points: [
                { id: 'M', label: 'M', initial: { x: 1, y: 1 }, constraint: { kind: 'free', bounds: { minX: -3, maxX: 3, minY: -2.5, maxY: 2.5 } }, draggable: true, showCoordinates: true, colorRole: 'amber' },
              ],
              objects: [],
            },
            liveReadouts: [
              {
                labelLatex: 'Merkez $M(a, b)$',
                compute: (r) => `(${formatTrNumber(r.analyticCircle?.cx ?? 0, 1)}; ${formatTrNumber(r.analyticCircle?.cy ?? 0, 1)})`,
              },
              {
                labelLatex: 'Genel $D, E, F$',
                compute: (r) => {
                  const ac = r.analyticCircle;
                  if (!ac) return '-';
                  return `D=${formatTrNumber(ac.D, 1)}, E=${formatTrNumber(ac.E, 1)}, F=${formatTrNumber(ac.F, 1)}`;
                },
              },
              {
                labelLatex: '$\\Delta = D^2 + E^2 - 4F$',
                compute: (r) => `${formatTrNumber(r.analyticCircle?.discriminant ?? 0, 1)} (> 0)`,
              },
            ],
            question: {
              kind: 'manipulative_target',
              id: 'mq_12711',
              promptLatex: 'Yarıçapı $r = 3\\text{ br}$ yap ve merkez $M$ noktasını $x$-eksenine teğet olacak biçimde $|y_M| = 3$ konumuna yaklaşmadan önce $(2, -1)$ civarına ($1{,}7 \\le a \\le 2{,}3$, $-1{,}3 \\le b \\le -0{,}7$) sürükle.',
              evaluate: (r) => {
                const ac = r.analyticCircle;
                if (!ac) return { passed: false, feedbackLatex: 'Sahne yükleniyor.' };
                const rOk = Math.abs(ac.r - 3) < 0.05;
                const cOk = Math.abs(ac.cx - 2) <= 0.35 && Math.abs(ac.cy - -1) <= 0.35;
                const passed = rOk && cOk;
                return {
                  passed,
                  feedbackLatex: passed
                    ? 'Harika! $(x - 2)^2 + (y + 1)^2 = 9$ çemberini ($D=-4, E=2, F=-4$) tam olarak oluşturdun.'
                    : `Şu an $M(${formatTrNumber(ac.cx, 1)}, ${formatTrNumber(ac.cy, 1)})$ ve $r = ${formatTrNumber(ac.r, 1)}$. $M$’yi $(2, -1)$ konumuna ve $r$’yi $3$’e getir.`,
                };
              },
              hints: [
                { level: 1, highlightIds: [], promptLatex: 'Önce alttaki Yarıçap sürgüsünü $3{,}0\\text{ br}$ yap.' },
                { level: 2, highlightIds: [], promptLatex: 'Ardından turuncu $M$ merkez noktasını sağ alt bölgeye $(2, -1)$ koordinatına sürükle.' },
                { level: 3, highlightIds: [], promptLatex: '$M(2, -1)$ ve $r = 3$ olduğunda $(x-2)^2 + (y+1)^2 = 9$ sağlanır.' },
              ],
            },
          },
          {
            id: '12.7.1.1-verify',
            kazanimCode: '12.7.1.1',
            phase: 'verify',
            title: 'Genel Çember Denklemi ve Şartı',
            microPromptLatex: 'Verilen genel çember denkleminden istenen değeri hesapla.',
            question: {
              kind: 'parametric',
              id: 'pq_12711',
              templateId: 'q_12711_circle_equation',
              defaultSeed: 47,
            },
          },
        ],
      },

      // 12.7.1.2
      {
        code: '12.7.1.2',
        shortTitle: 'Doğru ile Çemberin Durumları',
        title: 'Bir doğru ile bir çemberin birbirine göre durumlarını belirleyerek işlemler yapar.',
        symbolsLatex: '$d < r\\text{ (kesen)},\\; d = r\\text{ (teğet)},\\; d > r\\text{ (kesmez)}$',
        summary: 'Merkezin doğruya olan dik uzaklığı ($d$) yarıçap ($r$) ile karşılaştırılarak doğrunun çemberi kesme, teğet olma veya kesmeme durumu belirlenir.',
        steps: [
          {
            id: '12.7.1.2-explore',
            kazanimCode: '12.7.1.2',
            phase: 'explore',
            title: 'Doğru-Çember Kesişim ve Teğetlik Laboratuvarı',
            microPromptLatex:
              '$x^2 + y^2 = 9$ ($r = 3$) çemberi sabitken, $d: 3x + 4y + c = 0$ doğrusunun $c$ sabitini kaydır. $d < r$ (iki kesim ve kiriş), $d = r$ (teğet!) ve $d > r$ (kesmez) geçişlerini canlı gözlemle.',
            scene: {
              id: 'sc_12712_explore',
              viewBoxWorld: { minX: -6, maxX: 6, minY: -5.2, maxY: 5.2 },
              showGrid: true,
              showAxes: true,
              analyticCircleMode: {
                fixedCenter: { x: 0, y: 0 },
                fixedRadius: 3,
                lineA: 3,
                lineB: 4,
                lineCSliderId: 'line_c',
              },
              sliders: [
                { id: 'line_c', label: 'Doğru Sabiti c (3x + 4y + c = 0)', min: -25, max: 25, step: 1, initial: -5 },
              ],
              points: [
                { id: 'M', label: 'M', initial: { x: 0, y: 0 }, constraint: { kind: 'fixed' }, colorRole: 'primary' },
              ],
              objects: [],
            },
            liveReadouts: [
              {
                labelLatex: 'Merkez Uzaklığı ($d$)',
                compute: (r) => `${formatTrNumber(r.analyticCircle?.line?.distance ?? 0, 2)} br (r = 3)`,
              },
              {
                labelLatex: 'Konum İlişkisi',
                compute: (r) => {
                  const rel = r.analyticCircle?.line?.relation;
                  if (rel === 'tangent') return 'Teğet (d = r, 1 nokta)';
                  if (rel === 'secant') return 'Kesen (d < r, 2 nokta)';
                  return 'Kesmez (d > r)';
                },
              },
              {
                labelLatex: 'Kiriş $|K_1K_2|$',
                compute: (r) => {
                  const len = r.analyticCircle?.line?.chordLength ?? 0;
                  return len > 0 ? `${formatTrNumber(len, 2)} br` : '-';
                },
              },
            ],
            question: {
              kind: 'manipulative_target',
              id: 'mq_12712',
              promptLatex: '$c$ sürgüsünü ayarlayarak $3x + 4y + c = 0$ doğrusunu $x^2 + y^2 = 9$ çemberine tam **teğet** ($d = r = 3$) yap.',
              evaluate: (r) => {
                const rel = r.analyticCircle?.line?.relation;
                const cVal = r.sliders.line_c ?? 0;
                const passed = rel === 'tangent';
                return {
                  passed,
                  feedbackLatex: passed
                    ? `Mükemmel! $c = ${cVal}$ için $d = \\frac{|${cVal}|}{5} = 3 = r$ oldu ve doğru çembere tek $T$ noktasında teğettir.`
                    : `Şu an $c = ${cVal}$ ve $d = ${formatTrNumber(r.analyticCircle?.line?.distance ?? 0, 2)}\\text{ br}$. $d = \\frac{|c|}{5} = 3$ eşitliğini sağlayan $c$ değerini seç.`,
                };
              },
              hints: [
                { level: 1, highlightIds: [], promptLatex: 'Teğetlik için merkezin doğruya uzaklığı yarıçapa eşit olmalıdır: $d = r = 3$.' },
                { level: 2, highlightIds: [], promptLatex: '$M(0, 0)$ noktasının $3x + 4y + c = 0$ doğrusuna uzaklığı $d = \\frac{|c|}{\\sqrt{3^2+4^2}} = \\frac{|c|}{5}$ dir.' },
                { level: 3, highlightIds: [], promptLatex: '$\\frac{|c|}{5} = 3 \\implies c = 15$ veya $c = -15$ değerine getir.' },
              ],
            },
          },
          {
            id: '12.7.1.2-verify',
            kazanimCode: '12.7.1.2',
            phase: 'verify',
            title: 'Doğru-Çember Teğetlik ve Kiriş Problemi',
            microPromptLatex: 'Merkezden doğruya dik uzaklık ve yarıçap ilişkisiyle istenen uzunluğu hesapla.',
            question: {
              kind: 'parametric',
              id: 'pq_12712',
              templateId: 'q_12712_line_circle_relation',
              defaultSeed: 51,
            },
          },
        ],
      },
    ],
  },
];
