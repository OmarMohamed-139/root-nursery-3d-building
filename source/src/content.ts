// Every word on the page, in Arabic and English.
export type Lang = 'ar' | 'en';
export type Text = Record<Lang, string>;
export type View = 'exterior' | 'ground' | 'upper';
export const BOOK_URL = 'https://omarmohamed-139.github.io/Root-Nursery-/contact.html';

export interface Control { id: string; label: Text; icon: string }
export interface Room { id: string; view: View; name: Text; about: Text; controls: Control[]; accent: string }

const screen: Control = { id: 'screen', label: { ar: 'تشغيل الشاشة', en: 'Screen on' }, icon: 'screen' };
const blinds: Control = { id: 'blinds', label: { ar: 'إنزال الستائر', en: 'Blinds down' }, icon: 'blinds' };
const lights: Control = { id: 'lights', label: { ar: 'إضاءة الغرفة', en: 'Room lights' }, icon: 'lamp' };
const door: Control = { id: 'door', label: { ar: 'فتح الباب', en: 'Open the door' }, icon: 'door' };
const RED = '#a92f40', GREEN = '#1b6a58', BLUE = '#2e5a8c';

export const ROOMS: Room[] = [
  { id: 'reception', view: 'ground', accent: BLUE, name: { ar: 'الاستقبال', en: 'Reception' }, about: { ar: 'هنا يبدأ اليوم. نستقبل الأطفال وأهاليهم، ونجيب عن الأسئلة، ومن أراد الانتظار فله ركن هادئ وكتب للصغار.', en: 'The day starts here. We greet children and parents, answer questions, and there is a quiet corner with picture books for anyone waiting.' }, controls: [{ ...screen, label: { ar: 'شاشة الترحيب', en: 'Welcome screen' } }, lights] },
  { id: 'office', view: 'ground', accent: RED, name: { ar: 'مكتب الإدارة', en: "Director's office" }, about: { ar: 'مكان الحديث مع الأهل عن التسجيل وعن كل ما يخص يوم الطفل، بهدوء ودون استعجال.', en: 'Where parents sit down to talk about joining, and about anything in their child’s day, calmly and without a rush.' }, controls: [blinds, { ...screen, id: 'pc', label: { ar: 'تشغيل الحاسوب', en: 'Computer on' } }] },
  { id: 'class1', view: 'ground', accent: GREEN, name: { ar: 'الصف 1', en: 'Classroom 1' }, about: { ar: 'حروف وأرقام وأيام الأسبوع. يجلس الأطفال في مجموعات صغيرة، ولكل طفل مكان لحقيبته.', en: 'Letters, numbers and the days of the week. Children sit in small groups, and every child has a hook for their bag.' }, controls: [screen, blinds] },
  { id: 'bath0', view: 'ground', accent: BLUE, name: { ar: 'دورات المياه', en: 'Bathrooms' }, about: { ar: 'مغاسل ومرايا على ارتفاع الأطفال. نتعلم هنا غسل اليدين قبل الطعام وبعد اللعب.', en: 'Sinks and mirrors at a child’s height. This is where we learn to wash hands before food and after play.' }, controls: [door, lights] },
  { id: 'foyer', view: 'ground', accent: GREEN, name: { ar: 'باب الساحة', en: 'Yard door' }, about: { ar: 'نلبس القبعات والأحذية المناسبة، ونأخذ الكرات، ثم نخرج معاً إلى الساحة.', en: 'Hats on, boots on, balls in hand, and then everyone goes out to the yard together.' }, controls: [door, lights] },
  { id: 'yard', view: 'exterior', accent: GREEN, name: { ar: 'ساحة اللعب', en: 'Play yard' }, about: { ar: 'عشب صناعي، وزحليقة زرقاء، وأراجيح، وطاولات للرسم وتناول الوجبة الخفيفة في الهواء.', en: 'Artificial grass, a blue slide, swings, and tables for drawing or a snack in the fresh air.' }, controls: [{ id: 'swings', label: { ar: 'تحريك الأراجيح', en: 'Swings moving' }, icon: 'swing' }, { id: 'evening', label: { ar: 'إضاءة المساء', en: 'Evening light' }, icon: 'moon' }] },
  { id: 'class2', view: 'upper', accent: RED, name: { ar: 'الصف 2', en: 'Classroom 2' }, about: { ar: 'أشكال وعدّ ورسم حول طاولات دائرية، ثم قصة على السجادة في ركن القراءة.', en: 'Shapes, counting and painting around circular tables, then a story on the rug in the reading corner.' }, controls: [screen, blinds] },
  { id: 'lab', view: 'upper', accent: BLUE, name: { ar: 'مختبر الحاسوب', en: 'Computer lab' }, about: { ar: 'صفّان من المكاتب بارتفاع يناسب الأطفال. نتعلم استخدام الفأرة ولوحة المفاتيح بالرسم واللعب.', en: 'Two rows of desks at a child’s height. We learn the mouse and keyboard by drawing and playing.' }, controls: [{ id: 'pcs', label: { ar: 'تشغيل الأجهزة', en: 'Computers on' }, icon: 'pc' }, { ...screen, label: { ar: 'شاشة المعلمة', en: 'Teacher screen' } }, blinds] },
  { id: 'staff', view: 'upper', accent: GREEN, name: { ar: 'غرفة المعلمين', en: 'Staff room' }, about: { ar: 'طاولة مشتركة للتحضير، وخزائن، ورفوف للوسائل التعليمية، وركن للشاي بين الحصص.', en: 'A shared table for planning, lockers, shelves of teaching materials, and a tea corner between lessons.' }, controls: [blinds, lights] },
  { id: 'bath1', view: 'upper', accent: BLUE, name: { ar: 'دورات المياه العلوية', en: 'Upper bathrooms' }, about: { ar: 'نفس الترتيب في الطابق العلوي، قريبة من الصف 2 حتى لا يبتعد الأطفال.', en: 'The same layout upstairs, close to Classroom 2 so children never have far to go.' }, controls: [door, lights] },
];

