/**
 * The work shown inside each service, split in two: medical clients and everyone else.
 *
 * PLACEHOLDER: everything here is a sample. Names and numbers are deliberately blank — put in the real ones only.
 * - Brands: put the logo (transparent PNG) in /public/logos, give it rules in scripts/brand-assets.mjs, and run it: it
 *   writes the layers (one shared artboard, `width` × `height`), the mark and the lettering, and prints the colours.
 * - Websites (real ones): `url` is shown live inside the device. A site that refuses to be framed (X-Frame-Options /
 *   frame-ancestors) needs `embed: false`; its screenshots are shown instead. Every site has screenshots under `shots`:
 *   node scripts/site-shots.mjs <shots> <url>.
 * - Social profiles (the doctors / clients): `photo` and `designs` are image paths under /public (e.g. /work/a.jpg),
 *   `url` links to the page. Each has its own page: /services/social-media/<category>/<id>.
 * - Videos: all portrait (9:16). `src` is a file under /public/videos or a full URL (mp4 / webm); `poster` is its
 *   still image. Each has its own page, to send to someone: /services/media-production/<category>/<id>.
 * - Ids are the address of a page: lowercase letters, digits and dashes, and keep them once shared.
 */
import type { Locale } from './i18n';
import type shots from './siteShots.json';

export const CATEGORIES = ['medical', 'others'] as const;
export type Category = (typeof CATEGORIES)[number];

export type Text = Record<Locale, string>;

export type Platform = 'instagram' | 'facebook' | 'tiktok';

export type Video = {
  id: string;
  title: Text;
  src?: string;
  poster?: string;
};

export type Profile = {
  id: string;
  name: Text;
  field: Text;
  /** A few words about them, under their photo. */
  about: Text;
  platforms: readonly Platform[];
  url?: string;
  photo?: string;
  /** Their designs, image paths under /public (4:5 or square). */
  designs: readonly string[];
  /** Width / height of the designs, when not 4:5 (e.g. 1 for square posts), so none is cropped. */
  designRatio?: number;
  videos: readonly Video[];
  /** Shown as written, e.g. '+120%'. */
  stats: readonly { label: Text; value: string }[];
  /** How the page was run. */
  story: readonly Text[];
};

const text = (en: string, ar: string): Text => ({ en, ar });

const videos = (count: number): readonly Video[] =>
  Array.from({ length: count }, (_, i) => ({ id: `video-${i + 1}`, title: text(`Video ${i + 1}`, `فيديو ${i + 1}`) }));

const STATS = [
  { label: text('Followers', 'المتابعين'), value: '—' },
  { label: text('Reach', 'الوصول'), value: '—' },
  { label: text('Engagement', 'التفاعل'), value: '—' },
];

const STORY = [
  text('Where the page started, and what it needed.', 'الصفحة بدأت إزاي، وكانت محتاجة إيه.'),
  text('The content plan: what we posted, how often, and why.', 'خطة المحتوى: نشرنا إيه، وكل قد إيه، وليه.'),
  text('What changed: the results we can show.', 'إيه اللي اتغير: النتائج اللي نقدر نعرضها.'),
];

/** PLACEHOLDER profiles: replace each with a real one (name, field, words, photo, designs, videos). */
const profile = (id: string, name: Text, field: Text, about: Text): Profile => ({
  id,
  name,
  field,
  about,
  platforms: ['instagram', 'facebook', 'tiktok'],
  designs: [],
  videos: videos(4),
  stats: STATS,
  story: STORY,
});

const six = <T>(make: (n: number) => T) => Array.from({ length: 6 }, (_, i) => make(i + 1));

/** A client's video: `/work/<folder>/<id>.mp4` (re-encoded to H.264 720p) with a frame of it as `<id>.webp`. */
const clientVideo = (folder: string, id: string, en: string, ar: string): Video => ({
  id,
  title: text(en, ar),
  src: `/work/${folder}/${id}.mp4`,
  poster: `/work/${folder}/${id}.webp`,
});

const designsOf = (folder: string, count: number) => Array.from({ length: count }, (_, i) => `/work/${folder}/design-${i + 1}.webp`);

