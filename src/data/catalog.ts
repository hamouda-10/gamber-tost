export const STORY_ASSETS = {
  clipA:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261212_185835_f1253cbc-996a-490c-905d-677c6da14425.mp4',
  clipB:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261212_185836_305ff7ff-0eaa-40a9-8ebd-80013923a8f3.mp4',
  clipC:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261212_185838_789c527a-dfa7-4c0e-b4c7-0dfcd9f9d5cc.mp4',
  startStill:
    'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261212_185633_233ef90f-8e7e-4053-b048-5912caa9ab42.png&w=1920&q=85',
  lineupPlate:
    'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261212_185641_f515eecd-aa12-4321-bd19-745355e006db.png&w=1920&q=85',
  mp4boxUrl: 'https://unpkg.com/mp4box@0.5.2/dist/mp4box.all.min.js',
} as const;

export type ProductCategory = 'burgers' | 'sides' | 'drinks';

export interface ProductSizeOption {
  id: string;
  label: string;
  deltaEgp: number;
}

export interface ProductAddonOption {
  id: string;
  label: string;
  priceEgp: number;
}

export interface MenuProduct {
  id: string;
  plinthKey?: 'classic' | 'bacon' | 'truffle' | 'chicken' | 'fire' | 'garden';
  category: ProductCategory;
  categoryLabel: string;
  name: string;
  subtitle: string;
  description: string;
  priceEgp: number;
  calories: string;
  prepMinutes: number;
  featuredNote?: string;
  image?: string;
  imageClassName?: string;
  isSauceBoxSvg?: boolean;
  sizes: ProductSizeOption[];
  addons: ProductAddonOption[];
}

export interface CartItem {
  cartItemId: string;
  productId: string;
  name: string;
  image?: string;
  imageClassName?: string;
  isSauceBoxSvg?: boolean;
  sizeId: string;
  sizeLabel: string;
  addonIds: string[];
  addonLabels: string[];
  unitPriceEgp: number;
  quantity: number;
  notes?: string;
}

export type EgyptianPaymentMethod =
  | 'cod'
  | 'vodafone_cash'
  | 'instapay'
  | 'card_meeza'
  | 'valu';

export interface SavedOrder {
  orderNumber: string;
  createdAt: string;
  status: 'preparing' | 'on_the_way' | 'delivered';
  customerName: string;
  phone: string;
  area: string;
  address: string;
  paymentMethod: EgyptianPaymentMethod;
  paymentLabel: string;
  subtotalEgp: number;
  deliveryEgp: number;
  discountEgp: number;
  totalEgp: number;
  items: CartItem[];
}

const BURGER_SIZES: ProductSizeOption[] = [
  { id: 'double', label: 'دبل سماش قياسي (١٨٠ جم)', deltaEgp: 0 },
  { id: 'triple', label: 'تريبل سماش (٢٧٠ جم)', deltaEgp: 85 },
  { id: 'combo', label: 'وجبة كومبو (مع بطاطس ومشروب)', deltaEgp: 115 },
];

const BURGER_ADDONS: ProductAddonOption[] = [
  { id: 'cheddar_pour', label: 'صبّ صوص الشيدر الدافئ', priceEgp: 45 },
  { id: 'beef_bacon', label: 'بيكون بقري مدخّن مقرمش', priceEgp: 55 },
  { id: 'truffle_mayo', label: 'مايونيز الكمأة السوداء', priceEgp: 35 },
  { id: 'jalapeno', label: 'فلفل هالابينو طازج', priceEgp: 20 },
  { id: 'extra_pickles', label: 'مخلل مقرمش إضافي', priceEgp: 15 },
];

const SIDE_SIZES: ProductSizeOption[] = [
  { id: 'regular', label: 'حجم قياسي', deltaEgp: 0 },
  { id: 'share', label: 'حجم عائلي للمشاركة', deltaEgp: 65 },
];

const SIDE_ADDONS: ProductAddonOption[] = [
  { id: 'cheddar_dip', label: 'علبة صوص شيدر ساخن', priceEgp: 35 },
  { id: 'house_dip', label: 'علبة صوص الدار', priceEgp: 25 },
  { id: 'truffle_dip', label: 'مايونيز الترافل', priceEgp: 35 },
];

const DRINK_SIZES: ProductSizeOption[] = [
  { id: 'regular', label: 'حجم قياسي (٣٥٠ مل)', deltaEgp: 0 },
  { id: 'large', label: 'حجم كبير (٥٠٠ مل)', deltaEgp: 30 },
];