export const DAY: { time: string; what: Text; room: string }[] = [
  { time: '07:30', what: { ar: 'استقبال ولعب حر', en: 'Welcome and free play' }, room: 'reception' },
  { time: '08:30', what: { ar: 'حلقة الصباح والحروف', en: 'Morning circle and letters' }, room: 'class1' },
  { time: '09:30', what: { ar: 'غسل اليدين ووجبة خفيفة', en: 'Wash hands and snack' }, room: 'bath0' },
  { time: '10:00', what: { ar: 'لعب في الساحة', en: 'Outdoor play' }, room: 'yard' },
  { time: '11:00', what: { ar: 'رسم وعدّ', en: 'Painting and counting' }, room: 'class2' },
  { time: '12:00', what: { ar: 'نشاط الحاسوب', en: 'Computer time' }, room: 'lab' },
  { time: '13:00', what: { ar: 'العودة إلى البيت', en: 'Home time' }, room: 'reception' },
];

export const T = {
  title: { ar: 'حضانة Roots | جولة ثلاثية الأبعاد', en: 'Roots Nursery | 3D tour' },
  brand: { ar: 'حضانة Roots', en: 'Roots Nursery' },
  exterior: { ar: 'المبنى', en: 'Building' }, ground: { ar: 'الأرضي', en: 'Ground' }, upper: { ar: 'العلوي', en: 'Upper' },
  floors: { ar: 'اختيار الطابق', en: 'Choose a floor' }, rooms: { ar: 'الغرف', en: 'Rooms' },
  prev: { ar: 'الغرفة السابقة', en: 'Previous room' }, next: { ar: 'الغرفة التالية', en: 'Next room' },
  zoomIn: { ar: 'تكبير', en: 'Zoom in' }, zoomOut: { ar: 'تصغير', en: 'Zoom out' }, home: { ar: 'العودة إلى المبنى كاملاً', en: 'Back to the whole building' },
  book: { ar: 'احجز زيارة', en: 'Book a visit' }, day: { ar: 'يوم في الحضانة', en: 'A typical day' }, sample: { ar: 'نموذج', en: 'Sample' }, dayOpen: { ar: 'عرض برنامج اليوم', en: 'Show the day timeline' }, close: { ar: 'إغلاق', en: 'Close' },
  toEvening: { ar: 'إضاءة المساء', en: 'Evening light' }, lang: { ar: 'English', en: 'العربية' }, langLabel: { ar: 'Switch to English', en: 'التبديل إلى العربية' },
  loading: { ar: 'نجهّز الحضانة', en: 'Getting the nursery ready' }, hint: { ar: 'اسحب للدوران، واضغط على غرفة لتدخلها', en: 'Drag to look around, tap a room to go in' },
  canvas: { ar: 'نموذج ثلاثي الأبعاد لحضانة Roots. الأسهم للدوران، وعلامتا + و - للتكبير والتصغير.', en: '3D model of Roots Nursery. Arrow keys turn the view, plus and minus zoom.' },
  noglTitle: { ar: 'الجولة تحتاج إلى متصفح يدعم العرض ثلاثي الأبعاد', en: 'This tour needs a browser with 3D graphics' },
  nogl: { ar: 'يبدو أن العرض ثلاثي الأبعاد متوقف على هذا الجهاز. جرّب متصفحاً آخر أو جهازاً أحدث، أو زرنا وشاهد المكان بنفسك.', en: 'It looks like 3D graphics are turned off on this device. Try another browser or a newer device, or come and see the place yourself.' },
  lost: { ar: 'توقف العرض ثلاثي الأبعاد مؤقتاً. نعيد تشغيله الآن.', en: 'The 3D view paused. Restarting it now.' },
  skip: { ar: 'انتقل إلى قائمة الغرف', en: 'Skip to the room list' },
} satisfies Record<string, Text>;
export const CREDIT = 'Eng Omar Mohamed Ezzat';
