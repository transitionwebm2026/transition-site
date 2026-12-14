/**
 * The work shown inside each service, split in two: medical clients and everyone else.
 *
 * PLACEHOLDER: everything here is a sample. Names and numbers are deliberately blank — put in the real ones only.
 * - Brands: put the logo (transparent PNG) in /public/logos, give it rules in scripts/brand-assets.mjs, and run it: it
 *   writes the layers (one shared artboard, `width` × `height`), the mark and the lettering, and prints the colours.
 * - Websites (real ones): `url` is shown live inside the device. A site that refuses to be framed (X-Frame-Options /
 *   frame-ancestors) needs `embed: false`; its screenshots are shown instead. Every site has screenshots under `shots`:
 *   node scripts/site-shots.mjs <shots> <url>.
 * - Pictures are WebP under /public/work; after adding or replacing one, run `npm run images` (lib/img.ts).
 * - Social profiles (the doctors / clients): `photo` and `designs` are image paths under /public (e.g. /work/a.webp),
 *   `url` links to the page. Each has its own page: /services/social-media/<category>/<id>.
 * - Videos: all portrait (9:16). `src` is an mp4 under /public/work/<client> (re-encoded to H.264 720p; the raw files
 *   stay in their own folder, kept out of git) or a full URL; `poster` is its still image. Each has its own page, to send to someone: /services/media-production/<category>/<id>.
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
  clientVideo('hetta', 'interventional-procedure', 'Inside an interventional radiology procedure', 'جوّه إجراء أشعة تداخلية'),
  clientVideo('hetta', 'in-the-cath-lab', 'Prof. Waleed Hetta, from inside the cath lab', 'أ.د. وليد حتة من جوّه غرفة القسطرة'),
  clientVideo('hetta', 'podcast-fibroids', 'On the DoC podcast: fibroids and interventional radiology', 'في بودكاست DoC: الأورام الليفية والأشعة التداخلية'),
  clientVideo('hetta', 'uterine-fibroids', 'Uterine fibroids: what they are and their symptoms', 'الورم الليفي: إيه هو وأعراضه'),
  clientVideo('hetta', 'fibroids-interventional', 'Treating uterine fibroids with interventional radiology', 'علاج أورام الرحم الليفية بالأشعة التداخلية'),
];

const HETTA: Profile = {
  id: 'dr-waleed-hetta',
  name: text('Prof. Waleed Hetta', 'أ.د. وليد حتة'),
  field: text('Interventional radiology', 'الأشعة التداخلية'),
  about: text(
    "Professor of Interventional Radiology at Ain Shams University's Faculty of Medicine. He treats conditions such as uterine fibroids through a needle or a catheter, without surgery. We run his pages: the designs, and videos in which he explains each treatment.",
    'أستاذ الأشعة التداخلية بكلية طب عين شمس. بيعالج حالات زي الورم الليفي بإبرة أو قسطرة من غير جراحة. إحنا بنشغّل صفحاته: التصميمات، وفيديوهات بيشرح فيها كل علاج.',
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
  clientVideo('moqadem', 'pain-and-tension', 'Pain has many causes, tension among them', 'الألم له أسباب كتير، والتوتر منها'),
  clientVideo('moqadem', 'breathing-right', 'Breathing right: part of the treatment for back and neck pain', 'التنفس الصح: جزء من علاج ألم الضهر والرقبة'),
  clientVideo('moqadem', 'back-to-the-pitch', 'Before you go back on the pitch: 3 questions', 'قبل ما ترجع الملعب: جاوب على 3 أسئلة'),
  clientVideo('moqadem', 'tennis-elbow', 'Tennis elbow: what drives it and how it is treated', 'تنس إلبو: إيه اللي بيسببه وإزاي بيتعالج'),
  clientVideo('moqadem', 'hand-physio', 'Hands-on physiotherapy for the hand and wrist', 'علاج طبيعي بالإيد لليد والرسغ'),
];

const MOKADEM: Profile = {
  id: 'dr-abdelhamid-al-mokadem',
  name: text('Dr. Abdelhamid Al Mokadem', 'د. عبد الحميد المقدم'),
  field: text('Physical therapy', 'العلاج الطبيعي'),
  about: text(
    "Al Mokadem Physical Therapy: joint and back pain, sports injuries, tennis elbow, and hand and wrist problems. We run the center's pages: the designs, and videos in which the doctor answers the questions patients ask most.",
    'المقدم للعلاج الطبيعي: آلام المفاصل والظهر، وإصابات الملاعب، وتنس إلبو، ومشاكل اليد والرسغ. إحنا بنشغّل صفحات المركز: التصميمات، وفيديوهات الدكتور بيجاوب فيها على أكتر أسئلة المرضى.',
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

/**
 * Dr. Gamal Mansour · Hybrid Hearts (also in branding): files in /public/work/gamal-mansour. The title is as the first
 * video shows it. Dr. Rami Sabry speaks in some of the videos too. Designs are 4:5.
 */
const GAMAL_VIDEOS: readonly Video[] = [
  clientVideo('gamal-mansour', 'coronary-surgery-or-stents', 'Coronary arteries: why surgery and not stents?', 'الشرايين التاجية: ليه جراحة مش دعامات؟'),
  clientVideo('gamal-mansour', 'keyhole-valve-repair', 'Repairing heart valves through a small incision', 'إصلاح صمامات القلب من فتحة صغيرة'),
  clientVideo('gamal-mansour', 'inside-heart-surgery', 'Heart surgery is more than an operation', 'جراحة القلب مش مجرد عملية'),
  clientVideo('gamal-mansour', 'aorta-narrowing', 'A narrowed aorta: catheter or surgery?', 'ضيق الشريان الأورطي: قسطرة ولا جراحة؟'),
  clientVideo('gamal-mansour', 'children-heart-defects', "Children's heart defects, with smaller wounds", 'عيوب القلب عند الأطفال بجروح أصغر'),
];