export const MENU_PRODUCTS: MenuProduct[] = [
  {
    id: 'truffle-smash',
    plinthKey: 'truffle',
    category: 'burgers',
    categoryLabel: 'برجر سماش',
    name: 'ترافل تشيدر بور',
    subtitle: 'نجم القصة · صبّة الشيدر الدافئ',
    description:
      'شريحتا لحم أنجوس مكبوستين على الصاج الساخن، فطر بري محمّص بالزعتر، مايونيز الكمأة السوداء، وصبّة غنية من صوص الشيدر البرتقالي السائل فوق خبز البريوش المحمّص.',
    priceEgp: 335,
    calories: '٨٦٠ سعرة',
    prepMinutes: 14,
    featuredNote: 'الأكثر طلباً',
    image: '/src/assets/images/product_truffle_smash_1797158362964.jpg',
    sizes: BURGER_SIZES,
    addons: BURGER_ADDONS,
  },
  {
    id: 'classic-smash',
    plinthKey: 'classic',
    category: 'burgers',
    categoryLabel: 'برجر سماش',
    name: 'كلاسيك سماش',
    subtitle: 'الوصفة الأصلية · متوازن ومقرمش',
    description:
      'دبل سماش بحواف مقرمشة، طبقتان من جبن الشيدر المعتّق، مخلل خيار مموّج، بصل أحمر رقيق، خس طازج، وصوص الدار المميّز داخل خبز بريوش بالزبدة.',
    priceEgp: 245,
    calories: '٧٢٠ سعرة',
    prepMinutes: 12,
    image: '/src/assets/images/product_classic_smash_1797158354393.jpg',
    sizes: BURGER_SIZES,
    addons: BURGER_ADDONS,
  },
  {
    id: 'smoky-bacon',
    plinthKey: 'bacon',
    category: 'burgers',
    categoryLabel: 'برجر سماش',
    name: 'سموكي بيكون',
    subtitle: 'نكهة الجمر · بيكون بقري مدخّن',
    description:
      'دبل سماش مع شرائح بيكون بقري حلال مدخّن على خشب التفاح، بصل مكرمل ببطء، جبن شيدر ذائب، وتزجيج باربكيو مدخّن داكن.',
    priceEgp: 295,
    calories: '٨٩٠ سعرة',
    prepMinutes: 14,
    image: '/src/assets/images/product_bacon_smash_1797158355235.jpg',
    sizes: BURGER_SIZES,
    addons: BURGER_ADDONS,
  },
  {
    id: 'crispy-chicken',
    plinthKey: 'chicken',
    category: 'burgers',
    categoryLabel: 'برجر دجاج',
    name: 'كريسبي تشيكن',
    subtitle: 'دجاج متبّل باللبن الرائب · قرمشة ذهبية',
    description:
      'صدر دجاج طازج منقوع ٢٤ ساعة في اللبن الرائب والتوابل، مقلي حتى القرمشة الذهبية مع سلطة كول سلو مقرمشة، مخلل، وصوص العسل بالمستردة.',
    priceEgp: 230,
    calories: '٦٩٠ سعرة',
    prepMinutes: 13,
    image: '/src/assets/images/product_crispy_chicken_1797158358400.jpg',
    sizes: BURGER_SIZES,
    addons: BURGER_ADDONS,
  },
  {
    id: 'jalapeno-fire',
    plinthKey: 'fire',
    category: 'burgers',
    categoryLabel: 'برجر سماش حار',
    name: 'هالابينو فاير',
    subtitle: 'حرارة متزنة · فلفل هالابينو وتشيبوتلي',
    description:
      'شريحتا سماش مشويتان على لهب عالٍ مع جبن مونتيري جاك بالفلفل، حلقات هالابينو طازجة ومخلّلة، وصوص التشيبوتلي الناري المدخّن.',
    priceEgp: 275,
    calories: '٧٨٠ سعرة',
    prepMinutes: 13,
    featuredNote: 'حار',
    image: STORY_ASSETS.lineupPlate,
    imageClassName: 'scale-[3.35] origin-[73%_66%]',
    sizes: BURGER_SIZES,
    addons: BURGER_ADDONS,
  },
  {
    id: 'garden-smash',
    plinthKey: 'garden',
    category: 'burgers',
    categoryLabel: 'خيار نباتي فاخر',
    name: 'جاردن سماش',
    subtitle: 'شريحة فطر وحمص محمّصة · نباتي',
    description:
      'شريحة نباتية محضّرة منزلياً من الفطر البري والعدس الأسود المحمّص، مع أفوكادو مهروس، طماطم مجففة، جرجير طازج، وصوص الأعشاب بالثوم المشوي.',
    priceEgp: 220,
    calories: '٥٦٠ سعرة',
    prepMinutes: 12,
    image: STORY_ASSETS.lineupPlate,
    imageClassName: 'scale-[3.35] origin-[91%_57%]',
    sizes: BURGER_SIZES,
    addons: BURGER_ADDONS,
  },
  {
    id: 'cheesy-smash-fries',
    category: 'sides',
    categoryLabel: 'جانبيات ساخنة',
    name: 'بطاطس تشيزي سماش',
    subtitle: 'مغمورة بصوص الشيدر والبيكون',
    description:
      'بطاطس بقشرها مقلية مرتين لقرمشة مثالية، مغطّاة بصوص الشيدر السائل الدافئ، قطع البيكون البقري المقرمش، شرائح الهالابينو، ورشة جبن بارميزان.',
    priceEgp: 145,
    calories: '٦١٠ سعرة',
    prepMinutes: 10,
    featuredNote: 'يناسب المشاركة',
    image: '/src/assets/images/product_loaded_fries_1797158359237.jpg',
    sizes: SIDE_SIZES,
    addons: SIDE_ADDONS,
  },
  {
    id: 'truffle-parmesan-fries',
    category: 'sides',
    categoryLabel: 'جانبيات ساخنة',
    name: 'بطاطس ترافل بالبارميزان',
    subtitle: 'زيت الكمأة الإيطالي · بارميزان معتّق',
    description:
      'بطاطس ذهبية رفيعة مقلّبة فور خروجها من الزيت مع قطرات زيت الكمأة السوداء، مبشور البارميزان الإيطالي، وبقدونس مفروم طازج.',
    priceEgp: 115,
    calories: '٤٨٠ سعرة',
    prepMinutes: 9,
    image: '/src/assets/images/product_loaded_fries_1797158359237.jpg',
    imageClassName: 'scale-[1.22] object-[65%_42%]',
    sizes: SIDE_SIZES,
    addons: SIDE_ADDONS,
  },
  {
    id: 'salted-caramel-shake',
    category: 'drinks',
    categoryLabel: 'مشروبات الدار',
    name: 'ميلك شيك كراميل مملح',
    subtitle: 'آيس كريم فانيليا طبيعي · كراميل منزلي',
    description:
      'مخفوق حليب كثيف محضّر من آيس كريم فانيليا مدغشقر وصلصة الكراميل المملح المحضّرة يومياً، مع كريمة مخفوقة ورشة ملح بحري.',
    priceEgp: 110,
    calories: '٥٢٠ سعرة',
    prepMinutes: 6,
    image: '/src/assets/images/product_craft_drinks_1797158358710.jpg',
    imageClassName: 'scale-[1.45] origin-[24%_52%]',
    sizes: DRINK_SIZES,
    addons: [],
  },
  {
    id: 'mint-ginger-lemonade',
    category: 'drinks',
    categoryLabel: 'مشروبات منعشة',
    name: 'ليموناضة نعناع وزنجبيل',
    subtitle: 'منعش وفوّار · ليمون أخضر طازج',
    description:
      'عصير ليمون أخضر طازج مع شراب الزنجبيل المنزلي وأوراق النعناع الطازجة وماء فوار بارد — التوازن المثالي بجانب برجر الجبن الغني.',
    priceEgp: 75,
    calories: '١٤٠ سعرة',
    prepMinutes: 5,
    image: '/src/assets/images/product_craft_drinks_1797158358710.jpg',
    imageClassName: 'scale-[1.48] origin-[76%_50%]',
    sizes: DRINK_SIZES,
    addons: [],
  },
  {
    id: 'house-sauce-trio',
    category: 'drinks',
    categoryLabel: 'صوصات الدار',
    name: 'ثلاثي صوصات جمر وخبز',
    subtitle: '٣ علب للتغميس · تحضير يومي',
    description:
      'تشكيلة الدار الكاملة: علبة صوص جمر وخبز المدخّن، علبة صوص الشيدر الدافئ، وعلبة مايونيز الكمأة السوداء.',
    priceEgp: 85,
    calories: '٣١٠ سعرة',
    prepMinutes: 3,
    isSauceBoxSvg: true,
    sizes: [{ id: 'trio', label: 'بوكس ٣ علب (٨٠ مل لكل علبة)', deltaEgp: 0 }],
    addons: [],
  },
];