/** Bialy Dental Clinic: files in /public/work/bialy. */
const BIALY_VIDEOS: readonly Video[] = [
  clientVideo('bialy', 'custom-abutment', 'Custom-made abutments', 'الدعامة المخصّصة على الزرعة'),
  clientVideo('bialy', 'implant-restorations', 'Restorations on implants', 'التركيبات على الزرعة'),
  clientVideo('bialy', 'single-tooth-implant', 'A single-tooth implant', 'زراعة سنّة واحدة'),
  clientVideo('bialy', 'kids-dentistry', "Children's dentistry", 'أسنان الأطفال'),
  clientVideo('bialy', 'consult-from-abroad', 'Send your X-ray, plan your visit', 'ابعت الأشعة وخطّط زيارتك'),
];

const BIALY: Profile = {
  id: 'dr-mostafa-elbialy',
  name: text('Dr. Mostafa Elbialy', 'د. مصطفى البيلي'),
  field: text('Dentistry & oral surgery · Bialy Dental Clinic', 'طب وجراحة الفم والأسنان · عيادة البيلي'),
  about: text(
    "Bialy Dental Clinic, led by Dr. Mostafa Elbialy (PhD and MSc, Cairo University): implants, restorations and full smile makeovers. We run the clinic's pages: before-and-after designs, and videos in which the doctor explains each treatment.",
    'عيادة البيلي لطب الأسنان مع د. مصطفى البيلي (دكتوراه وماجستير جامعة القاهرة): زراعة الأسنان والتركيبات وتجميل الابتسامة. إحنا بنشغّل صفحات العيادة: تصميمات قبل وبعد، وفيديوهات الدكتور بيشرح فيها كل علاج.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/bialy/photo.webp',
  designs: designsOf('bialy', 5),
  designRatio: 1,
  videos: BIALY_VIDEOS,
  stats: STATS,
  story: STORY,
};

/** Prof. Waleed Hetta: files in /public/work/hetta. His title is as his videos show it. Designs are 4:5. */
const HETTA_VIDEOS: readonly Video[] = [
  clientVideo('hetta', 'thyroid-without-surgery', 'Why treat an enlarged thyroid with interventional radiology?', 'ليه نعالج تضخم الغدة الدرقية بالأشعة التداخلية؟'),
  clientVideo('hetta', 'fibroids-by-catheter', 'Treating fibroids by catheter', 'علاج الورم الليفي بالقسطرة'),
  clientVideo('hetta', 'hospital-stay', 'After the procedure: how long in hospital?', 'بعد العملية: هقعد في المستشفى قد إيه؟'),
  clientVideo('hetta', 'uterine-fibroids', 'Uterine fibroids: what they are and their symptoms', 'الورم الليفي: إيه هو وأعراضه'),
  clientVideo('hetta', 'neck-swelling', 'When an enlarged thyroid presses on the neck', 'لما تضخم الغدة الدرقية يضغط على الرقبة'),
];

const HETTA: Profile = {
  id: 'dr-waleed-hetta',
  name: text('Prof. Waleed Hetta', 'أ.د. وليد حتة'),
  field: text('Interventional radiology', 'الأشعة التداخلية'),
  about: text(
    "Professor of Interventional Radiology at Ain Shams University's Faculty of Medicine. He treats conditions such as an enlarged thyroid and uterine fibroids through a needle or a catheter, without surgery. We run his pages: the designs, and videos in which he explains each treatment.",
    'أستاذ الأشعة التداخلية بكلية طب عين شمس. بيعالج حالات زي تضخم الغدة الدرقية والورم الليفي بإبرة أو قسطرة من غير جراحة. إحنا بنشغّل صفحاته: التصميمات، وفيديوهات بيشرح فيها كل علاج.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/hetta/photo.webp',
  designs: designsOf('hetta', 5),
  videos: HETTA_VIDEOS,
  stats: STATS,
  story: STORY,
};

/** Al Mokadem Physical Therapy: files in /public/work/moqadem. Designs are 4:5. */
const MOKADEM_VIDEOS: readonly Video[] = [
  clientVideo('moqadem', 'pinched-nerve', 'Pain that spreads: a pinched nerve root', 'ألم ممتد؟ ضغط على الجذور العصبية'),
  clientVideo('moqadem', 'ankle-sprain', 'After a sprain: 3 tests before you run again', 'بعد الالتواء: 3 اختبارات قبل ما ترجع تجري'),
  clientVideo('moqadem', 'back-to-the-pitch', 'Before you go back on the pitch: 3 questions', 'قبل ما ترجع الملعب: جاوب على 3 أسئلة'),
  clientVideo('moqadem', 'therapy-or-surgery', 'Can physical therapy replace surgery?', 'هل العلاج الطبيعي يغني عن الجراحة؟'),
  clientVideo('moqadem', 'numbness', 'Numb hands or feet: does it need therapy?', 'تنميل اليد أو القدم: محتاج علاج طبيعي؟'),
];

const MOKADEM: Profile = {
  id: 'dr-abdelhamid-al-mokadem',
  name: text('Dr. Abdelhamid Al Mokadem', 'د. عبد الحميد المقدم'),
  field: text('Physical therapy', 'العلاج الطبيعي'),
  about: text(
    "Al Mokadem Physical Therapy: joint and back pain, sports injuries, and nerve problems such as a pinched nerve or numbness. We run the center's pages: the designs, and videos in which the doctor answers the questions patients ask most.",
    'المقدم للعلاج الطبيعي: آلام المفاصل والظهر، وإصابات الملاعب، ومشاكل الأعصاب زي ضغط العصب والتنميل. إحنا بنشغّل صفحات المركز: التصميمات، وفيديوهات الدكتور بيجاوب فيها على أكتر أسئلة المرضى.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/moqadem/photo.webp',
  designs: designsOf('moqadem', 5),
  videos: MOKADEM_VIDEOS,
  stats: STATS,
  story: STORY,
};

/** Dr. Ayman Tarek: files in /public/work/ayman-tarek. His title is as his podcast video shows it. Designs are 4:5. */
const AYMAN_VIDEOS: readonly Video[] = [
  clientVideo('ayman-tarek', 'posture-pain', 'Back and neck pain in young people', 'آلام الضهر والرقبة عند الشباب'),
  clientVideo('ayman-tarek', 'slipped-vertebra', 'A slipped vertebra, and the fixation that treated it', 'ترحزح الفقرات: حالة اتعالجت بالتثبيت'),
  clientVideo('ayman-tarek', 'neck-to-arm', 'Neck pain that runs down the arm', 'ألم الرقبة اللي بينزل على الدراع'),
  clientVideo('ayman-tarek', 'tumors-podcast', 'On tumours: a podcast interview', 'عن الأورام: لقاء بودكاست'),
  clientVideo('ayman-tarek', 'when-surgery', 'When does a patient need surgery?', 'إمتى المريض يحتاج عملية؟'),
];

const AYMAN: Profile = {
  id: 'dr-ayman-tarek',
  name: text('Dr. Ayman Tarek', 'د. أيمن طارق'),
  field: text('Brain, nerve & spine surgery', 'جراحة المخ والأعصاب والعمود الفقري'),
  about: text(
    "Consultant in brain, nerve and spine surgery, at his own neurosurgery clinic. We run his pages: the designs, and videos in which he explains back, neck and nerve problems, and when they need surgery.",
    'استشاري جراحات المخ والأعصاب والعمود الفقري، في عيادته لجراحة المخ والأعصاب. إحنا بنشغّل صفحاته: التصميمات، وفيديوهات بيشرح فيها مشاكل الضهر والرقبة والأعصاب، وإمتى تحتاج عملية.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/ayman-tarek/photo.webp',
  designs: designsOf('ayman-tarek', 5),
  videos: AYMAN_VIDEOS,
  stats: STATS,
  story: STORY,
};

/** Dr. Mohamed Samy Abdelwahed: files in /public/work/samy-abdelwahed. His title is as his videos and logo show it. */
const SAMY_VIDEOS: readonly Video[] = [
  clientVideo('samy-abdelwahed', 'meet-the-doctor', 'Meet the doctor: liver, pancreas and bile duct surgery', 'تعرّف على الدكتور: جراحة الكبد والبنكرياس والقنوات المرارية'),
  clientVideo('samy-abdelwahed', 'benign-liver-tumour', 'How do I know a liver tumour is benign?', 'إزاي أعرف إن ورم الكبد حميد؟'),
  clientVideo('samy-abdelwahed', 'patient-story', "A young patient's story: a tumour in the liver", 'حكاية مريضة صغيرة: ورم في الكبد'),
  clientVideo('samy-abdelwahed', 'choosing-your-surgeon', 'Before an operation: the right surgeon, in the right place', 'قبل العملية: الجراح المناسب في المكان المناسب'),
  clientVideo('samy-abdelwahed', 'colon-to-liver', 'When a colon tumour spreads to the liver', 'لما ورم القولون ينتشر للكبد'),
];

const SAMY: Profile = {
  id: 'dr-mohamed-samy-abdelwahed',
  name: text('Dr. Mohamed Samy Abdelwahed', 'د. محمد سامي عبد الواحد'),
  field: text('Liver, pancreas & bile duct surgery', 'جراحة الكبد والبنكرياس والقنوات المرارية'),
  about: text(
    'Consultant in liver, pancreas, bile duct and digestive tumour surgery, a member of a liver transplant team, and a fellow in children’s liver transplantation in Tokyo. We run his pages: the designs, and videos in which he explains each condition and operation.',
    'استشاري جراحة الكبد والبنكرياس والقنوات المرارية وأورام الجهاز الهضمي، وعضو فريق زراعة الكبد، وزميل مركز زراعة الكبد للأطفال في طوكيو. إحنا بنشغّل صفحاته: التصميمات، وفيديوهات بيشرح فيها كل حالة وكل عملية.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/samy-abdelwahed/photo.webp',
  designs: designsOf('samy-abdelwahed', 5),
  videos: SAMY_VIDEOS,
  stats: STATS,
  story: STORY,
};

/**
 * B Active (the folder is the client's name, Abdelmonem): files in /public/work/abdelmonem. The videos name no lead
 * doctor, so the page carries the centre's name; its photo is the logo from the videos until a real one comes.
 */
const B_ACTIVE_VIDEOS: readonly Video[] = [
  clientVideo('abdelmonem', 'leg-shaking', "Your child's leg shakes when you move it: what does it mean?", 'رجل ابنك بتعمل حركة اهتزازية لما بتحركوها: معناها إيه؟'),
  clientVideo('abdelmonem', 'belly-sticks-out', "Your child's belly sticks out: normal, or a problem?", 'بطن طفلك طالعة لقدام: طبيعي ولا في مشكلة؟'),
  clientVideo('abdelmonem', 'sensory-integration', 'Sensory integration: when sounds and lights are too much', 'التكامل الحسي: لما الصوت والنور يبقوا أكتر من اللازم'),
  clientVideo('abdelmonem', 'intensive-therapy', 'What is intensive physical therapy?', 'يعني إيه علاج طبيعي مكثف؟'),
  clientVideo('abdelmonem', 'let-them-try', 'When you do it for your child, they miss a chance to learn', 'لما تعمليها مكان طفلك، بتفوّتي عليه فرصة يتعلم'),
];

const B_ACTIVE: Profile = {
  id: 'b-active',
  name: text('B Active', 'B Active'),
  field: text('Physical therapy & rehabilitation', 'العلاج الطبيعي والتأهيل'),
  about: text(
    "B Active, a physical therapy and rehabilitation centre that works with children: movement, muscle tone, balance and sensory integration. We run the centre's pages: the designs, and videos in which its team answers the questions parents ask most.",
    'B Active للعلاج الطبيعي والتأهيل: مركز بيشتغل مع الأطفال في الحركة وشد العضلات والاتزان والتكامل الحسي. إحنا بنشغّل صفحات المركز: التصميمات، وفيديوهات فريق المركز بيجاوب فيها على أكتر أسئلة الأهالي.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/abdelmonem/photo.webp',
  designs: designsOf('abdelmonem', 5),
  videos: B_ACTIVE_VIDEOS,
  stats: STATS,
  story: STORY,
};

export const PROFILES: Record<Category, readonly Profile[]> = {
  medical: [BIALY, HETTA, MOKADEM, AYMAN, SAMY, B_ACTIVE],
  others: six((n) =>
    profile(
      `client-${n}`,
      text(`Client ${n}`, `العميل ${n}`),
      text('Business field', 'مجال العمل'),
      text('A few words about the client: the business, and what we do for the page.', 'كلمتين عن العميل: المجال، وإحنا بنعمل إيه في الصفحة.'),
    ),
  ),
};

export const VIDEOS: Record<Category, readonly Video[]> = {
  medical: [...BIALY_VIDEOS, ...HETTA_VIDEOS, ...MOKADEM_VIDEOS, ...AYMAN_VIDEOS, ...SAMY_VIDEOS, ...B_ACTIVE_VIDEOS],
  others: videos(6),
};

/**
 * A client's logo, taken apart. Files in /public/work/brands/<id>/, made from the logo in /public/logos by
 * scripts/brand-assets.mjs, which also measures `width` × `height` and the colours.
 */
export type Brand = {
  id: string;
  name: Text;
  /** What the client does, as the logo says it. */
  field: Text;
  /** The colour the logo is drawn on: its card in the showcase, its tile in the gallery, its stationery. */
  ground: string;
  /** The artboard every layer sits on. */
  width: number;
  height: number;
  /** Bottom layer first. `glow`: its colour, light enough to read on the dark page. */
  layers: readonly { label: Text; src: string; glow: string }[];
  /** The whole logo, its symbol alone, and the symbol as its gallery tile shows it. */
  logo: string;
  mark: string;
  icon: string;
  /** Measured from the logo, the main colour first. */
  colors: readonly { name: Text; hex: string }[];
  /** The logo's lettering, cut from the logo itself, and its style. */
  type: readonly { style: Text; role: Text; specimen: string }[];
  /** Photos of the identity in use. Without them, mockups are drawn from the logo and colours. */
  applications?: readonly string[];
};

const brandFiles = (id: string, layers: readonly (readonly [en: string, ar: string, glow: string])[]) => ({
  id,
  layers: layers.map(([en, ar, glow], i) => ({ label: text(en, ar), src: `/work/brands/${id}/layer-${i + 1}.webp`, glow })),
  logo: `/work/brands/${id}/logo.webp`,
  mark: `/work/brands/${id}/mark.webp`,
  icon: `/work/brands/${id}/icon.webp`,
});
const colour = (en: string, ar: string, hex: string) => ({ name: text(en, ar), hex });
const lettering = (id: string, n: number, style: Text, role: Text) => ({ style, role, specimen: `/work/brands/${id}/type-${n}.webp` });
const NAME = text('Name', 'الاسم');
const TAGLINE = text('Line under the name', 'السطر اللي تحت الاسم');

const EXPRESS: Brand = {
  ...brandFiles('express', [
    ['The tooth-shaped heart', 'القلب على شكل سِنّة', '#6C63E6'],
    ['The cyan sweep', 'الموجة السماوي', '#01A0E0'],
    ['EXPRESS', 'EXPRESS', '#01A0E0'],
    ['DENTAL CENTER', 'DENTAL CENTER', '#7B72EA'],
  ]),
  name: text('Express Dental Center', 'Express Dental Center'),
  field: text('Dental center', 'مركز أسنان'),
  ground: '#FFFFFF',
  width: 1200,
  height: 245,
  colors: [colour('Cyan', 'سماوي', '#019FDF'), colour('Deep navy', 'كحلي', '#2C2387')],
  type: [
    lettering('express', 1, text('Geometric sans, extra bold capitals', 'خط هندسي بدون زوائد، حروف كبيرة عريضة جدًا'), NAME),
    lettering('express', 2, text('Geometric sans, bold, wide-spaced capitals', 'خط هندسي عريض، حروف كبيرة متباعدة'), TAGLINE),
  ],
};

const HAGGAG: Brand = {
  ...brandFiles('haggag', [
    ['The M, drawn in columns', 'حرف M مرسوم بأعمدة', '#CA9F4A'],
    ['HAGGAG', 'HAGGAG', '#E0B860'],
    ['DESIGN STUDIO', 'DESIGN STUDIO', '#E0B860'],
  ]),
  name: text('HAGGAG Design Studio', 'HAGGAG Design Studio'),
  field: text('Design studio', 'استوديو تصميم'),
  ground: '#15130F',
  width: 1002,
  height: 1200,
  colors: [colour('Gold', 'دهبي', '#CA9F4A')],
  type: [
    lettering('haggag', 1, text('Geometric sans, bold capitals', 'خط هندسي بدون زوائد، حروف كبيرة عريضة'), NAME),
    lettering('haggag', 2, text('Narrow sans, light capitals', 'خط ضيّق خفيف، حروف كبيرة'), TAGLINE),
  ],
};

const HI_DECOR: Brand = {
  ...brandFiles('hi-decor', [
    ['The H and the D', 'حرفين H وD', '#C9BDB0'],
    ['The lit doorway', 'المدخل المنوّر', '#EBE6DF'],
    ['HI DECOR', 'HI DECOR', '#C9BDB0'],
    ['The rule', 'الخط الفاصل', '#B5A799'],
    ['MOHAMED MAGDY', 'MOHAMED MAGDY', '#C9BDB0'],
  ]),
  name: text('HI DECOR', 'HI DECOR'),
  field: text('Décor · Mohamed Magdy', 'ديكور · محمد مجدي'),
  ground: '#F4F1EC',
  width: 1200,
  height: 1135,
  colors: [colour('Charcoal', 'فحمي', '#2C2B29'), colour('Sand', 'رملي', '#B5A799'), colour('Taupe', 'بيج غامق', '#928578'), colour('Ivory light', 'عاجي', '#EBE6DF')],
  type: [
    lettering('hi-decor', 1, text('High-contrast serif capitals', 'خط بزوائد وتباين عالي، حروف كبيرة'), NAME),
    lettering('hi-decor', 2, text('Geometric sans, wide-spaced capitals', 'خط هندسي، حروف كبيرة متباعدة'), TAGLINE),
  ],
};

const SEA: Brand = {
  ...brandFiles('sea', [
    ['The blue ribbon', 'الشريط الأزرق', '#0188DA'],
    ['The S', 'حرف S', '#F20E48'],
    ['The E and the swoosh', 'حرف E والموجة', '#EBA503'],
    ['The A', 'حرف A', '#23B76A'],
    ['Special Education Academy', 'Special Education Academy', '#3B8BEA'],
  ]),
  name: text('SEA', 'SEA'),
  field: text('Special Education Academy', 'أكاديمية التربية الخاصة'),
  ground: '#FFFFFF',
  width: 1172,
  height: 587,
  colors: [
    colour('Raspberry', 'توتي', '#F20E48'),
    colour('Magenta', 'ماجنتا', '#9A079E'),
    colour('Violet', 'بنفسجي', '#4A30B3'),
    colour('Ocean blue', 'أزرق المحيط', '#0188DA'),
    colour('Royal blue', 'أزرق ملكي', '#0563CC'),
    colour('Amber', 'كهرماني', '#EBA503'),
    colour('Green', 'أخضر', '#23B76A'),
  ],
  type: [lettering('sea', 1, text('Rounded sans, medium', 'خط بأطراف مدوّرة، وزن متوسط'), TAGLINE)],
};

const HATEM: Brand = {
  ...brandFiles('hatem-elsayed', [
    ['The stethoscope and its pulse line', 'السماعة وخط النبض', '#2E7FE0'],
    ['The stomach', 'المعدة', '#8DBA2C'],
    ['Dr.Hatem Elsayed', 'Dr.Hatem Elsayed', '#A9ABAE'],
    ['Gastrointestinal surgery consultant', 'Gastrointestinal surgery consultant', '#A9ABAE'],
  ]),
  name: text('Dr. Hatem Elsayed', 'د. حاتم السيد'),
  field: text('Gastrointestinal surgery consultant', 'استشاري جراحة الجهاز الهضمي'),
  ground: '#FFFFFF',
  width: 1112,
  height: 736,
  colors: [colour('Blue', 'أزرق', '#1563BF'), colour('Olive green', 'أخضر زيتوني', '#7DA326'), colour('Graphite', 'رمادي جرافيت', '#38383A')],
  type: [
    lettering('hatem-elsayed', 1, text('Squared sans, semi-bold', 'خط بزوايا مربعة، وزن نص تقيل'), NAME),
    lettering('hatem-elsayed', 2, text('Squared sans, regular', 'خط بزوايا مربعة، وزن عادي'), TAGLINE),
  ],
};

const SIMPLE: Brand = {
  ...brandFiles('simple-advertising', [
    ['The navy curve', 'المنحنى الكحلي', '#2F74D0'],
    ['The cyan curve and dot', 'المنحنى السماوي والنقطة', '#00AEEF'],
    ['Simple Advertising', 'Simple Advertising', '#2F74D0'],
  ]),
  name: text('Simple Advertising', 'Simple Advertising'),
  field: text('Advertising', 'دعاية وإعلان'),
  ground: '#FFFFFF',
  width: 1200,
  height: 644,
  colors: [colour('Navy blue', 'أزرق كحلي', '#0C4DA2'), colour('Cyan', 'سماوي', '#00AEEF')],
  type: [lettering('simple-advertising', 1, text('Squared sans, regular', 'خط بزوايا مربعة، وزن عادي'), NAME)],
};

const HYBRID_HEARTS: Brand = {
  ...brandFiles('hybrid-hearts', [
    ['The heart', 'القلب', '#DC342C'],
    ['HYBRID', 'HYBRID', '#C8373A'],
    ['HEARTS', 'HEARTS', '#B03A4C'],
    ['The heartbeat', 'نبضة القلب', '#7A5FD0'],
    ['CARDIAC SURGERY', 'CARDIAC SURGERY', '#8A64C8'],
  ]),
  name: text('Hybrid Hearts', 'Hybrid Hearts'),
  field: text('Cardiac surgery', 'جراحة القلب'),
  ground: '#FFFFFF',
  width: 1200,
  height: 562,
  colors: [colour('Red', 'أحمر', '#DC342C'), colour('Berry', 'توتي غامق', '#963D5E'), colour('Purple', 'بنفسجي', '#594189'), colour('Royal blue', 'أزرق ملكي', '#3145A1')],
  type: [
    lettering('hybrid-hearts', 1, text('Sans, extra bold capitals, red to purple', 'خط بدون زوائد، حروف كبيرة تقيلة، متدرّج من الأحمر للبنفسجي'), NAME),
    lettering('hybrid-hearts', 2, text('Sans, wide-spaced capitals', 'خط بدون زوائد، حروف كبيرة متباعدة'), TAGLINE),
  ],
};

const PHYSIO_WELL: Brand = {
  ...brandFiles('physio-well', [
    ['The left arc', 'القوس اللي على الشمال', '#27A4C3'],
    ['The figure', 'جسم الشخص', '#2792B2'],
    ['The head', 'الراس', '#53B6CA'],
    ['The spine', 'العمود الفقري', '#7CC07A'],
    ['Physio', 'Physio', '#27A4C3'],
    ['-well', '-well', '#5D9E56'],
  ]),
  name: text('Physio-well', 'Physio-well'),
  field: text('Physiotherapy', 'علاج طبيعي'),
  ground: '#FFFFFF',
  width: 1035,
  height: 1012,
  colors: [colour('Turquoise', 'تركواز', '#27A4C3'), colour('Ocean blue', 'أزرق المحيط', '#207BA3'), colour('Deep blue', 'أزرق غامق', '#1D4A71'), colour('Leaf green', 'أخضر ورقي', '#5D9E56')],
  type: [lettering('physio-well', 1, text('Humanist sans, bold, blue into green', 'خط بدون زوائد تقيل، من الأزرق للأخضر'), NAME)],
};

const AURA: Brand = {
  ...brandFiles('aura', [
    ['A', 'حرف A', '#EDD6BF'],
    ['U', 'حرف U', '#EDD6BF'],
    ['R', 'حرف R', '#EDD6BF'],
    ['A, closing the name', 'حرف A الأخير', '#EDD6BF'],
    ['The gold rules', 'الخطوط الدهبي', '#DEC4AA'],
    ['DENTAL CLINIC', 'DENTAL CLINIC', '#DEC4AA'],
  ]),
  name: text('AURA', 'AURA'),
  field: text('Dental clinic', 'عيادة أسنان'),
  ground: '#3A302A',
  width: 931,
  height: 343,
  colors: [colour('Rose gold', 'روز جولد', '#DEC4AA'), colour('Bronze', 'برونزي', '#A78A72'), colour('Pearl', 'لؤلؤي', '#FDF5EB')],
  type: [
    lettering('aura', 1, text('Display serif with swashes, in rose gold', 'خط بزوائد وتعاريج، روز جولد'), NAME),
    lettering('aura', 2, text('Light sans capitals', 'خط خفيف بدون زوائد، حروف كبيرة'), TAGLINE),
  ],
};

/** One tile each in the branding gallery, 3 × 3; each opens its own page (/services/branding/<id>). */
export const BRANDS: readonly Brand[] = [EXPRESS, HAGGAG, HYBRID_HEARTS, HATEM, HI_DECOR, PHYSIO_WELL, SEA, AURA, SIMPLE];

/** The gallery shows at least this many tiles; the ones without a brand wait empty. */
export const BRAND_TILES = 9;

export type Site = {
  name: Text;
  field: Text;
  url: string;
  /** The site refuses to be framed (X-Frame-Options / frame-ancestors): show it through app/api/site-proxy. */
  proxy?: boolean;
  /** false: never frame it — show its screenshots, and link to `url`. */
  embed?: boolean;
  /** Its name in lib/siteShots.json and public/work/sites/. */
  shots: keyof typeof shots;
};

export const SITES: Record<Category, readonly Site[]> = {
  medical: [
    {
      name: text('Dr. Ahmed Shoulah', 'د. أحمد شولح'),
      field: text('Plastic, reconstructive & burn surgery', 'جراحة التجميل والإصلاح والحروق'),
      url: 'https://dr-ahmedshoulah.com/',
      proxy: true,
      shots: 'ahmed-shoulah',
    },
    {
      name: text('Dr. Waleed Moussa', 'د. وليد موسى'),
      field: text("Andrology, men's health & infertility", 'أمراض الذكورة وصحة الرجل والعقم'),
      url: 'https://dr-waleedmoussa.com/',
      shots: 'waleed-moussa',
    },
    {
      name: text('Dr. Ayman Tarek', 'د. أيمن طارق'),
      field: text('Neurosurgery & neurology', 'جراحة المخ والأعصاب'),
      url: 'https://dr-aymantarek.com/',
      proxy: true,
      shots: 'ayman-tarek',
    },
    {
      name: text('Dr. Ahmed Abdelsalam', 'د. أحمد عبد السلام'),
      field: text('Orthopaedics', 'جراحة العظام'),
      url: 'https://dr-ahmedabdelsalam.com/',
      shots: 'ahmed-abdelsalam',
    },
    {
      name: text('Dr. Mohamed Samy', 'د. محمد سامي'),
      field: text('Gastroenterology, hepatology & endoscopy', 'الجهاز الهضمي والكبد والمناظير'),
      url: 'https://www.dr-mohamedsamy.com/ar',
      shots: 'mohamed-samy',
    },
    {
      name: text('Dr. Islam Mousa', 'د. إسلام موسى'),
      field: text('Orthopaedic & joint replacement surgery', 'جراحة العظام والمفاصل الصناعية'),
      url: 'https://dr-islammousa.com/ar',
      shots: 'islam-mousa',
    },
  ],
  others: [
    {
      name: text('Indigo Interiors', 'Indigo Interiors'),
      field: text('Interior design & fit-out', 'التصميم الداخلي والتشطيبات'),
      url: 'https://indigoegy.com/',
      proxy: true,
      shots: 'indigo',
    },
    {
      name: text('TOP POWER', 'توب باور'),
      field: text('Fire protection & MEP supplies', 'أنظمة الحماية من الحريق ومستلزمات MEP'),
      url: 'https://toppower-mep.com/',
      proxy: true,
      shots: 'toppower',
    },
    {
      name: text('Gaint Storage', 'جاينت ستوريدج'),
      field: text('Plastic pallets & industrial storage', 'البالتات البلاستيكية وحلول التخزين الصناعي'),
      url: 'https://gaintstorage.com/',
      proxy: true,
      shots: 'gaint-storage',
    },
  ],
};