const GAMAL: Profile = {
  id: 'dr-gamal-mansour',
  name: text('Dr. Gamal Mansour', 'د. جمال منصور'),
  field: text('Endoscopic & hybrid heart surgery · Hybrid Hearts', 'جراحات القلب بالمنظار والهجينة · Hybrid Hearts'),
  about: text(
    "Hybrid Hearts, with Dr. Gamal Mansour, consultant in endoscopic and hybrid heart surgery: coronary arteries, valve repair through small incisions, and children's heart defects. We run the pages: the designs, and videos in which Dr. Gamal and Dr. Rami Sabry explain each condition and operation.",
    'Hybrid Hearts مع د. جمال منصور، استشاري جراحات القلب بالمنظار والجراحات الهجينة: الشرايين التاجية، وإصلاح الصمامات من فتحة صغيرة، وعيوب القلب عند الأطفال. إحنا بنشغّل الصفحات: التصميمات، وفيديوهات د. جمال ود. رامي صبري بيشرحوا فيها كل حالة وكل عملية.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/gamal-mansour/photo.webp',
  designs: designsOf('gamal-mansour', 5),
  videos: GAMAL_VIDEOS,
  stats: STATS,
  story: STORY,
};

/** Dr. Sameh A. Kassem: files in /public/work/sameh-qassem. His title is as his videos show it. */
const SAMEH_VIDEOS: readonly Video[] = [
  clientVideo('sameh-qassem', 'headache-and-sight', 'Can a simple headache cost you your sight?', 'ممكن صداع بسيط يضيّع النظر؟'),
  clientVideo('sameh-qassem', 'back-pain-warning-signs', 'Not every back pain is dangerous: the signs that are', 'مش كل وجع ضهر خطر: العلامات اللي متستناش'),
  clientVideo('sameh-qassem', 'sciatica', 'Sciatica: what your nerve is telling you', 'عرق النسا: العصب بيقولك إيه؟'),
  clientVideo('sameh-qassem', 'back-pain-infection', 'Back pain that needs an antibiotic, not a painkiller', 'ألم ضهر محتاج مضاد حيوي مش مسكّن'),
  clientVideo('sameh-qassem', 'selective-rhizotomy', 'Selective rhizotomy for stiff, spastic muscles', 'القطع الانتقائي لجذور الأعصاب في تيبّس العضلات'),
];

const SAMEH: Profile = {
  id: 'dr-sameh-kassem',
  name: text('Dr. Sameh A. Kassem', 'د. سامح علي قاسم'),
  field: text('Brain & nerve surgery', 'جراحة المخ والأعصاب'),
  about: text(
    'Consultant and lecturer of brain and nerve surgery at Kasr Al Ainy, Cairo University’s Faculty of Medicine. We run his pages: the designs, and videos in which he explains headaches, back and nerve pain, and the signs that need a doctor.',
    'استشاري ومدرس جراحة المخ والأعصاب بكلية طب القصر العيني. إحنا بنشغّل صفحاته: التصميمات، وفيديوهات بيشرح فيها الصداع وآلام الضهر والأعصاب، والعلامات اللي محتاجة دكتور.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/sameh-qassem/photo.webp',
  designs: designsOf('sameh-qassem', 5),
  videos: SAMEH_VIDEOS,
  stats: STATS,
  story: STORY,
};

/** Joint Clinic · Dr. Ibrahim Gado: files in /public/work/joint-clinic. Its photo is the clinic's logo. */
const JOINT_VIDEOS: readonly Video[] = [
  clientVideo('joint-clinic', 'robotic-knee-replacement', 'Knee replacement with a robot', 'تغيير مفصل الركبة باستخدام الروبوت'),
  clientVideo('joint-clinic', 'robot-where-from', 'Robotic joint replacement: where did the idea come from?', 'تغيير المفصل بالروبوت: الفكرة جت منين؟'),
  clientVideo('joint-clinic', 'knee-clicking', 'Is a clicking knee a warning sign?', 'طقطقة الركبة علامة خطورة؟'),
  clientVideo('joint-clinic', 'cruciate-ligament', 'All about the cruciate ligament', 'كل حاجة عن الرباط الصليبي'),
  clientVideo('joint-clinic', 'three-knee-problems', 'Three problems that happen in the knee', '3 مشاكل بتحصل في الركبة'),
];

const JOINT: Profile = {
  id: 'dr-ibrahim-gado',
  name: text('Dr. Ibrahim Gado', 'د. إبراهيم جادو'),
  field: text('Orthopaedics & joint replacement · Joint Clinic', 'جراحة العظام والمفاصل الصناعية · Joint Clinic'),
  about: text(
    'Joint Clinic, with Dr. Ibrahim Gado, consultant in orthopaedic and joint replacement surgery: knee problems, ligaments, and joint replacement with a robot. We run the clinic’s pages: the designs, and videos in which the doctor explains each of them.',
    'Joint Clinic مع د. إبراهيم جادو، استشاري جراحة العظام والمفاصل الصناعية: مشاكل الركبة والأربطة، وتغيير المفصل بالروبوت. إحنا بنشغّل صفحات العيادة: التصميمات، وفيديوهات الدكتور بيشرح فيها كل ده.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/joint-clinic/photo.webp',
  designs: designsOf('joint-clinic', 5),
  videos: JOINT_VIDEOS,
  stats: STATS,
  story: STORY,
};

/** Osteo Vision: files in /public/work/osteo-vision. Nothing names its instructor, so neither do we; photo = logo. */
const OSTEO_VIDEOS: readonly Video[] = [
  clientVideo('osteo-vision', 'sacroiliac-joint', 'Is it really a disc? The sacroiliac joint', 'غضروف ولا مفصل الـ Sacroiliac؟'),
  clientVideo('osteo-vision', 'beyond-sciatica', "What if the problem isn't sciatica?", 'ولو المشكلة مش عرق النسا؟'),
  clientVideo('osteo-vision', 'iliacus-release', 'Releasing the iliacus muscle', 'إزاي تفك عضلة الـ Iliacus؟'),
  clientVideo('osteo-vision', 'lumbar-manipulation', 'Manipulating the lumbar spine', 'الـ Manipulation للفقرات القطنية'),
  clientVideo('osteo-vision', 'lumbar-and-cervical', 'The lumbar and cervical spine course', 'كورس الفقرات القطنية والعنقية'),
];

const OSTEO: Profile = {
  id: 'osteo-vision',
  name: text('Osteo Vision', 'Osteo Vision'),
  field: text('Osteopathy courses', 'كورسات الأستيوباثي'),
  about: text(
    'Osteo Vision teaches osteopathy in hands-on courses for practitioners: the spine, the pelvis, the joints and the skull. We run its pages: designs for its courses, and videos in which its instructor explains a technique or a case.',
    'Osteo Vision بتقدّم كورسات أستيوباثي عملية للمتخصصين: العمود الفقري والحوض والمفاصل والجمجمة. إحنا بنشغّل صفحاتها: تصميمات الكورسات، وفيديوهات المحاضر بيشرح فيها تكنيك أو حالة.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/osteo-vision/photo.webp',
  designs: designsOf('osteo-vision', 6),
  videos: OSTEO_VIDEOS,
  stats: STATS,
  story: STORY,
};

/** El Nahar Center: files in /public/work/elnahar. Several of its team present the videos; photo = logo. */
const NAHAR_VIDEOS: readonly Video[] = [
  clientVideo('elnahar', 'after-gastric-sleeve', 'After a gastric sleeve: why does the weight come back?', 'بعد التكميم: ليه الوزن بيرجع تاني؟'),
  clientVideo('elnahar', 'weight-loss-injections', 'Weight-loss injections: know the difference first', 'حقن التخسيس: اعرف الفرق الأول'),
  clientVideo('elnahar', 'burn-boosting-food', 'Food and drinks that raise your burn rate', 'مشروبات وأكل تزوّد الحرق'),
  clientVideo('elnahar', 'stubborn-areas', "Eating right, but some areas won't shift?", 'بتاكلي مظبوط ولسه في مناطق مش بتستجيب؟'),
  clientVideo('elnahar', 'ramadan-fatigue', 'Why do we feel tired and sleepy in Ramadan?', 'ليه بنحس بالتعب والنعاس في رمضان؟'),
];

const EL_NAHAR: Profile = {
  id: 'el-nahar-center',
  name: text('El Nahar Center', 'مركز النهار'),
  field: text('Nutrition, body shaping & recovery', 'التغذية ونحت الجسم والـ Recovery'),
  about: text(
    'El Nahar Center: nutrition and weight loss, body-shaping devices, cupping and recovery sessions. We run the centre’s pages: the designs, and videos in which its team answers questions about food, weight and the body.',
    'مركز النهار: التغذية وإنقاص الوزن، وأجهزة نحت الجسم، والحجامة وجلسات الـ Recovery. إحنا بنشغّل صفحات المركز: التصميمات، وفيديوهات فريق المركز بيجاوب فيها على أسئلة الأكل والوزن والجسم.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/elnahar/photo.webp',
  designs: designsOf('elnahar', 5),
  videos: NAHAR_VIDEOS,
  stats: STATS,
  story: STORY,
};

/** Dr. Ahmed Borhamy: files in /public/work/borhamy. His title is as his logo shows it; his designs are square; photo = logo. */
const BORHAMY_VIDEOS: readonly Video[] = [
  clientVideo('borhamy', 'rhinoplasty-operation', 'Rhinoplasty: inside the operation', 'عملية تجميل الأنف: إيه اللي بيحصل جوّه العملية؟'),
  clientVideo('borhamy', 'rhinoplasty-precision', 'Why rhinoplasty is a precision operation', 'ليه عملية الأنف عملية دقيقة جدًا؟'),
  clientVideo('borhamy', 'eyelid-lift', 'Eyelid lift: removing the sagging', 'رفع الجفن: إزالة الترهل في الجفن'),
  clientVideo('borhamy', 'thigh-liposuction', 'Liposuction and tightening: the thigh', 'الشفط والشد: منطقة الفخذ'),
  clientVideo('borhamy', 'doctor-talk', 'In conversation with Dr. Ahmed Borhamy', 'حوار مع د. أحمد برهامي'),
];

const BORHAMY: Profile = {
  id: 'dr-ahmed-borhamy',
  name: text('Dr. Ahmed Borhamy', 'د. أحمد برهامي'),
  field: text('Plastic surgery', 'جراحة التجميل'),
  about: text(
    'Dr. Ahmed Borhamy, plastic surgery consultant: rhinoplasty, eyelid lifts, liposuction and body contouring. We run his pages: before-and-after designs, and videos in which he explains each operation.',
    'د. أحمد برهامي، استشاري جراحة التجميل: عمليات الأنف، ورفع الجفن، والشفط ونحت الجسم. إحنا بنشغّل صفحاته: تصميمات قبل وبعد، وفيديوهات بيشرح فيها كل عملية.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/borhamy/photo.webp',
  designs: designsOf('borhamy', 5),
  designRatio: 1,
  videos: BORHAMY_VIDEOS,
  stats: STATS,
  story: STORY,
};

/** Dr. Ahmed Hamdy Haggag (not the HAGGAG Design Studio): files in /public/work/hamdy-haggag. Designs are 4:5. */
const HAMDY_VIDEOS: readonly Video[] = [
  clientVideo('hamdy-haggag', 'disc-without-surgery', 'Is a disc behind your symptoms? Most cases improve without surgery', 'هل الأعراض اللي عندك سببها الغضروف؟ أغلب الحالات بتتحسن من غير عملية'),
  clientVideo('hamdy-haggag', 'hydrocephalus', 'Hydrocephalus: the signs and the complications', 'الاستسقاء الدماغي: الأعراض والمضاعفات'),
  clientVideo('hamdy-haggag', 'sacroiliac-joint', 'Pain in the sacroiliac joint', 'ألم المفصل العجزي الحرقفي'),
  clientVideo('hamdy-haggag', 'spinal-canal-stenosis', 'Spinal canal stenosis: is it always an operation?', 'ضيق القناة العصبية: هل لازم عملية؟'),
  clientVideo('hamdy-haggag', 'meningocele', 'Meningocele: what it is and what it affects', 'القيلة السحائية: إيه هي وبتأثر على إيه؟'),
];

const HAMDY: Profile = {
  id: 'dr-ahmed-hamdy-haggag',
  name: text('Dr. Ahmed Hamdy Haggag', 'د. أحمد حمدي حجاج'),
  field: text('Brain, nerve & spine surgery', 'جراحة المخ والأعصاب والعمود الفقري'),
  about: text(
    'Dr. Ahmed Hamdy Haggag, consultant of brain, nerve and spine surgery: discs, spinal stenosis, hydrocephalus and nerve conditions. We run his pages: the designs, and videos in which he explains each condition and when an operation is really needed.',
    'د. أحمد حمدي حجاج، استشاري جراحات المخ والأعصاب والعمود الفقري: الغضروف وضيق القناة العصبية والاستسقاء الدماغي وأمراض الأعصاب. إحنا بنشغّل صفحاته: التصميمات، وفيديوهات بيشرح فيها كل حالة ومتى تحتاج عملية فعلاً.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/hamdy-haggag/photo.webp',
  designs: designsOf('hamdy-haggag', 5),
  videos: HAMDY_VIDEOS,
  stats: STATS,
  story: STORY,
};

/** Dr. Mostafa El-Menshawy: files in /public/work/menshawy. His title is as his videos show it; designs are 4:5; photo = his logo. */
const MENSHAWY_VIDEOS: readonly Video[] = [
  clientVideo('menshawy', 'spinal-injury-bladder', 'Can a spinal injury change how you control your bladder?', 'إصابة في العمود الفقري ممكن تغيّر طريقة تحكمك في التبول'),
  clientVideo('menshawy', 'varicocele', 'Varicocele: what it is and who gets it', 'دوالي الخصية: إيه هي ومين بتصيبه؟'),
  clientVideo('menshawy', 'testicle-size', 'Testicle size: what is normal and what needs a check-up', 'حجم الخصية: إيه الطبيعي وإيه اللي محتاج كشف؟'),
  clientVideo('menshawy', 'penile-curvature', 'Curvature of the penis: causes and treatment', 'انحناء القضيب: الأسباب والعلاج'),
  clientVideo('menshawy', 'male-sexual-weakness', 'Male sexual weakness: weight, medication and hormones', 'الضعف الجنسي عند الرجال: الوزن والأدوية والهرمونات'),
];

const MENSHAWY: Profile = {
  id: 'dr-mostafa-el-menshawy',
  name: text('Dr. Mostafa El-Menshawy', 'د. مصطفى المنشاوي'),
  field: text('Andrology & urology', 'الذكورة والمسالك البولية'),
  about: text(
    'Dr. Mostafa El-Menshawy, consultant of urinary tract surgery and andrology: bladder control, varicocele, testicular conditions and male sexual health. We run his pages: the designs, and videos in which he explains each condition and its treatment.',
    'د. مصطفى المنشاوي، استشاري جراحة المسالك البولية وأمراض الذكورة: التحكم في التبول، والدوالي، وأمراض الخصية، والصحة الجنسية للرجال. إحنا بنشغّل صفحاته: التصميمات، وفيديوهات بيشرح فيها كل حالة وعلاجها.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/menshawy/photo.webp',
  designs: designsOf('menshawy', 5),
  videos: MENSHAWY_VIDEOS,
  stats: STATS,
  story: STORY,
};

/**
 * Dr. Ahmed Abdelsattar: files in /public/work/abdelsattar. The photo is the profile photo he sent, cut to 4:5. Designs
 * are 4:5 (d1, d3 and d5 came at a low resolution).
 */
const ABDELSATTAR_VIDEOS: readonly Video[] = [
  clientVideo('abdelsattar', 'chatbot-hand-pain', 'Pain in your hand? Ask a doctor, not a chatbot', 'وجع في إيدك؟ اسأل دكتور مش شات بوت'),
  clientVideo('abdelsattar', 'carpal-tunnel', 'Carpal tunnel: what is happening inside the wrist', 'النفق الرسغي: إيه اللي بيحصل جوّه الرسغ؟'),
  clientVideo('abdelsattar', 'arm-nerve-injuries', 'Nerve injuries in the arm and hand', 'إصابات الأعصاب في الدراع واليد'),
  clientVideo('abdelsattar', 'nerve-problems-simply', 'Nerve problems in the hand, simply explained', 'مشاكل أعصاب اليد ببساطة'),
  clientVideo('abdelsattar', 'nerve-entrapment', 'Nerve entrapment: prevention, and when treatment is not enough', 'اختناق العصب: الوقاية، ولو العلاج ما نفعش'),
];

const ABDELSATTAR: Profile = {
  id: 'dr-ahmed-abdelsattar',
  name: text('Dr. Ahmed Abdelsattar', 'د. أحمد عبد الستار'),
  field: text('Orthopaedics & hand surgery', 'جراحة العظام واليد'),
  about: text(
    'Dr. Ahmed Abdelsattar, orthopaedic consultant focused on the hand and wrist: nerves, tendons, injuries and recovery after surgery. We run his pages: the designs, and videos in which he explains each condition and its treatment.',
    'د. أحمد عبد الستار، استشاري جراحة العظام، متخصص في اليد والرسغ: الأعصاب والأوتار والإصابات والتعافي بعد الجراحة. إحنا بنشغّل صفحاته: التصميمات، وفيديوهات بيشرح فيها كل حالة وعلاجها.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/abdelsattar/photo.webp',
  designs: designsOf('abdelsattar', 5),
  videos: ABDELSATTAR_VIDEOS,
  stats: STATS,
  story: STORY,
};

/**
 * White Dental: files in /public/work/white-dental. Its designs are square (d2–d4 came at 526 px); its photo is the team's.
 */
const WHITE_DENTAL_VIDEOS: readonly Video[] = [
  clientVideo('white-dental', 'ai-in-dentistry', 'Artificial intelligence in dentistry', 'الذكاء الاصطناعي في طب الأسنان'),
  clientVideo('white-dental', 'smile-makeover-visit', 'A smile makeover: a patient’s visit', 'تجميل الابتسامة: زيارة مريض للعيادة'),
  clientVideo('white-dental', 'implants-body-acceptance', 'Dental implants: making sure the body accepts them', 'زراعة الأسنان: إزاي نتأكد إن الجسم هيتقبّلها'),
  clientVideo('white-dental', 'full-mouth-rehabilitation', 'Rebuilding a worn-down smile: before and after', 'إعادة بناء ابتسامة متآكلة: قبل وبعد'),
  clientVideo('white-dental', 'veneers-smile-design', 'Veneers and your smile design', 'الفينير وتصميم ابتسامتك'),
];

const WHITE_DENTAL: Profile = {
  id: 'white-dental',
  name: text('White Dental', 'White Dental'),
  field: text('Dental clinics', 'عيادات أسنان'),
  about: text(
    'White Dental, a team of dentists with two branches in Cairo: implants, veneers, smile design and full-mouth rehabilitation. We run the clinic’s pages: videos in which its doctors explain each treatment.',
    'White Dental، فريق أطباء أسنان بفرعين في القاهرة: زراعة الأسنان والفينير وتصميم الابتسامة وإعادة تأهيل الفم بالكامل. إحنا بنشغّل صفحات العيادة: فيديوهات بيشرح فيها أطباؤها كل علاج.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/white-dental/photo.webp',
  designs: designsOf('white-dental', 4),
  designRatio: 1,
  videos: WHITE_DENTAL_VIDEOS,
  stats: STATS,
  story: STORY,
};

/** Dr. Ahmed Lymona: files in /public/work/lymona. His title is as his videos show it. Designs are 4:5 (d1, d2 and d4 came at a low resolution). */
const LYMONA_VIDEOS: readonly Video[] = [
  clientVideo('lymona', 'breast-tumour-surgery-first', 'Breast tumours: when does the operation come first?', 'أورام الثدي: إمتى نبدأ بالجراحة؟'),
  clientVideo('lymona', 'clot-in-the-lung', 'A clot in the lung and cancer', 'جلطة الرئة ومرضى الأورام'),
  clientVideo('lymona', 'choosing-where-to-be-treated', 'Where to be treated: care, nursing and services', 'تتعالج فين؟ الرعاية والتمريض والخدمات'),
  clientVideo('lymona', 'early-detection', 'Tumours caught in their early stages', 'اكتشاف الأورام في مراحلها الأولى'),
  clientVideo('lymona', 'chemo-before-surgery', 'Chemotherapy before surgery, and conservative breast surgery', 'الكيماوي قبل الجراحة والجراحات التحفظية في الثدي'),
];

const LYMONA: Profile = {
  id: 'dr-ahmed-lymona',
  name: text('Dr. Ahmed Lymona', 'د. أحمد ليمونة'),
  field: text('Surgical oncology', 'جراحة الأورام'),
  about: text(
    'Dr. Ahmed Lymona, lecturer and consultant of surgical oncology at the National Cancer Institute, Cairo University: breast tumours, early detection, and what decides the type of operation. We run his pages: the designs, and videos in which he explains each case in plain words.',
    'د. أحمد ليمونة، مدرس واستشاري جراحة الأورام بالمعهد القومي للأورام جامعة القاهرة: أورام الثدي، والاكتشاف المبكر، وإيه اللي بيحدد نوع العملية. إحنا بنشغّل صفحاته: التصميمات، وفيديوهات بيشرح فيها كل حالة بكلام بسيط.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/lymona/photo.webp',
  designs: designsOf('lymona', 5),
  videos: LYMONA_VIDEOS,
  stats: STATS,
  story: STORY,
};

/** Al Fawzy Dental: files in /public/work/alfawzy. Designs are 4:5; its photo is its logo (the raw logo is only 160 px). */
const ALFAWZY_VIDEOS: readonly Video[] = [
  clientVideo('alfawzy', 'podcast-conversation', 'A conversation on the DoC podcast', 'حوار في بودكاست DoC'),
  clientVideo('alfawzy', 'smile-design-trade-off', 'Smile design: there is always a trade-off', 'تصميم الابتسامة: دايمًا في تنازل'),
  clientVideo('alfawzy', 'dental-xray-in-clinic', 'Taking a dental X-ray in the clinic', 'تصوير أشعة الأسنان في العيادة'),
  clientVideo('alfawzy', 'complete-exam-vs-scans', 'A complete examination, or scans you do not need?', 'كشف كامل ولا أشعة مش لازمة؟'),
  clientVideo('alfawzy', 'airflow-cleaning', 'Cleaning and polishing with Airflow', 'تنظيف وتلميع الأسنان بجهاز Airflow'),
];

const ALFAWZY: Profile = {
  id: 'al-fawzy-dental',
  name: text('Al Fawzy Dental', 'آل فوزي للأسنان'),
  field: text('Dental clinic', 'عيادة أسنان'),
  about: text(
    'Al Fawzy Dental, a dental clinic: smile design, dental X-rays and diagnosis, and Airflow cleaning. We run its pages: the designs, and videos in which its team explains each treatment.',
    'آل فوزي للأسنان، عيادة أسنان: تصميم الابتسامة وأشعة الأسنان والتشخيص وتنظيف الأسنان بجهاز Airflow. إحنا بنشغّل صفحاتها: التصميمات، وفيديوهات بيشرح فيها فريق العيادة كل علاج.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/alfawzy/photo.webp',
  designs: designsOf('alfawzy', 5),
  videos: ALFAWZY_VIDEOS,
  stats: STATS,
  story: STORY,
};

/**
 * Operation Smile Egypt: files in /public/work/operation-smile. It is a foundation, not one doctor: the videos have
 * several speakers (Dr. Hadeer Negm, Dr. Mohamed Abdel Latif, …) so none is named here. Designs are 4:5; photo = logo.
 */
const OPERATION_SMILE_VIDEOS: readonly Video[] = [
  clientVideo('operation-smile', 'hidden-cleft-palate', 'A cleft palate can hide inside a normal-looking mouth', 'شق سقف الحلق ممكن يكون مستخبّي جوّه فم شكله طبيعي'),
  clientVideo('operation-smile', 'weekly-evaluation', 'How a child is assessed: the weekly Monday evaluation', 'إزاي بنقيّم الطفل: التقييم الأسبوعي كل يوم اتنين'),
  clientVideo('operation-smile', 'operation-not-enough', 'The operation alone is not enough', 'العملية الجراحية لوحدها مش كفاية'),
  clientVideo('operation-smile', 'before-the-operation', 'Before the operation: anaemia, nutrition and getting the child ready', 'قبل العملية: الأنيميا والتغذية وتجهيز الطفل'),
  clientVideo('operation-smile', 'families-questions', 'Families’ common questions about the treatment journey', 'أسئلة شائعة من أسر الأطفال عن رحلة العلاج'),
];

const OPERATION_SMILE: Profile = {
  id: 'operation-smile-egypt',
  name: text('Operation Smile Egypt', 'عملية الابتسامة مصر'),
  field: text('Cleft lip & palate care', 'علاج شق الحلق والشفة'),
  about: text(
    'Operation Smile Egypt, the foundation that cares for children born with a cleft lip or palate. We run its pages: the designs, and videos in which its doctors and team explain the journey, from the first evaluation to the operation.',
    'عملية الابتسامة مصر، المؤسسة اللي بتهتم بالأطفال المصابين بشق الحلق والشفة. إحنا بنشغّل صفحاتها: التصميمات، وفيديوهات بيشرح فيها أطباء الفريق رحلة العلاج، من أول تقييم لحد العملية.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/operation-smile/photo.webp',
  designs: designsOf('operation-smile', 5),
  videos: OPERATION_SMILE_VIDEOS,
  stats: STATS,
  story: STORY,
};

/**
 * Dr. Mahmoud Hassan: files in /public/work/mahmoud-hassan. His title is as his videos show it (consultant of oncosurgery; the
 * Arabic lower third spells the surname حسان). Designs are 4:5 (d1 came at only 512 px); the photo is cropped to 4:5 from his square one.
 */
const MAHMOUD_VIDEOS: readonly Video[] = [
  clientVideo('mahmoud-hassan', 'breast-tumour-clip', 'Breast tumours: a clip in the tumour, and a plan that fits together', 'أورام الثدي: كليبس في الورم وخطة علاج مترابطة'),
  clientVideo('mahmoud-hassan', 'early-detection-screening', 'Early detection: mammogram, colonoscopy and cervical smear', 'الاكتشاف المبكر: الماموجرام ومنظار القولون ومسحة عنق الرحم'),
  clientVideo('mahmoud-hassan', 'refusing-the-biopsy', 'Do not lose your chance: when a patient refuses the biopsy', 'ما تضيّعش فرصتك: لما المريض يرفض أخذ العينة'),
  clientVideo('mahmoud-hassan', 'nuclear-scan-question', 'Why was I not asked for a nuclear scan?', 'ليه ما طلبتش مني مسح ذري؟'),
  clientVideo('mahmoud-hassan', 'the-first-chance', 'The first chance: starting treatment right', 'الفرصة الأولى: إزاي المريض يبدأ العلاج صح'),
];

const MAHMOUD_HASSAN: Profile = {
  id: 'dr-mahmoud-hassan',
  name: text('Dr. Mahmoud Hassan', 'د. محمود حسان'),
  field: text('Oncosurgery', 'جراحة الأورام'),
  about: text(
    'Dr. Mahmoud Hassan, consultant of oncosurgery: breast tumours, early detection, and how a treatment plan is built from the very first step. We run his pages: the designs, and videos in which he explains each case in plain words.',
    'د. محمود حسان، استشاري جراحة الأورام: أورام الثدي، والاكتشاف المبكر، وإزاي بتتبني خطة العلاج من أول خطوة. إحنا بنشغّل صفحاته: التصميمات، وفيديوهات بيشرح فيها كل حالة بكلام بسيط.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/mahmoud-hassan/photo.webp',
  designs: designsOf('mahmoud-hassan', 5),
  videos: MAHMOUD_VIDEOS,
  stats: STATS,
  story: STORY,
};

/**
 * Dr. Hadeer Nasreldin: files in /public/work/hadeer-nasreldin. Her title is as her videos show it (lecturer and
 * consultant of paediatric and neonatal surgery, Cairo University, Abu El Reesh Hospital). The photo is the logo she
 * sent. Designs are 4:5 and came at 512 px. Video titles come from the burned-in captions.
 */
const HADEER_VIDEOS: readonly Video[] = [
  clientVideo('hadeer-nasreldin', 'scrotal-swelling', 'A swelling in the scrotum: when it cannot wait', 'تورّم في كيس الصفن: إمتى ما يستناش؟'),
  clientVideo('hadeer-nasreldin', 'diaphragmatic-hernia', "Congenital diaphragmatic hernia: the stomach in the baby's chest", 'فتق الحجاب الحاجز الخلقي: المعدة في صدر الطفل'),
  clientVideo('hadeer-nasreldin', 'breastfeeding-not-enough', 'Breastfeeding well does not rule out a surgical problem', 'الرضاعة الطبيعية الكويسة مش معناها إن مفيش مشكلة جراحية'),
  clientVideo('hadeer-nasreldin', 'hypospadias', 'Hypospadias: when the urinary opening is lower down', 'الإحليل السفلي: لما فتحة البول تكون تحت'),
  clientVideo('hadeer-nasreldin', 'chronic-constipation', 'Chronic constipation in children: when it is a birth defect', 'الإمساك المزمن عند الأطفال: إمتى يكون عيب خلقي؟'),
];

const HADEER: Profile = {
  id: 'dr-hadeer-nasreldin',
  name: text('Dr. Hadeer Nasreldin', 'د. هدير نصر الدين'),
  field: text('Paediatric & neonatal surgery', 'جراحة الأطفال وحديثي الولادة'),
  about: text(
    'Dr. Hadeer Nasreldin, lecturer and consultant of paediatric and neonatal surgery at Cairo University (Abu El Reesh Hospital). We run her pages: the designs, and videos in which she explains to parents the surgical problems of babies and children, and when each one needs a surgeon.',
    'د. هدير نصر الدين، مدرس واستشاري جراحة الأطفال وحديثي الولادة بجامعة القاهرة (مستشفى أبو الريش). إحنا بنشغّل صفحاتها: التصميمات، وفيديوهات بتشرح فيها للأهل المشاكل الجراحية عند الرضّع والأطفال، وإمتى كل واحدة محتاجة جرّاح.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/hadeer-nasreldin/photo.webp',
  designs: designsOf('hadeer-nasreldin', 5),
  videos: HADEER_VIDEOS,
  stats: STATS,
  story: STORY,
};

/**
 * Dr. Manar El Shazly: files in /public/work/manar-elshazly. Her title is as her lower third gives it (specialist in
 * obstetrics, gynaecology and infertility). The photo is the one she sent (a mirrored selfie), cut to 4:5.
 * Video titles come from the burned-in captions.
 */
const MANAR_VIDEOS: readonly Video[] = [
  clientVideo('manar-elshazly', 'weight-and-pregnancy', 'Do I have to lose weight to get pregnant?', 'لازم أخس عشان أحمل؟'),
  clientVideo('manar-elshazly', 'blood-group-rh', "Your blood group, your husband's, and the pregnancy", 'فصيلة دمك وفصيلة جوزك والحمل'),
  clientVideo('manar-elshazly', 'choosing-contraception', 'Which contraception suits me?', 'أنهي وسيلة منع حمل تناسبني؟'),
  clientVideo('manar-elshazly', 'boy-or-girl', 'A boy or a girl: what decides it', 'ولد ولا بنت: إيه اللي بيحدد؟'),
  clientVideo('manar-elshazly', 'helping-baby-turn', 'Helping the baby turn before birth', 'إزاي تساعدي البيبي إنه يلف قبل الولادة'),
];

const MANAR: Profile = {
  id: 'dr-manar-elshazly',
  name: text('Dr. Manar El Shazly', 'د. منار الشاذلي'),
  field: text('Obstetrics, gynaecology & infertility', 'النسا والتوليد وتأخر الإنجاب'),
  about: text(
    'Dr. Manar El Shazly, specialist in obstetrics, gynaecology and infertility. We run her pages: designs about the questions women keep to themselves, and videos in which she answers them plainly, from trying to get pregnant to the last weeks before birth.',
    'د. منار الشاذلي، أخصائي النسا والتوليد وتأخر الإنجاب. إحنا بنشغّل صفحاتها: تصميمات عن الأسئلة اللي الستات بيتكسفوا يسألوها، وفيديوهات بترد فيها عليها ببساطة، من محاولة الحمل لحد آخر أسابيع قبل الولادة.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/manar-elshazly/photo.webp',
  designs: designsOf('manar-elshazly', 5),
  videos: MANAR_VIDEOS,
  stats: STATS,
  story: STORY,
};

/**
 * Dr. Nancy Dagher: files in /public/work/nancy-dagher. Her title is as her logo gives it (internal medicine &
 * endocrinology consultant); the Arabic spelling of her name is a transliteration. The photo is the logo she sent.
 * Designs are 4:5 and came at 512 px (d4 at 404). Video titles come from the burned-in captions.
 */
const NANCY_VIDEOS: readonly Video[] = [
  clientVideo('nancy-dagher', 'low-tsh', 'A low TSH: is it hyperthyroidism?', 'TSH منخفض: يبقى فرط نشاط الغدة؟'),
  clientVideo('nancy-dagher', 'cortisol-test', 'The cortisol test: one number is not the diagnosis', 'تحليل الكورتيزول: الرقم لوحده ما يحكمش'),
  clientVideo('nancy-dagher', 'thyroid-supplements', 'Thyroid supplements: does everyone need selenium?', 'مكمّلات الغدة: هل كل الناس محتاجة سيلينيوم؟'),
  clientVideo('nancy-dagher', 'glucose-monitoring', 'Continuous glucose monitoring and time in range', 'القياس المستمر للسكر والـ Time in Range'),
  clientVideo('nancy-dagher', 'diabetes-beyond-the-number', 'Treating diabetes is no longer only about the number', 'علاج السكر مبقاش عشان الرقم بس'),
];

const NANCY: Profile = {
  id: 'dr-nancy-dagher',
  name: text('Dr. Nancy Dagher', 'د. نانسي داغر'),
  field: text('Internal medicine & endocrinology', 'الباطنة والغدد الصماء'),
  about: text(
    'Dr. Nancy Dagher, consultant of internal medicine and endocrinology: the thyroid, diabetes and the hormones. We run her pages: the designs, and videos in which she explains what a test result really means, and how diabetes is treated today.',
    'د. نانسي داغر، استشاري الباطنة والغدد الصماء: الغدة الدرقية والسكر والهرمونات. إحنا بنشغّل صفحاتها: التصميمات، وفيديوهات بتشرح فيها نتيجة التحليل معناها إيه بجد، وإزاي السكر بيتعالج النهارده.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/nancy-dagher/photo.webp',
  designs: designsOf('nancy-dagher', 5),
  videos: NANCY_VIDEOS,
  stats: STATS,
  story: STORY,
};

/**
 * Dr. Engy Hussein: files in /public/work/engy-hussein. Her title is as her logo and coat give it (aesthetic
 * dermatologist); LYV Clinic is the clinic in her photo and videos. The photo is cut to 4:5 from her square one.
 * after-filler, large-pores and tech-neck came as H.264 720p and are only remuxed. Video titles come from the captions.
 */
const ENGY_VIDEOS: readonly Video[] = [
  clientVideo('engy-hussein', 'after-filler', 'Five things to avoid after a filler', '5 حاجات لازم تبعدي عنها بعد الفيلر'),
  clientVideo('engy-hussein', 'large-pores', 'Large pores that still show under foundation', 'المسام الواسعة اللي بتبان من تحت الـ Foundation'),
  clientVideo('engy-hussein', 'who-should-not', 'Who should not have each treatment', 'مين ما ينفعش يعمل كل إجراء'),
  clientVideo('engy-hussein', 'hair-treatments-rated', 'Hair treatments, rated', 'تقييم علاجات الشعر'),
  clientVideo('engy-hussein', 'tech-neck', 'Tech neck: the lines the phone and the laptop leave', 'Tech Neck: الخطوط اللي بيسيبها الموبايل واللابتوب'),
];

const ENGY: Profile = {
  id: 'dr-engy-hussein',
  name: text('Dr. Engy Hussein', 'د. إنجي حسين'),
  field: text('Aesthetic dermatology · LYV Clinic', 'جلدية وتجميل · LYV Clinic'),
  about: text(
    'Dr. Engy Hussein, aesthetic dermatologist at LYV Clinic: fillers, Botox, skin boosters, peels and hair treatments. We run her pages: before-and-after designs, and videos in which she says plainly what each treatment does, who it suits, and how to look after the result.',
    'د. إنجي حسين، دكتورة جلدية وتجميل في LYV Clinic: فيلر وبوتوكس وحقن نضارة وتقشير وعلاجات شعر. إحنا بنشغّل صفحاتها: تصميمات قبل وبعد، وفيديوهات بتقول فيها بوضوح كل إجراء بيعمل إيه، ومناسب لمين، وإزاي تحافظي على النتيجة.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/engy-hussein/photo.webp',
  designs: designsOf('engy-hussein', 5),
  videos: ENGY_VIDEOS,
  stats: STATS,
  story: STORY,
};

/** Mass Building: files in /public/work/mass-building (its raw d2 was a copy of d1, so it has six designs). */
const MASS_BUILDING_VIDEOS: readonly Video[] = [
  clientVideo('mass-building', 'window-size', "Three things to check before you sign off a window's size", '3 حاجات لازم تراجعها قبل ما تعتمد مقاس الشباك'),
  clientVideo('mass-building', 'glass-type', "Choosing glass isn't just about looks", 'اختيار نوع الزجاج مش قرار شكلي'),
  clientVideo('mass-building', 'glass-handrails', 'Two ways to fix glass handrails: spigots or a U-channel', 'طريقتين لتثبيت درابزين الزجاج: Spigot ولا U-Channel'),
  clientVideo('mass-building', 'aluminium-windows', "Before you choose aluminium windows, don't just ask the price", 'قبل ما تختار شبابيك الألمنيوم متسألش على السعر بس'),
  clientVideo('mass-building', 'shower-enclosure', 'A framed or a frameless shower?', 'شاور Framed ولا Frameless؟'),
];

const MASS_BUILDING: Profile = {
  id: 'mass-building',
  name: text('Mass Building', 'Mass Building'),
  field: text('Façades, aluminium & glass', 'واجهات وألومنيوم وزجاج'),
  about: text(
    'Façades, aluminium and glass for buildings, among them projects in the New Administrative Capital. We run its pages: designs that show its finished projects, and videos that explain what to check before choosing windows, glass, handrails or a shower.',
    'Mass Building للواجهات والألومنيوم والزجاج، ومن مشاريعها مباني في العاصمة الإدارية الجديدة. إحنا بنشغّل صفحاتها: تصميمات بتعرض مشاريعها، وفيديوهات بتشرح تراجع إيه قبل ما تختار الشبابيك أو الزجاج أو الدرابزين أو الشاور.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/mass-building/photo.webp',
  designs: designsOf('mass-building', 6),
  videos: MASS_BUILDING_VIDEOS,
  stats: STATS,
  story: STORY,
};

/** STEPS nursery: files in /public/work/steps. */
const STEPS_VIDEOS: readonly Video[] = [
  clientVideo('steps', 'front-gate-tour', 'A tour of the nursery, from the front gate in', 'جولة في الحضانة من أول البوابة'),
  clientVideo('steps', 'little-world', 'A little world, a big experience', 'عالم صغير وتجربة كبيرة'),
  clientVideo('steps', 'made-with-care', 'Everything here was designed with care', 'كل حاجة هنا متصممة بعناية'),
  clientVideo('steps', 'learning-by-trying', 'Learning by trying, with friends', 'بيتعلموا بالتجربة ومع أصحابهم'),
  clientVideo('steps', 'from-arrival', 'Your child with us, from the moment they arrive', 'طفلك معانا من لحظة ما يوصل'),
];

const STEPS: Profile = {
  id: 'steps',
  name: text('STEPS', 'STEPS'),
  field: text('Nursery', 'حضانة'),
  about: text(
    'STEPS, a nursery: "Little Minds. Bright Futures." We run its pages: designs for its activities and days, and videos that take parents round the nursery and through a child’s day in it.',
    'STEPS حضانة شعارها "Little Minds. Bright Futures". إحنا بنشغّل صفحاتها: تصميمات لأنشطتها وأيامها، وفيديوهات بتاخد الأهالي جولة جوه الحضانة وفي يوم الطفل فيها.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/steps/photo.webp',
  designs: designsOf('steps', 5),
  videos: STEPS_VIDEOS,
  stats: STATS,
  story: STORY,
};

/** HAGGAG Design Studio (also in branding): files in /public/work/hagag. The videos don't name the designer, so neither do we. */
const HAGGAG_VIDEOS: readonly Video[] = [
  clientVideo('hagag', 'aida-in-russia', 'A story from Aida in Russia', 'حكاية من أوبرا عايدة في روسيا'),
  clientVideo('hagag', 'designer-to-director', 'Can a set designer become a director?', 'هل ممكن مصمم الديكور يبقى مخرج؟'),
  clientVideo('hagag', 'beyond-the-opera', 'Shows beyond the Opera House stage', 'عروض خارج خشبة الأوبرا'),
  clientVideo('hagag', 'july-23-set', 'The set for the 23 July Revolution celebration', 'ديكور حفلة ثورة 23 يوليو'),
  clientVideo('hagag', 'aida-99', 'Aida 99', 'أوبرا عايدة 99'),
];

const HAGGAG_PROFILE: Profile = {
  id: 'haggag-design-studio',
  name: text('HAGGAG Design Studio', 'HAGGAG Design Studio'),
  field: text('Stage & set design', 'تصميم الديكور المسرحي'),
  about: text(
    'A stage and set design studio: sets for operas, concerts and celebrations, from the Opera House stage to the Pyramids. We run its pages: designs that show its stages, and videos in which the studio’s designer tells the stories behind them.',
    'استوديو تصميم ديكور مسرحي: ديكورات أوبرا وحفلات واحتفالات، من خشبة دار الأوبرا لحد الأهرامات. إحنا بنشغّل صفحاته: تصميمات بتعرض مسارحه، وفيديوهات بيحكي فيها مصمم الاستوديو حكايات أعماله.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/hagag/photo.webp',
  designs: designsOf('hagag', 5),
  videos: HAGGAG_VIDEOS,
  stats: STATS,
  story: STORY,
};

/** Nahla Salah: files in /public/work/nahla-salah. Her title is as her lower third gives it; the photo is cut to 4:5 from her square one. */
const NAHLA_VIDEOS: readonly Video[] = [
  clientVideo('nahla-salah', 'behind-the-troublemaker', "The troublemaker in class isn't a nuisance", 'الطالب المشاغب مش مصدر إزعاج'),
  clientVideo('nahla-salah', 'more-than-the-lesson', "Explaining the lesson isn't enough", 'شرح الدرس لوحده مش كفاية'),
  clientVideo('nahla-salah', 'polite-or-afraid', 'A polite child, or a frightened one?', 'طفل مؤدب ولا طفل خايف؟'),
  clientVideo('nahla-salah', 'build-not-break', 'Breaking a child’s personality instead of building it', 'بتكسر شخصيته بدل ما تبنيها'),
  clientVideo('nahla-salah', 'after-the-school-year', "A bond that doesn't end with the school year", 'علاقة مش بتنتهي بانتهاء السنة الدراسية'),
];

const NAHLA_SALAH: Profile = {
  id: 'nahla-salah',
  name: text('Nahla Salah', 'نهلة صلاح'),
  field: text('Maths teacher & educational trainer', 'معلمة رياضيات ومدربة تربوية'),
  about: text(
    'Nahla Salah, a maths teacher and educational trainer: what lies behind a child’s behaviour, and how teachers and parents can deal with it. We run her pages: designs that step into a child’s world, and videos in which she explains how to understand a child, not only teach one.',
    'نهلة صلاح، معلمة رياضيات ومدربة تربوية: إيه اللي ورا سلوك الطفل، وإزاي المعلم وولي الأمر يتعاملوا معاه. إحنا بنشغّل صفحاتها: تصميمات بتدخل بيك عالم الطفل، وفيديوهات بتشرح فيها إزاي تفهم الطفل مش بس تعلّمه.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/nahla-salah/photo.webp',
  designs: designsOf('nahla-salah', 5),
  videos: NAHLA_VIDEOS,
  stats: STATS,
  story: STORY,
};

/** Visionary AI Solutions: files in /public/work/visionary-ai-solutions. The videos don't name their presenter, so neither do we. */
const VISIONARY_VIDEOS: readonly Video[] = [
  clientVideo('visionary-ai-solutions', 'formulas-and-problems', 'A whole subject of laws and hard equations', 'مادة كاملة قوانين ومعادلات صعبة'),
  clientVideo('visionary-ai-solutions', 'you-or-the-explanation', 'Is the problem you, or the explanation?', 'المشكلة فيك ولا في الشرح؟'),
  clientVideo('visionary-ai-solutions', 'acid-strength', 'A quick fact: the strength of an acid', 'معلومة ع الماشي: قوة الحمض'),
  clientVideo('visionary-ai-solutions', 'kirchhoffs-law', "Kirchhoff's law: learnt by heart, or seen?", 'قانون كيرشوف: حافظه صم ولا شايفه؟'),
  clientVideo('visionary-ai-solutions', 'wave-or-particle', 'Light: a wave or a particle?', 'الضوء: موجة ولا جسيم؟'),
];

const VISIONARY: Profile = {
  id: 'visionary-ai-solutions',
  name: text('Visionary AI Solutions', 'Visionary AI Solutions'),
  field: text('Physics & chemistry learning', 'تعليم الفيزياء والكيمياء'),
  about: text(
    'Visionary AI Solutions teaches physics and chemistry to be understood, not learnt by heart. We run its pages: designs that ask the questions every student has, and videos that explain a law or an equation with animations, so it is seen rather than memorised.',
    'Visionary AI Solutions بتعلّم الفيزياء والكيمياء بالفهم مش بالحفظ. إحنا بنشغّل صفحاتها: تصميمات بتسأل الأسئلة اللي في دماغ كل طالب، وفيديوهات بتشرح القانون أو المعادلة برسوم متحركة، علشان تشوفه بعينك مش تحفظه وبس.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/visionary-ai-solutions/photo.webp',
  designs: designsOf('visionary-ai-solutions', 5),
  videos: VISIONARY_VIDEOS,
  stats: STATS,
  story: STORY,
};

/**
 * Dermiva: files in /public/work/dermiva. Its CEO is named as her lower third gives it. The photo is the profile photo
 * it sent, cut to 4:5. d6 came at only 511 px and is upscaled 4x with Real-ESRGAN. d3 is landscape, on a blurred 4:5
 * copy of itself.
 */
const DERMIVA_VIDEOS: readonly Video[] = [
  clientVideo('dermiva', 'frizz-question', "A mother asks about her daughter's frizzy hair", 'أم بتشتكي من هيشان شعر بنتها'),
  clientVideo('dermiva', 'five-hair-mistakes', 'Five mistakes that may be damaging your hair', '5 أخطاء ممكن تكون بتتلف شعرك'),
  clientVideo('dermiva', 'treatment-visit', 'From the treatment to the after-care kit', 'من الـ Treatment لحد الـ After Care Kit'),
  clientVideo('dermiva', 'curly-hair', 'A curly-hair treatment at Dermiva', 'Treatment للشعر الكيرلي في Dermiva'),
  clientVideo('dermiva', 'hair-set', "What's in Dermiva's hair set?", 'إيه الـ Hair Set الموجودة في Dermiva؟'),
];

const DERMIVA: Profile = {
  id: 'dermiva',
  name: text('Dermiva', 'Dermiva'),
  field: text('Hair care', 'العناية بالشعر'),
  about: text(
    'Dermiva, hair care "inspired by nature, proven by science": hair treatments, and its own range of products. We run its pages: designs about the scalp, the hair and the skin, and videos in which its CEO, Jihan Diab, explains frizz and the habits that damage hair, and that follow its treatments and its hair set.',
    'Dermiva للعناية بالشعر، شعارها "Inspired by nature, proven by science": جلسات Treatment للشعر ومنتجات باسمها. إحنا بنشغّل صفحاتها: تصميمات عن فروة الراس والشعر والبشرة، وفيديوهات بتشرح فيها مديرتها التنفيذية جيهان دياب هيشان الشعر والعادات اللي بتتلفه، وفيديوهات بتتابع جلساتها والـ Hair Set بتاعتها.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/dermiva/photo.webp',
  designs: designsOf('dermiva', 7),
  videos: DERMIVA_VIDEOS,
  stats: STATS,
  story: STORY,
};

/** Green Box: files in /public/work/green-box. The videos don't name their presenters, so neither do we. */
const GREEN_BOX_VIDEOS: readonly Video[] = [
  clientVideo('green-box', 'fastest-isnt-enough', "The fastest delivery isn't what matters most", 'أسرع توصيل مش أهم حاجة'),
  clientVideo('green-box', 'we-pick-it', 'We pick it like you would', 'بنختارها زي ما إنت بتختارها'),
  clientVideo('green-box', 'not-just-vegetables', 'Not just any vegetables', 'مش مجرد خضار وخلاص'),
  clientVideo('green-box', 'order-journey', "An order's journey: picked, checked, checked again", 'رحلة الأوردر: بنختار وبنراجع وبنراجع تاني'),
  clientVideo('green-box', 'why-order-online', 'Why order vegetables online?', 'إيه اللي يخليني أطلب الخضار أونلاين؟'),
];

const GREEN_BOX: Profile = {
  id: 'green-box',
  name: text('Green Box', 'Green Box'),
  field: text('Fresh produce delivery', 'توصيل الخضار والفاكهة'),
  about: text(
    'Green Box, "your daily dose of freshness": vegetables and fruit ordered online and delivered to the door. We run its pages: designs for its offers and its box of the week, and videos that show how each order is picked and checked before it leaves.',
    'Green Box، "Your daily dose of freshness": خضار وفاكهة بتطلبها أونلاين وتوصلك لحد باب البيت. إحنا بنشغّل صفحاتها: تصميمات لعروضها وبوكس الأسبوع، وفيديوهات بتورّي إزاي كل أوردر بيتختار ويتراجع قبل ما يخرج.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/green-box/photo.webp',
  designs: designsOf('green-box', 5),
  videos: GREEN_BOX_VIDEOS,
  stats: STATS,
  story: STORY,
};

/** Seleto: files in /public/work/seleto. The videos don't name their presenter, so neither do we; the photo is the top of its 9:16 one. */
const SELETO_VIDEOS: readonly Video[] = [
  clientVideo('seleto', 'four-perfumes', 'Four perfumes you should own', '4 برفانات لازم يبقوا عندك'),
  clientVideo('seleto', 'wrong-way', 'Wearing perfume the wrong way without noticing', 'بتستخدم البرفيوم بطريقة غلط من غير ما تاخد بالك'),
  clientVideo('seleto', 'where-to-spray', 'Where you spray it makes all the difference', 'أماكن رش البرفيوم بتفرق جدًا'),
  clientVideo('seleto', 'best-sellers', "Can't choose a perfume?", 'محتار تختار البرفيوم؟'),
  clientVideo('seleto', 'christmas-bundles', 'A different Christmas', 'الكريسماس مختلف'),
];

const SELETO: Profile = {
  id: 'seleto',
  name: text('Seleto', 'Seleto'),
  field: text('Perfumes', 'العطور'),
  about: text(
    'Seleto, a perfume shop: "Scents tell your story." We run its pages: designs on choosing a scent, for a first impression, for your age or as a gift, and videos that help you pick a perfume, wear it right and give it.',
    'Seleto محل عطور شعاره "Scents tell your story". إحنا بنشغّل صفحاته: تصميمات عن اختيار العطر، لأول انطباع أو على حسب سنك أو كهدية، وفيديوهات بتساعدك تختار البرفيوم وتستخدمه صح وتهاديه.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/seleto/photo.webp',
  designs: designsOf('seleto', 5),
  videos: SELETO_VIDEOS,
  stats: STATS,
  story: STORY,
};

/** SunTek paint protection film, installed by Ultra Protech: files in /public/work/suntek. Videos only: no designs yet. The photo is the end card of its videos. */
const SUNTEK_VIDEOS: readonly Video[] = [
  clientVideo('suntek', 'bmw-film', 'A BMW gets its protective film', 'عربية BMW بتاخد فيلم الحماية'),
  clientVideo('suntek', 'white-mercedes-cla', 'A white Mercedes CLA, under clear film', 'مرسيدس CLA بيضا تحت فيلم شفاف'),
  clientVideo('suntek', 'black-mercedes-gle', 'Polish first, then film: a black Mercedes GLE', 'تلميع الأول وبعدين الفيلم: مرسيدس GLE سودا'),
  clientVideo('suntek', 'black-suv', 'Film on a black SUV, edge by edge', 'فيلم الحماية على SUV سودا، حرف حرف'),
  clientVideo('suntek', 'dark-grey-car', 'Smoothing the film on a dark grey car', 'فرد الفيلم على عربية رمادي غامق'),
  clientVideo('suntek', 'lynk-and-co', 'A Lynk & Co, protected', 'Lynk & Co بفيلم الحماية'),
  clientVideo('suntek', 'dark-mercedes', 'A dark Mercedes, from the neon sign to the finish', 'مرسيدس غامقة من اللوجو النيون لحد اللمسة الأخيرة'),
];

const SUNTEK: Profile = {
  id: 'suntek',
  name: text('SunTek', 'SunTek'),
  field: text('Paint protection film · Ultra Protech', 'أفلام حماية دهان العربيات · Ultra Protech'),
  about: text(
    'SunTek paint protection film, laid by Ultra Protech, a premium installer. We run its pages: videos from the workshop floor, where each car is polished, wrapped in clear film edge by edge and rolled out as new.',
    'أفلام SunTek لحماية دهان العربيات، بيركّبها Ultra Protech، مركّب بريميوم. إحنا بنشغّل صفحاته: فيديوهات من أرضية الورشة، كل عربية بتتلمّع وتتغلّف بفيلم شفاف حرف حرف وتخرج كأنها جديدة.',
  ),
  platforms: ['instagram', 'facebook', 'tiktok'],
  photo: '/work/suntek/photo.webp',
  designs: [],
  videos: SUNTEK_VIDEOS,
  stats: STATS,
  story: STORY,
};

export const PROFILES: Record<Category, readonly Profile[]> = {
  medical: [BIALY, HETTA, MOKADEM, AYMAN, SAMY, B_ACTIVE, GAMAL, SAMEH, JOINT, OSTEO, EL_NAHAR, BORHAMY, HAMDY, MENSHAWY, ABDELSATTAR, WHITE_DENTAL, LYMONA, ALFAWZY, OPERATION_SMILE, MAHMOUD_HASSAN, HADEER, MANAR, NANCY, ENGY],
  others: [MASS_BUILDING, STEPS, HAGGAG_PROFILE, NAHLA_SALAH, VISIONARY, DERMIVA, GREEN_BOX, SELETO, SUNTEK],
};

/**
 * Ladyqueen Dermatological Laboratory's products, presented by Dr. Amira Al-Naggar (consultant dermatologist, as the
 * videos introduce her). Only in media production. Files in /public/work/ladyqueen, made from /public/videos/1-3.mp4.
 */
const LADYQUEEN_VIDEOS: readonly Video[] = [
  clientVideo('ladyqueen', 'pigmentation', "Pigmentation: Ladyqueen's whitening foaming cleanser", 'التصبغات: غسول ليدي كوين الرغوي المفتّح'),
  clientVideo('ladyqueen', 'under-eye', 'Puffiness and fine lines under the eyes: Revive Eye Cream', 'انتفاخات وخطوط تحت العين: كريم Revive للعين'),
  clientVideo('ladyqueen', 'moisturiser', 'Does every skin type need a moisturiser?', 'هل كل أنواع البشرة بتحتاج مرطب؟'),
];

/** One of a profile's videos, by id (a wrong id fails the build rather than leaving a gap). */
const pick = (list: readonly Video[], id: string): Video => {
  const video = list.find((v) => v.id === id);
  if (!video) throw new Error(`No video "${id}"`);
  return video;
};

export const VIDEOS: Record<Category, readonly Video[]> = {
  // 50 videos, two from nearly every medical client (one from Mahmoud Hassan, three from Ladyqueen). Ordered so that no
  // two in a row share a doctor, a specialty or a look (a woman after a man, a dark set after a light one), and one doctor's
  // videos are at least ten places apart.
  medical: [
    pick(LADYQUEEN_VIDEOS, 'pigmentation'),
    pick(ABDELSATTAR_VIDEOS, 'chatbot-hand-pain'),
    pick(BIALY_VIDEOS, 'kids-dentistry'),
    pick(MOKADEM_VIDEOS, 'pain-and-tension'),
    pick(OPERATION_SMILE_VIDEOS, 'hidden-cleft-palate'),
    pick(AYMAN_VIDEOS, 'posture-pain'),
    pick(JOINT_VIDEOS, 'knee-clicking'),
    pick(B_ACTIVE_VIDEOS, 'let-them-try'),
    pick(ALFAWZY_VIDEOS, 'podcast-conversation'),
    pick(GAMAL_VIDEOS, 'coronary-surgery-or-stents'),
    pick(MANAR_VIDEOS, 'blood-group-rh'),
    pick(HETTA_VIDEOS, 'fibroids-interventional'),
    pick(LADYQUEEN_VIDEOS, 'under-eye'),
    pick(ABDELSATTAR_VIDEOS, 'carpal-tunnel'),
    pick(BIALY_VIDEOS, 'custom-abutment'),
    pick(LYMONA_VIDEOS, 'early-detection'),
    pick(ENGY_VIDEOS, 'who-should-not'),
    pick(HAMDY_VIDEOS, 'disc-without-surgery'),
    pick(MENSHAWY_VIDEOS, 'spinal-injury-bladder'),
    pick(NAHAR_VIDEOS, 'weight-loss-injections'),
    pick(HADEER_VIDEOS, 'diaphragmatic-hernia'),
    pick(SAMEH_VIDEOS, 'sciatica'),
    pick(WHITE_DENTAL_VIDEOS, 'veneers-smile-design'),
    pick(MOKADEM_VIDEOS, 'tennis-elbow'),
    pick(SAMY_VIDEOS, 'patient-story'),
    pick(GAMAL_VIDEOS, 'keyhole-valve-repair'),
    pick(NANCY_VIDEOS, 'low-tsh'),
    pick(AYMAN_VIDEOS, 'tumors-podcast'),
    pick(ALFAWZY_VIDEOS, 'smile-design-trade-off'),
    pick(BORHAMY_VIDEOS, 'rhinoplasty-operation'),
    pick(HAMDY_VIDEOS, 'spinal-canal-stenosis'),
    pick(MENSHAWY_VIDEOS, 'varicocele'),
    pick(HETTA_VIDEOS, 'in-the-cath-lab'),
    pick(HADEER_VIDEOS, 'breastfeeding-not-enough'),
    pick(OSTEO_VIDEOS, 'sacroiliac-joint'),
    pick(ENGY_VIDEOS, 'after-filler'),
    pick(OPERATION_SMILE_VIDEOS, 'operation-not-enough'),
    pick(SAMEH_VIDEOS, 'headache-and-sight'),
    pick(NAHAR_VIDEOS, 'after-gastric-sleeve'),
    pick(JOINT_VIDEOS, 'robotic-knee-replacement'),
    pick(LYMONA_VIDEOS, 'breast-tumour-surgery-first'),
    pick(BORHAMY_VIDEOS, 'eyelid-lift'),
    pick(LADYQUEEN_VIDEOS, 'moisturiser'),
    pick(SAMY_VIDEOS, 'meet-the-doctor'),
    pick(WHITE_DENTAL_VIDEOS, 'smile-makeover-visit'),
    pick(OSTEO_VIDEOS, 'iliacus-release'),
    pick(MANAR_VIDEOS, 'boy-or-girl'),
    pick(MAHMOUD_VIDEOS, 'early-detection-screening'),
    pick(NANCY_VIDEOS, 'glucose-monitoring'),
    pick(B_ACTIVE_VIDEOS, 'leg-shaking'),
  ],
  // 25 videos from the nine other clients (Suntek 4; Mass Building, STEPS, HAGGAG, Dermiva, Green Box 3; Nahla Salah,
  // Visionary, Seleto 2), ordered the same way: no client twice in a row, and none looking like the one before.
  others: [
    pick(SUNTEK_VIDEOS, 'bmw-film'),
    pick(MASS_BUILDING_VIDEOS, 'shower-enclosure'),
    pick(SELETO_VIDEOS, 'four-perfumes'),
    pick(DERMIVA_VIDEOS, 'hair-set'),
    pick(HAGGAG_VIDEOS, 'designer-to-director'),
    pick(STEPS_VIDEOS, 'front-gate-tour'),
    pick(VISIONARY_VIDEOS, 'kirchhoffs-law'),
    pick(SUNTEK_VIDEOS, 'white-mercedes-cla'),
    pick(GREEN_BOX_VIDEOS, 'we-pick-it'),
    pick(SELETO_VIDEOS, 'where-to-spray'),
    pick(NAHLA_VIDEOS, 'polite-or-afraid'),
    pick(HAGGAG_VIDEOS, 'beyond-the-opera'),
    pick(DERMIVA_VIDEOS, 'curly-hair'),
    pick(VISIONARY_VIDEOS, 'you-or-the-explanation'),
    pick(SUNTEK_VIDEOS, 'lynk-and-co'),
    pick(GREEN_BOX_VIDEOS, 'not-just-vegetables'),
    pick(STEPS_VIDEOS, 'little-world'),
    pick(MASS_BUILDING_VIDEOS, 'window-size'),
    pick(NAHLA_VIDEOS, 'behind-the-troublemaker'),
    pick(HAGGAG_VIDEOS, 'aida-99'),
    pick(DERMIVA_VIDEOS, 'five-hair-mistakes'),
    pick(SUNTEK_VIDEOS, 'dark-mercedes'),
    pick(GREEN_BOX_VIDEOS, 'why-order-online'),
    pick(STEPS_VIDEOS, 'learning-by-trying'),
    pick(MASS_BUILDING_VIDEOS, 'aluminium-windows'),
  ],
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