export const CAIRO_GIZA_AREAS = [
  'القاهرة الجديدة — التجمع الخامس',
  'المعادي ودجلة',
  'الزمالك وجاردن سيتي',
  'مصر الجديدة',
  'مدينة نصر',
  'الشيخ زايد',
  'مدينة ٦ أكتوبر',
  'المهندسين والدقي',
  'الرحاب ومدينتي',
  'المقطم',
];

export const FREE_DELIVERY_THRESHOLD_EGP = 600;
export const FLAT_DELIVERY_FEE_EGP = 45;
export const PROMO_CODES: Record<string, { percent: number; label: string }> = {
  EMBER15: { percent: 15, label: 'خصم ١٥٪ للطلب الأول' },
  SMASH10: { percent: 10, label: 'خصم ١٠٪ على السلة' },
};

export function formatEgp(amount: number): string {
  return `${Math.round(amount).toLocaleString('ar-EG')} ج.م`;
}

export const PAYMENT_METHODS: Array<{
  id: EgyptianPaymentMethod;
  title: string;
  subtitle: string;
  badge: string;
}> = [
  {
    id: 'cod',
    title: 'الدفع عند الاستلام',
    subtitle: 'ادفع نقداً أو بالبطاقة عبر ماكينة الدفع مع المندوب',
    badge: 'الأكثر شيوعاً',
  },
  {
    id: 'vodafone_cash',
    title: 'محفظة إلكترونية (فودافون / أورانج / اتصالات كاش)',
    subtitle: 'دفع فوري بالجنيه المصري من محفظة الهاتف',
    badge: 'فوري',
  },
  {
    id: 'instapay',
    title: 'إنستاباي (InstaPay)',
    subtitle: 'تحويل لحظي مباشر عبر شبكة المدفوعات اللحظية المصرية',
    badge: 'بدون رسوم',
  },
  {
    id: 'card_meeza',
    title: 'بطاقة بنكية (ميزة / فيزا / ماستركارد)',
    subtitle: 'دعم كامل لبطاقات ميزة المصرية والبطاقات البنكية المحلية',
    badge: 'مشفّر',
  },
  {
    id: 'valu',
    title: 'تقسيط ڤاليو (valU)',
    subtitle: 'قسّط طلبات التجمعات والعزائم على ٣ أو ٦ أشهر بالجنيه المصري',
    badge: '٠٪ فوائد',
  },
];

export const PLINTH_TAGS: Array<{
  key: 'classic' | 'bacon' | 'truffle' | 'chicken' | 'fire' | 'garden';
  label: string;
  x: number;
  y: number;
  productId: string;
}> = [
  { key: 'classic', label: 'كلاسيك', x: 0.0993, y: 0.479, productId: 'classic-smash' },
  { key: 'bacon', label: 'بيكون', x: 0.268, y: 0.421, productId: 'smoky-bacon' },
  { key: 'truffle', label: 'ترافل', x: 0.4174, y: 0.495, productId: 'truffle-smash' },
  { key: 'chicken', label: 'تشيكن', x: 0.568, y: 0.321, productId: 'crispy-chicken' },
  { key: 'fire', label: 'فاير', x: 0.72, y: 0.509, productId: 'jalapeno-fire' },
  { key: 'garden', label: 'جاردن', x: 0.8917, y: 0.396, productId: 'garden-smash' },
];

export const LAYER_LABELS = [
  {
    label: 'خبز بريوش',
    desktopX: 874,
    desktopY: 239,
    mobileFx: 0.612,
    mobileFy: 0.232,
  },
  {
    label: 'صوص الدار',
    desktopX: 866,
    desktopY: 335,
    mobileFx: 0.595,
    mobileFy: 0.357,
  },
  {
    label: 'دبل سماش',
    desktopX: 898,
    desktopY: 531,
    mobileFx: 0.617,
    mobileFy: 0.598,
  },
  {
    label: 'مخلل مقرمش',
    desktopX: 866,
    desktopY: 623,
    mobileFx: 0.598,
    mobileFy: 0.71,
  },
] as const;
