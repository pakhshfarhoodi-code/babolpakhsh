import React, { useState, useRef, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { normalizeDigits } from '../context/utils';
import appLogo from '../assets/images/farhoodi_b2b_logo.webp';
import heroPlatformImg from '../assets/images/hero_b2b_platform_1796078783021.jpg';
import storeOrderingImg from '../assets/images/showcase_store_ordering_1796078783285.jpg';
import logisticsFleetImg from '../assets/images/showcase_logistics_fleet_1796078783432.jpg';
import {
  ArrowLeft,
  Store,
  Truck,
  ShieldCheck,
  Warehouse,
  Check,
  FileText,
  FileSpreadsheet,
  Wallet,
  Send,
  Gift,
  Smartphone,
  Sun,
  Moon,
  BarChart3,
  MapPin,
  Layers,
  CheckCircle2,
  AlertCircle,
  Menu,
  X,
  Plus,
  Minus,
  RotateCcw,
} from 'lucide-react';

type ShowcasePortalKey = 'supermarket' | 'visitor' | 'admin' | 'warehouse';
type ShowcaseViewMode = 'sandbox' | 'overview';

interface PortalShowcaseConfig {
  key: ShowcasePortalKey;
  tabLabel: string;
  eyebrow: string;
  title: string;
  description: string;
  moduleIdToSelect: string;
  image: string;
  imageAlt: string;
  imageCaption: string;
  highlights: string[];
  workflowSteps: { title: string; detail: string }[];
}

const PORTAL_CONFIGS: PortalShowcaseConfig[] = [
  {
    key: 'supermarket',
    tabLabel: 'پورتال فروشگاه‌ها',
    eyebrow: 'سفارش‌گیری آنلاین B2B بدون تماس تلفنی',
    title: 'فروشگاه‌های طرف قرارداد ۲۴ ساعته از شما خرید می‌کنند',
    description:
      'مشتریان عمده و سوپرمارکت‌ها با شماره موبایل خود وارد کاتالوگ اختصاصی برند شما می‌شوند، قیمت عمده و مصرف‌کننده را می‌بینند، تخفیف‌ها را خودکار دریافت می‌کنند و سفارش می‌دهند.',
    moduleIdToSelect: 'store_portal',
    image: storeOrderingImg,
    imageAlt: 'ثبت سفارش عمده فروشگاه با تبلت در قفسه فروشگاه',
    imageCaption: 'ثبت و ویرایش سریع سفارش بر اساس کارتن و واحد کالا',
    highlights: [
      'کاتالوگ تصویری با فیلتر دسته‌بندی، برند و جست‌وجوی لحظه‌ای',
      'محاسبه خودکار قیمت بسته و واحد به همراه تخفیف پلکانی برند و کالا',
      'اعمال تخفیف تحویل حضوری، تخفیف عضویت اولیه و باشگاه امتیازات',
      'ثبت موقعیت مکانی فروشگاه روی نقشه و ویرایش سفارش تا پیش از ارسال',
      'مشاهده سوابق خرید، مانده حساب و دریافت فایل چاپی فاکتور رسمی',
    ],
    workflowSteps: [
      { title: 'انتخاب کالا و کارتن', detail: 'موجودی واقعی انبار و حداقل تعداد سفارش' },
      { title: 'اعمال هوشمند تخفیف', detail: 'محاسبه دقیق درصد تخفیف و سود فروشگاه' },
      { title: 'ثبت و رهگیری لحظه‌ای', detail: 'ارسال خودکار به کارتابل مدیریت و ویزیتور' },
    ],
  },
  {
    key: 'visitor',
    tabLabel: 'پورتال ویزیتورها',
    eyebrow: 'مدیریت توزیع مویرگی و فروش گرم و سرد',
    title: 'ویزیتور و موزع در مسیر پخش همه‌چیز را یکجا دارد',
    description:
      'از لیست تحویل‌های امروز و درخواست بارگیری خودرو گرفته تا صدور فاکتور مستقیم در محل مشتری، ثبت عدم تحویل و واگذاری سفارش بین همکاران در موبایل ویزیتور انجام می‌شود.',
    moduleIdToSelect: 'visitor_portal',
    image: logisticsFleetImg,
    imageAlt: 'ناوگان پخش سردخانه‌ای و بارگیری کالا در انبار',
    imageCaption: 'هماهنگی کامل برگه بارگیری خودرو، تحویل و فاکتور محل',
    highlights: [
      'کارتابل تحویل روزانه به تفکیک منطقه جغرافیایی و اولویت مسیر',
      'مدیریت بار همراه خودرو، اقلام مازاد و ثبت برگه بارگیری دیجیتال',
      'صدور فاکتور مستقیم برای فروش در محل (فروش گرم) با ویزارد سریع',
      'امکان واگذاری سفارش به ویزیتور دیگر یا ثبت علت عدم تحویل',
      'دفترچه مشتریان اختصاصی منطقه با دسترسی سریع به تماس و مسیریابی',
    ],
    workflowSteps: [
      { title: 'تنظیم برگه بارگیری', detail: 'درخواست بار بر اساس سفارش‌های تاییدشده + مازاد' },
      { title: 'تحویل و فاکتور در محل', detail: 'تایید تحویل یا صدور فاکتور مازاد روی گوشی' },
      { title: 'گزارش عملکرد مسیر', detail: 'محاسبه دقیق فروش، مرجوعی و تسویه پایان روز' },
    ],
  },
  {
    key: 'admin',
    tabLabel: 'پنل مدیریت و مالی',
    eyebrow: 'فرماندهی کامل فروش، قیمت‌گذاری و حسابداری',
    title: 'تصمیم‌گیری دقیق با تسلط بر موجودی، چک‌ها و مشتریان',
    description:
      'تمامی سفارش‌های مستقیم و ویزیتوری، تایید ثبت‌نام مشتریان جدید، دفتر حساب مالی، پیگیری چک‌ها، قیمت‌گذاری و گزارش‌های تحلیلی در یک پنل یکپارچه در اختیار مدیر قرار می‌گیرد.',
    moduleIdToSelect: 'financial_cheque',
    image: heroPlatformImg,
    imageAlt: 'مرکز کنترل مدیریت پخش و انبارداری',
    imageCaption: 'کنترل متمرکز فروش، اعتبار مشتریان و گزارش‌های مالی',
    highlights: [
      'داشبورد هشدارهای فوری: مشتریان غیرفعال ۳۰ روزه، کسری موجودی و فاکتورهای منتظر بررسی',
      'دفتر معین مالی فروشگاه‌ها و ویزیتورها، ثبت دریافت و پرداخت و مدیریت چک‌ها',
      'تنظیم سقف اعتبار مشتریان و تخصیص پرداخت‌ها به هر فاکتور',
      'ورود و خروج دسته‌ای کالا و مشتری از فایل اکسل + تاریخچه تغییر قیمت',
      'تست بازار محصولات جدید با نظرسنجی پسند مشتریان و ارسال پیام گروهی',
    ],
    workflowSteps: [
      { title: 'پایش فوری داشبورد', detail: 'شناسایی سفارش‌های معطل و مشتریان کم‌خرید' },
      { title: 'تخصیص و کنترل مالی', detail: 'بررسی اعتبار، چک‌های در جریان و تخفیف‌ها' },
      { title: 'گزارش و اکسل', detail: 'خروجی دقیق فروش بر اساس برند، کالا و ویزیتور' },
    ],
  },
  {
    key: 'warehouse',
    tabLabel: 'پنل انبار و سردخانه',
    eyebrow: 'کنترل دقیق ورود و خروج کالا و موجودی انبار',
    title: 'پایان مغایرت‌های انبار و برگه‌های بارگیری کاغذی',
    description:
      'انباردار برگه‌های بارگیری ویزیتورها را بررسی و تایید می‌کند، ورود بار جدید و مرجوعی را ثبت می‌کند و کالاهای نزدیک به اتمام را پیش از توقف فروش شناسایی می‌کند.',
    moduleIdToSelect: 'warehouse_panel',
    image: logisticsFleetImg,
    imageAlt: 'سکوی بارگیری و انبار مکانیزه پخش عمده',
    imageCaption: 'تطبیق لحظه‌ای حواله خروج بار با موجودی انبار',
    highlights: [
      'بررسی، تایید یا لغو برگه‌های بارگیری ارسال‌شده توسط ویزیتورها',
      'ثبت سریع ورود کالا (شارژ انبار) و ثبت مرجوعی از مسیر توزیع',
      'فهرست هوشمند کالاهای دارای کسری موجودی و هشدار آستانه کمبود',
      'کسر خودکار موجودی متناسب با مرحله گردش کار دلخواه مجموعه',
      'تاریخچه کامل تراکنش‌های ورود و خروج و تاریخچه برگه‌های بارگیری',
    ],
    workflowSteps: [
      { title: 'دریافت برگه بارگیری', detail: 'مشاهده جزئیات کارتن و واحد هر کالا' },
      { title: 'تایید خروج از سردخانه', detail: 'به‌روزرسانی آنی موجودی انبار و ثبت حواله' },
      { title: 'ثبت مرجوعی و شارژ', detail: 'نگهداری دقیق گردش کالا بدون کاغذبازی' },
    ],
  },
];

const CAPABILITY_CARDS = [
  {
    index: '۰۱.',
    icon: Wallet,
    title: 'حسابداری، دفتر معین و مدیریت چک‌ها',
    summary:
      'برای هر مشتری و ویزیتور دفتر حساب اختصاصی بسازید. دریافت‌های نقدی و کارت‌به‌کارت را ثبت کنید، پرداخت‌ها را به فاکتورها تخصیص دهید و سررسید چک‌های در جریان، پاس‌شده یا برگشتی را کنترل کنید.',
    meta: 'کنترل سقف اعتبار · تخصیص فاکتور · دفتر معین',
    span: 'lg:col-span-7',
  },
  {
    index: '۰۲.',
    icon: FileText,
    title: 'فاکتور رسمی چاپی A4 و خروجی PDF',
    summary:
      'تولید خودکار فاکتور استاندارد چندصفحه‌ای با سربرگ، لوگو و مهر مجموعه شما، تبدیل خودکار مبلغ به حروف فارسی، تاریخ شمسی و لینک اختصاصی اشتراک‌گذاری فاکتور.',
    meta: 'چاپ A4 · تاریخ شمسی · لینک مستقیم فاکتور',
    span: 'lg:col-span-5',
  },
  {
    index: '۰۳.',
    icon: Send,
    title: 'اتصال بومی به تلگرام و ایتا',
    summary:
      'اطلاع‌رسانی آنی ثبت سفارش، تایید حساب فروشگاه و ارسال خلاصه فاکتور در تلگرام و ایتا؛ به همراه قابلیت باز شدن کامل سامانه به عنوان مینی‌اپ درون پیام‌رسان.',
    meta: 'ربات اطلاع‌رسان · مینی‌اپ پیام‌رسان · بدون نیاز به نصب',
    span: 'lg:col-span-5',
  },
  {
    index: '۰۴.',
    icon: FileSpreadsheet,
    title: 'ورود و خروج دسته‌ای اکسل در چند ثانیه',
    summary:
      'فهرست صدها کالا، قیمت جدید و اطلاعات فروشگاه‌ها را یکجا از اکسل وارد سامانه کنید و در هر لحظه گزارش‌های کامل سفارش و فروش را با فرمت اکسل دریافت نمایید.',
    meta: 'ایمپورت کالا و مشتری · به‌روزرسانی قیمت · گزارش اکسل',
    span: 'lg:col-span-7',
  },
  {
    index: '۰۵.',
    icon: Gift,
    title: 'باشگاه وفاداری، کمپین و تست بازار',
    summary:
      'به ازای خرید مشتریان امتیاز بدهید، کمپین تخفیف مشتریان جدید بسازید و پیش از تامین عمده یک کالای جدید، میزان استقبال فروشگاه‌ها را با قابلیت تست بازار بسنجید.',
    meta: 'امتیاز خرید · کمپین ورودی جدید · نظرسنجی پسند کالا',
    span: 'lg:col-span-6',
  },
  {
    index: '۰۶.',
    icon: Smartphone,
    title: 'وب‌اپ پیش‌رونده (PWA)، نقشه و تم روز و شب',
    summary:
      'قابل نصب روی گوشی اندروید، آیفون و کامپیوتر با آیکون اختصاصی برند شما، مجهز به نقشه انتخاب آدرس مشتری، تغییر قیمت با تاریخچه کامل و پشتیبانی از حالت روز و شب.',
    meta: 'نصب سریع PWA · نقشه جغرافیایی · تاریخچه قیمت',
    span: 'lg:col-span-6',
  },
];

const SELECTABLE_MODULES = [
  { id: 'store_portal', label: 'پورتال سفارش آنلاین مشتریان و فروشگاه‌ها' },
  { id: 'visitor_portal', label: 'اپلیکیشن تحت وب ویزیتورها و موزعین' },
  { id: 'warehouse_panel', label: 'پنل انبار، سردخانه و برگه‌های بارگیری' },
  { id: 'financial_cheque', label: 'حسابداری، دفتر معین و مدیریت چک‌ها' },
  { id: 'messenger_sync', label: 'اتصال ربات و مینی‌اپ تلگرام و ایتا' },
  { id: 'excel_invoice', label: 'فاکتور چاپی A4 و ورود/خروج اکسل' },
];

const BUSINESS_TYPES = [
  'پخش مواد غذایی، لبنی و پروتئینی',
  'عمده‌فروشی و بنکداری',
  'تولیدکننده و کارخانه دارای شبکه فروش',
  'پخش آرایشی، بهداشتی و شوینده',
  'تجهیزات، لوازم یدکی یا صنعتی',
  'سایر کسب‌وکارهای فروش عمده (B2B)',
];

// Isolated sample sandbox datasets (zero connection to live database)
const SAMPLE_CATALOG_ITEMS = [
  { id: 's1', name: 'فیله مرغ منجمد بسته‌بندی', unit: 'کارتن ۱۰ کیلویی', unitPrice: 1850000, consumerPrice: 2150000, perCarton: 10 },
  { id: 's2', name: 'پنیر پیتزا موزارلا رنده‌شده', unit: 'کارتن ۶ عددی', unitPrice: 1420000, consumerPrice: 1680000, perCarton: 6 },
  { id: 's3', name: 'ناگت مرغ سوخاری طلایی', unit: 'کارتن ۱۲ بسته‌ای', unitPrice: 1180000, consumerPrice: 1440000, perCarton: 12 },
];

const SAMPLE_DELIVERIES = [
  { id: 'd1', store: 'هایپرمارکت ساحل', district: 'منطقه مرکزی', cartons: 14, amount: 21400000 },
  { id: 'd2', store: 'فروشگاه زنجیره‌ای سپهر', district: 'بلوار پاسداران', cartons: 9, amount: 13850000 },
  { id: 'd3', store: 'سوپرمارکت بهارستان', district: 'شهرک صنعتی', cartons: 6, amount: 8900000 },
];

const SAMPLE_CHEQUES = [
  { id: 'c1', customer: 'هایپرمارکت ساحل', bank: 'ملت', due: '۱۴۰۵/۰۹/۲۵', amount: 35000000, status: 'pending' as const },
  { id: 'c2', customer: 'پخش پروتئین شمال', bank: 'ملی', due: '۱۴۰۵/۰۹/۱۲', amount: 48000000, status: 'cleared' as const },
  { id: 'c3', customer: 'فروشگاه مرکزی امید', bank: 'صادرات', due: '۱۴۰۵/۰۹/۰۵', amount: 19500000, status: 'returned' as const },
];

export const LandingPage: React.FC = () => {
  const { theme, toggleTheme } = useApp();
  const isLight = theme === 'light';

  const [activePortal, setActivePortal] = useState<ShowcasePortalKey>('supermarket');
  const [viewMode, setViewMode] = useState<ShowcaseViewMode>('sandbox');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sandbox interactive states
  const [sampleCart, setSampleCart] = useState<Record<string, number>>({ s1: 2, s2: 1 });
  const [samplePickupDiscount, setSamplePickupDiscount] = useState(true);
  const [sampleDeliveryStatus, setSampleDeliveryStatus] = useState<Record<string, 'assigned' | 'delivered'>>({
    d1: 'assigned',
    d2: 'delivered',
    d3: 'assigned',
  });
  const [sampleChequeFilter, setSampleChequeFilter] = useState<'all' | 'pending' | 'cleared' | 'returned'>('all');
  const [sampleBillApproved, setSampleBillApproved] = useState(false);

  // Consultation / Custom Website Request Form State
  const [contactName, setContactName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [businessType, setBusinessType] = useState(BUSINESS_TYPES[0]);
  const [selectedModules, setSelectedModules] = useState<string[]>([
    'store_portal',
    'visitor_portal',
    'warehouse_panel',
    'financial_cheque',
  ]);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [submittedRequest, setSubmittedRequest] = useState<{
    trackingCode: string;
    contactName: string;
    businessName: string;
    phone: string;
    businessType: string;
    modules: string[];
  } | null>(null);

  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const currentPortal = PORTAL_CONFIGS.find((p) => p.key === activePortal) || PORTAL_CONFIGS[0];

  const sampleCartSummary = useMemo(() => {
    let totalCartons = 0;
    let grossAmount = 0;
    SAMPLE_CATALOG_ITEMS.forEach((item) => {
      const qty = sampleCart[item.id] || 0;
      totalCartons += qty;
      grossAmount += qty * item.unitPrice;
    });
    const discountRate = samplePickupDiscount ? 0.03 : 0;
    const discountAmount = Math.round(grossAmount * discountRate);
    const netAmount = grossAmount - discountAmount;
    return { totalCartons, grossAmount, discountAmount, netAmount };
  }, [sampleCart, samplePickupDiscount]);

  const filteredSampleCheques = useMemo(() => {
    if (sampleChequeFilter === 'all') return SAMPLE_CHEQUES;
    return SAMPLE_CHEQUES.filter((c) => c.status === sampleChequeFilter);
  }, [sampleChequeFilter]);

  const scrollToSection = (id: string, options?: { focusForm?: boolean; selectModule?: string }) => {
    setMobileMenuOpen(false);
    if (options?.selectModule) {
      setSelectedModules((prev) =>
        prev.includes(options.selectModule!) ? prev : [...prev, options.selectModule!]
      );
    }
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (options?.focusForm) {
        setTimeout(() => nameInputRef.current?.focus(), 450);
      }
    }
  };

  const toggleModule = (id: string) => {
    setSelectedModules((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmitConsultation = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const trimmedName = contactName.trim();
    const trimmedBusiness = businessName.trim();
    const cleanPhone = normalizeDigits(phone).replace(/[\s\-()]/g, '');

    if (trimmedName.length < 2) {
      setFormError('لطفاً نام و نام خانوادگی خود را وارد کنید.');
      return;
    }
    if (trimmedBusiness.length < 2) {
      setFormError('لطفاً نام کسب‌وکار یا مجموعه خود را بنویسید.');
      return;
    }
    if (!/^09\d{9}$/.test(cleanPhone)) {
      setFormError('شماره موبایل معتبر ۱۱ رقمی (شروع با ۰۹) وارد کنید.');
      return;
    }
    if (selectedModules.length === 0) {
      setFormError('حداقل یک ماژول مورد نیاز برای سامانه خود انتخاب کنید.');
      return;
    }

    const trackingCode = `BR-${String(Date.now()).slice(-6)}`;
    const record = {
      trackingCode,
      contactName: trimmedName,
      businessName: trimmedBusiness,
      phone: cleanPhone,
      businessType,
      modules: selectedModules.map(
        (id) => SELECTABLE_MODULES.find((m) => m.id === id)?.label || id
      ),
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    };

    try {
      const existingRaw = localStorage.getItem('barfroosh_lead_requests');
      const existing = existingRaw ? JSON.parse(existingRaw) : [];
      const next = Array.isArray(existing) ? [record, ...existing].slice(0, 20) : [record];
      localStorage.setItem('barfroosh_lead_requests', JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }

    setSubmittedRequest({
      trackingCode: record.trackingCode,
      contactName: record.contactName,
      businessName: record.businessName,
      phone: record.phone,
      businessType: record.businessType,
      modules: record.modules,
    });
  };

  // Explicit surface palettes immune to legacy index.css overrides
  const pageBg = isLight ? 'bg-slate-50 text-slate-900' : 'bg-[#080E1E] text-slate-50';
  const surfaceCard = isLight
    ? 'bg-white border border-slate-200/90 shadow-xs'
    : 'bg-[#101930] border border-slate-700/60';
  const surfaceSubtle = isLight
    ? 'bg-slate-100/80 border border-slate-200'
    : 'bg-[#0B1224] border border-slate-700/50';
  const headingColor = isLight ? 'text-slate-900' : 'text-white';
  const bodyColor = isLight ? 'text-slate-600' : 'text-slate-300';
  const mutedColor = isLight ? 'text-slate-500' : 'text-slate-400';
  const dividerColor = isLight ? 'border-slate-200' : 'border-slate-800/80';

  return (
    <div className={`min-h-screen flex flex-col selection:bg-blue-600 selection:text-white ${pageBg}`}>
      {/* Top Bar: Strict 3-Zone Contract (Brand — 4 Nav Links — 1 Primary Action) */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-xl transition-colors ${
          isLight
            ? 'bg-white/95 border-slate-200 text-slate-900'
            : 'bg-[#080E1E]/90 border-slate-800/80 text-white'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-500 rounded-lg"
          >
            <img
              src={appLogo}
              alt="بارفروش"
              className="w-8 h-8 rounded-lg object-contain bg-slate-900 p-0.5 shrink-0"
              referrerPolicy="no-referrer"
            />
            <span className={`text-lg font-black tracking-tight ${headingColor}`}>
              بارفروش
            </span>
          </a>

          {/* Zone 2: 4 Single-line Navigation Links */}
          <nav
            aria-label="ناوبری اصلی"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            <a
              href="#portals"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('portals');
              }}
              className={`${bodyColor} hover:text-blue-500 hover:underline underline-offset-8 transition-colors whitespace-nowrap shrink-0`}
            >
              پیش‌نمایش پنل‌ها
            </a>
            <a
              href="#capabilities"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('capabilities');
              }}
              className={`${bodyColor} hover:text-blue-500 hover:underline underline-offset-8 transition-colors whitespace-nowrap shrink-0`}
            >
              قابلیت‌ها
            </a>
            <a
              href="#outcomes"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('outcomes');
              }}
              className={`${bodyColor} hover:text-blue-500 hover:underline underline-offset-8 transition-colors whitespace-nowrap shrink-0`}
            >
              مزایای کسب‌وکار
            </a>
            <a
              href="#consultation"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('consultation', { focusForm: true });
              }}
              className={`${bodyColor} hover:text-blue-500 hover:underline underline-offset-8 transition-colors whitespace-nowrap shrink-0`}
            >
              سفارش راه‌اندازی
            </a>
          </nav>

          {/* Zone 3: Single Primary Action (+ Mobile Menu Button only on <md) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollToSection('consultation', { focusForm: true })}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm focus-visible:outline-2 focus-visible:outline-blue-400"
            >
              درخواست دمو
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'بستن منو' : 'باز کردن منو'}
              className={`md:hidden p-2 rounded-xl border transition-colors cursor-pointer ${
                isLight
                  ? 'border-slate-200 text-slate-700 hover:bg-slate-100'
                  : 'border-slate-700 text-slate-200 hover:bg-slate-800'
              }`}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div
            className={`md:hidden border-t px-4 py-3 flex flex-col gap-2 text-sm font-semibold ${dividerColor} ${
              isLight ? 'bg-white' : 'bg-[#0B1224]'
            }`}
          >
            <button
              type="button"
              onClick={() => scrollToSection('portals')}
              className={`text-right py-2.5 px-2 rounded-lg cursor-pointer ${bodyColor}`}
            >
              پیش‌نمایش پنل‌ها
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('capabilities')}
              className={`text-right py-2.5 px-2 rounded-lg cursor-pointer ${bodyColor}`}
            >
              قابلیت‌ها
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('outcomes')}
              className={`text-right py-2.5 px-2 rounded-lg cursor-pointer ${bodyColor}`}
            >
              مزایای کسب‌وکار
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('consultation', { focusForm: true })}
              className={`text-right py-2.5 px-2 rounded-lg cursor-pointer ${bodyColor}`}
            >
              سفارش راه‌اندازی
            </button>
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* Section 1: Hero Proposition + Focal Visual */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-10 sm:pt-12 sm:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Right Editorial Column */}
            <div className="lg:col-span-6 flex flex-col justify-between py-1">
              <div>
                {/* Unboxed metadata kicker + Theme switcher in Hero Toolbar */}
                <div className="flex items-center justify-between gap-4 mb-5">
                  <div className={`flex flex-wrap items-center gap-2 text-xs font-semibold ${mutedColor}`}>
                    <span>پلتفرم اختصاصی فروش عمده و پخش مویرگی بارفروش</span>
                    <span aria-hidden="true">·</span>
                    <span>آماده راه‌اندازی با نام و دامنه شما</span>
                  </div>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label={isLight ? 'تغییر به حالت شب' : 'تغییر به حالت روز'}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${surfaceSubtle} ${bodyColor}`}
                  >
                    {isLight ? (
                      <>
                        <Moon className="w-3.5 h-3.5 text-indigo-600" />
                        <span>حالت شب</span>
                      </>
                    ) : (
                      <>
                        <Sun className="w-3.5 h-3.5 text-amber-400" />
                        <span>حالت روز</span>
                      </>
                    )}
                  </button>
                </div>

                <h1
                  className={`font-black tracking-tight leading-[1.22] mb-5 ${headingColor}`}
                  style={{ fontSize: 'clamp(1.85rem, 3.6vw, 3.1rem)', textWrap: 'balance' }}
                >
                  وب‌سایت و سامانه کامل فروش عمده، ویزیتور و انبارداری را با برند خودتان داشته باشید
                </h1>

                <p className={`text-sm sm:text-base leading-[1.85] max-w-xl mb-8 ${bodyColor}`}>
                  پلتفرم «بارفروش» یک زیرساخت واقعی و کامل برای شرکت‌های پخش، بنکداران و تولیدکنندگان است؛
                  جایی که مشتریان شما ۲۴ ساعته سفارش می‌دهند، ویزیتورها در مسیر فاکتور صادر می‌کنند، انبار
                  حواله خروج می‌زند و حسابداری چک‌ها و بدهی‌ها را دقیق رصد می‌کند.
                </p>
              </div>

              {/* Primary Decision Actions */}
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => scrollToSection('consultation', { focusForm: true })}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.99] text-white text-sm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-lg shadow-blue-600/20"
                >
                  <span>درخواست راه‌اندازی برای کسب‌وکار من</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('sandbox');
                    scrollToSection('portals');
                  }}
                  className={`inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${surfaceCard} ${headingColor} hover:border-blue-500/50`}
                >
                  <span>آزمایش پیش‌نمایش تعاملی پنل‌ها</span>
                </button>
              </div>
            </div>

            {/* Left Dominant Visual Column */}
            <div className="lg:col-span-6">
              <div
                className={`relative h-full min-h-[260px] sm:min-h-[340px] lg:min-h-[420px] rounded-2xl overflow-hidden border ${
                  isLight ? 'border-slate-200 bg-slate-900' : 'border-slate-700/70 bg-slate-900'
                }`}
              >
                <img
                  src={heroPlatformImg}
                  alt="نمای مرکز فرماندهی پخش مویرگی، انبار و سفارش‌گیری آنلاین بارفروش"
                  className="w-full h-full lg:h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6 text-white">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 mb-1.5">
                    <span>پورتال تحت وب و اپلیکیشن نصب‌شونده PWA</span>
                    <span aria-hidden="true">·</span>
                    <span>مجهز به ربات تلگرام و ایتا</span>
                  </div>
                  <p className="text-sm sm:text-base font-bold text-white leading-relaxed">
                    یکپارچگی کامل از لحظه ثبت سفارش در سوپرمارکت تا تایید انبار و تسویه حساب مالی
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width 4-Column Capability Strip Below Hero Split */}
          <div className={`mt-8 sm:mt-10 rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse ${surfaceCard} ${dividerColor}`}>
            <div className="p-5 flex flex-col gap-1">
              <span className="text-xl sm:text-2xl font-black text-blue-500 num-fa">۴ پورتال مجزا</span>
              <span className={`text-xs sm:text-sm font-bold ${headingColor}`}>فروشگاه، ویزیتور، انبار و مدیریت</span>
              <span className={`text-xs ${mutedColor}`}>هر نقش با دسترسی و داشبورد اختصاصی</span>
            </div>
            <div className="p-5 flex flex-col gap-1">
              <span className="text-xl sm:text-2xl font-black text-blue-500 num-fa">۱۰۰٪ آماده اجرا</span>
              <span className={`text-xs sm:text-sm font-bold ${headingColor}`}>وب‌اپ پیش‌رونده (PWA)</span>
              <span className={`text-xs ${mutedColor}`}>نصب مستقیم روی موبایل و دسکتاپ بدون اپ‌استور</span>
            </div>
            <div className="p-5 flex flex-col gap-1">
              <span className="text-xl sm:text-2xl font-black text-blue-500">تلگرام و ایتا</span>
              <span className={`text-xs sm:text-sm font-bold ${headingColor}`}>اعلان خودکار و مینی‌اپ</span>
              <span className={`text-xs ${mutedColor}`}>ارسال آنی وضعیت سفارش و فاکتور به مشتری و مدیر</span>
            </div>
            <div className="p-5 flex flex-col gap-1">
              <span className="text-xl sm:text-2xl font-black text-blue-500">اکسل و PDF رسمی</span>
              <span className={`text-xs sm:text-sm font-bold ${headingColor}`}>فاکتور A4 و ورود اطلاعات</span>
              <span className={`text-xs ${mutedColor}`}>حسابداری چک‌ها، تاریخ شمسی و مبلغ به حروف</span>
            </div>
          </div>
        </section>

        {/* Section 2: Interactive 4-Portal Live Preview Sandbox */}
        <section id="portals" className={`border-t py-14 sm:py-20 ${dividerColor}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div className="max-w-2xl">
                <div className={`text-xs font-semibold mb-2 ${mutedColor}`}>
                  پیش‌نمایش امن و بدون نیاز به ورود · داده نمونه شبیه‌سازی‌شده
                </div>
                <h2
                  className={`text-2xl sm:text-3xl font-black tracking-tight mb-3 ${headingColor}`}
                  style={{ textWrap: 'balance' }}
                >
                  هر ۴ پورتال سامانه بارفروش را همین‌جا آزمایش کنید
                </h2>
                <p className={`text-sm sm:text-base leading-relaxed ${bodyColor}`}>
                  بین پورتال‌های فروشگاه، ویزیتور، مدیریت و انبار جابه‌جا شوید و عملکرد واقعی آن‌ها را روی داده‌های نمونه امتحان کنید.
                </p>
              </div>

              {/* View Mode Toggle: Interactive Sandbox vs Overview Visual */}
              <div className={`inline-flex items-center gap-1 p-1 rounded-xl shrink-0 self-start md:self-auto ${surfaceSubtle}`}>
                <button
                  type="button"
                  onClick={() => setViewMode('sandbox')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    viewMode === 'sandbox'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : `${bodyColor} hover:text-blue-500`
                  }`}
                >
                  پیش‌نمایش تعاملی پنل
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('overview')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    viewMode === 'overview'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : `${bodyColor} hover:text-blue-500`
                  }`}
                >
                  معرفی و تصویر محیط
                </button>
              </div>
            </div>

            {/* Role Segmented Control */}
            <div
              role="tablist"
              aria-label="انتخاب پورتال سامانه"
              className={`inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl mb-8 ${surfaceSubtle}`}
            >
              {PORTAL_CONFIGS.map((portal) => {
                const isActive = portal.key === activePortal;
                const Icon =
                  portal.key === 'supermarket'
                    ? Store
                    : portal.key === 'visitor'
                      ? Truck
                      : portal.key === 'admin'
                        ? ShieldCheck
                        : Warehouse;
                return (
                  <button
                    key={portal.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActivePortal(portal.key)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-sm'
                        : `${bodyColor} hover:text-blue-500`
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{portal.tabLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Portal Detailed Blueprint + Interactive Sandbox */}
            <div className={`rounded-3xl p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch ${surfaceCard}`}>
              {/* Right Details Column */}
              <div className="lg:col-span-6 flex flex-col justify-between gap-6">
                <div>
                  <div className="text-xs font-semibold mb-2 text-blue-500">
                    {currentPortal.eyebrow}
                  </div>
                  <h3
                    className={`text-xl sm:text-2xl font-black mb-3 leading-snug ${headingColor}`}
                    style={{ textWrap: 'balance' }}
                  >
                    {currentPortal.title}
                  </h3>
                  <p className={`text-sm leading-relaxed mb-6 ${bodyColor}`}>
                    {currentPortal.description}
                  </p>

                  {/* Real Capabilities List */}
                  <ul className="space-y-3 mb-6">
                    {currentPortal.highlights.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-3 text-sm">
                        <span className="mt-0.5 w-5 h-5 rounded-md bg-blue-600/15 text-blue-500 flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                        <span className={bodyColor}>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-5">
                  <div className={`grid grid-cols-1 sm:grid-cols-3 gap-3 pt-5 border-t ${dividerColor}`}>
                    {currentPortal.workflowSteps.map((step, idx) => (
                      <div key={idx} className={`p-3.5 rounded-xl ${surfaceSubtle}`}>
                        <div className="text-xs font-black text-blue-500 mb-1 num-fa">
                          گام {['اول', 'دوم', 'سوم'][idx]}
                        </div>
                        <div className={`text-xs font-bold mb-1 ${headingColor}`}>{step.title}</div>
                        <div className={`text-[11px] leading-relaxed ${mutedColor}`}>{step.detail}</div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        scrollToSection('consultation', {
                          focusForm: true,
                          selectModule: currentPortal.moduleIdToSelect,
                        })
                      }
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>درخواست دمو و راه‌اندازی این بخش</span>
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <span className={`text-xs ${mutedColor}`}>
                      سفارشی‌سازی کامل با نام و لوگوی برند شما
                    </span>
                  </div>
                </div>
              </div>

              {/* Left Interactive Sandbox OR Visual Overview */}
              <div className="lg:col-span-6 flex flex-col justify-between">
                {viewMode === 'overview' ? (
                  <div className="flex flex-col gap-4 h-full">
                    <div className="relative rounded-2xl overflow-hidden aspect-[4/3] bg-slate-900 border border-slate-700/50">
                      <img
                        src={currentPortal.image}
                        alt={currentPortal.imageAlt}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                      <div className="absolute bottom-0 inset-x-0 p-4">
                        <p className="text-xs sm:text-sm font-bold text-white">{currentPortal.imageCaption}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setViewMode('sandbox')}
                      className={`w-full py-3 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${surfaceSubtle} ${headingColor} hover:border-blue-500/50`}
                    >
                      باز کردن پیش‌نمایش تعاملی این پورتال ←
                    </button>
                  </div>
                ) : (
                  <div className={`rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 h-full ${surfaceSubtle}`}>
                    {/* Sandbox Top Strip */}
                    <div className={`flex items-center justify-between gap-3 pb-3 border-b ${dividerColor}`}>
                      <span className={`text-xs font-bold ${headingColor}`}>
                        شبیه‌ساز تعاملی: {currentPortal.tabLabel}
                      </span>
                      <span className={`text-[11px] font-medium ${mutedColor}`}>
                        داده‌های آزمایشی نمونه
                      </span>
                    </div>

                    {/* 1. Store Portal Interactive Sandbox */}
                    {activePortal === 'supermarket' && (
                      <div className="space-y-3.5 flex-1 flex flex-col justify-between">
                        <div className="space-y-2.5">
                          {SAMPLE_CATALOG_ITEMS.map((item) => {
                            const qty = sampleCart[item.id] || 0;
                            return (
                              <div
                                key={item.id}
                                className={`p-3 rounded-xl flex items-center justify-between gap-3 ${surfaceCard}`}
                              >
                                <div className="min-w-0">
                                  <div className={`text-xs sm:text-sm font-bold truncate ${headingColor}`}>
                                    {item.name}
                                  </div>
                                  <div className={`text-[11px] mt-0.5 flex flex-wrap items-center gap-2 ${mutedColor}`}>
                                    <span>{item.unit}</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="num-fa font-semibold text-blue-500">
                                      {item.unitPrice.toLocaleString('fa-IR')} تومان
                                    </span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    aria-label={`افزودن ${item.name}`}
                                    onClick={() =>
                                      setSampleCart((prev) => ({ ...prev, [item.id]: (prev[item.id] || 0) + 1 }))
                                    }
                                    className="w-8 h-8 rounded-lg bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center cursor-pointer transition-colors"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                  <span className={`w-6 text-center text-xs font-black num-fa ${headingColor}`}>
                                    {qty.toLocaleString('fa-IR')}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`کاهش ${item.name}`}
                                    onClick={() =>
                                      setSampleCart((prev) => ({
                                        ...prev,
                                        [item.id]: Math.max(0, (prev[item.id] || 0) - 1),
                                      }))
                                    }
                                    className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                                      isLight
                                        ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                                        : 'border-slate-700 text-slate-200 hover:bg-slate-800'
                                    }`}
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className={`p-3.5 rounded-xl space-y-2.5 ${surfaceCard}`}>
                          <button
                            type="button"
                            onClick={() => setSamplePickupDiscount((v) => !v)}
                            className="w-full flex items-center justify-between text-xs cursor-pointer"
                          >
                            <span className={`font-semibold ${bodyColor}`}>
                              اعمال تخفیف تحویل حضوری (۳٪)
                            </span>
                            <span
                              className={`font-bold ${
                                samplePickupDiscount ? 'text-emerald-500' : mutedColor
                              }`}
                            >
                              {samplePickupDiscount ? 'فعال' : 'غیرفعال'}
                            </span>
                          </button>
                          <div className={`pt-2 border-t flex items-center justify-between text-xs ${dividerColor}`}>
                            <span className={mutedColor}>
                              مجموع سبد ({sampleCartSummary.totalCartons.toLocaleString('fa-IR')} کارتن)
                            </span>
                            <span className={`text-sm font-black num-fa ${headingColor}`}>
                              {sampleCartSummary.netAmount.toLocaleString('fa-IR')} تومان
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 2. Visitor Portal Interactive Sandbox */}
                    {activePortal === 'visitor' && (
                      <div className="space-y-3 flex-1 flex flex-col justify-between">
                        <div className="space-y-2.5">
                          {SAMPLE_DELIVERIES.map((delivery) => {
                            const delivered = sampleDeliveryStatus[delivery.id] === 'delivered';
                            return (
                              <div
                                key={delivery.id}
                                className={`p-3 rounded-xl flex items-center justify-between gap-3 ${surfaceCard}`}
                              >
                                <div className="min-w-0">
                                  <div className={`text-xs sm:text-sm font-bold truncate ${headingColor}`}>
                                    {delivery.store}
                                  </div>
                                  <div className={`text-[11px] mt-0.5 flex flex-wrap items-center gap-2 ${mutedColor}`}>
                                    <span>{delivery.district}</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="num-fa">{delivery.cartons.toLocaleString('fa-IR')} کارتن</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="num-fa">{delivery.amount.toLocaleString('fa-IR')} تومان</span>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSampleDeliveryStatus((prev) => ({
                                      ...prev,
                                      [delivery.id]: delivered ? 'assigned' : 'delivered',
                                    }))
                                  }
                                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                    delivered
                                      ? 'bg-emerald-600/15 text-emerald-500 border border-emerald-500/30'
                                      : 'bg-blue-600 hover:bg-blue-500 text-white'
                                  }`}
                                >
                                  {delivered ? 'تحویل شد' : 'ثبت تحویل'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                        <div className={`p-3.5 rounded-xl flex items-center justify-between text-xs ${surfaceCard}`}>
                          <span className={bodyColor}>وضعیت مسیر امروز</span>
                          <span className={`font-black num-fa ${headingColor}`}>
                            {Object.values(sampleDeliveryStatus).filter((s) => s === 'delivered').length.toLocaleString('fa-IR')} از ۳ سفارش تحویل‌شده
                          </span>
                        </div>
                      </div>
                    )}

                    {/* 3. Admin & Financial Interactive Sandbox */}
                    {activePortal === 'admin' && (
                      <div className="space-y-3 flex-1 flex flex-col justify-between">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(
                            [
                              { key: 'all', label: 'همه چک‌ها' },
                              { key: 'pending', label: 'در جریان' },
                              { key: 'cleared', label: 'پاس‌شده' },
                              { key: 'returned', label: 'برگشتی' },
                            ] as const
                          ).map((tab) => (
                            <button
                              key={tab.key}
                              type="button"
                              onClick={() => setSampleChequeFilter(tab.key)}
                              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                                sampleChequeFilter === tab.key
                                  ? 'bg-blue-600 text-white'
                                  : `${surfaceCard} ${bodyColor}`
                              }`}
                            >
                              {tab.label}
                            </button>
                          ))}
                        </div>

                        <div className="space-y-2.5">
                          {filteredSampleCheques.map((cheque) => (
                            <div
                              key={cheque.id}
                              className={`p-3 rounded-xl flex items-center justify-between gap-3 ${surfaceCard}`}
                            >
                              <div className="min-w-0">
                                <div className={`text-xs sm:text-sm font-bold truncate ${headingColor}`}>
                                  {cheque.customer}
                                </div>
                                <div className={`text-[11px] mt-0.5 flex flex-wrap items-center gap-2 ${mutedColor}`}>
                                  <span>بانک {cheque.bank}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="num-fa">سررسید {cheque.due}</span>
                                </div>
                              </div>
                              <div className="text-left shrink-0">
                                <div className={`text-xs font-black num-fa ${headingColor}`}>
                                  {cheque.amount.toLocaleString('fa-IR')} تومان
                                </div>
                                <div
                                  className={`text-[11px] font-bold mt-0.5 ${
                                    cheque.status === 'cleared'
                                      ? 'text-emerald-500'
                                      : cheque.status === 'returned'
                                        ? 'text-rose-500'
                                        : 'text-amber-500'
                                  }`}
                                >
                                  {cheque.status === 'cleared'
                                    ? 'پاس‌شده'
                                    : cheque.status === 'returned'
                                      ? 'برگشتی'
                                      : 'در جریان'}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className={`p-3.5 rounded-xl flex items-center justify-between text-xs ${surfaceCard}`}>
                          <span className={mutedColor}>هشدار مشتریان غیرفعال ۳۰ روزه</span>
                          <span className="font-bold text-amber-500 num-fa">۳ فروشگاه نیازمند پیگیری</span>
                        </div>
                      </div>
                    )}

                    {/* 4. Warehouse Interactive Sandbox */}
                    {activePortal === 'warehouse' && (
                      <div className="space-y-3 flex-1 flex flex-col justify-between">
                        <div className={`p-4 rounded-xl space-y-3 ${surfaceCard}`}>
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <div className={`text-sm font-black ${headingColor}`}>
                                برگه بارگیری شماره ۴۱۲
                              </div>
                              <div className={`text-xs mt-0.5 ${mutedColor}`}>
                                ویزیتور: مسیر شمال · مجموع ۲۹ کارتن
                              </div>
                            </div>
                            <span
                              className={`text-xs font-bold ${
                                sampleBillApproved ? 'text-emerald-500' : 'text-amber-500'
                              }`}
                            >
                              {sampleBillApproved ? 'تایید و کسر موجودی شد' : 'در انتظار تایید انبار'}
                            </span>
                          </div>

                          <div className={`pt-3 border-t space-y-2 text-xs ${dividerColor}`}>
                            <div className="flex items-center justify-between">
                              <span className={bodyColor}>فیله مرغ منجمد</span>
                              <span className={`font-bold num-fa ${headingColor}`}>۱۴ کارتن</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className={bodyColor}>پنیر پیتزا موزارلا</span>
                              <span className={`font-bold num-fa ${headingColor}`}>۹ کارتن</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className={bodyColor}>ناگت مرغ سوخاری</span>
                              <span className={`font-bold num-fa ${headingColor}`}>۶ کارتن</span>
                            </div>
                          </div>

                          <div className="pt-2 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSampleBillApproved((v) => !v)}
                              className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                                sampleBillApproved
                                  ? `${surfaceSubtle} ${headingColor}`
                                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                              }`}
                            >
                              {sampleBillApproved ? (
                                <>
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  <span>بازنشانی نمونه</span>
                                </>
                              ) : (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>تایید خروج بار از سردخانه</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        <div className={`p-3.5 rounded-xl flex items-center justify-between text-xs ${surfaceCard}`}>
                          <span className={bodyColor}>موجودی نمونه فیله مرغ در سردخانه</span>
                          <span className={`font-black num-fa ${headingColor}`}>
                            {(sampleBillApproved ? 46 : 60).toLocaleString('fa-IR')} کارتن
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Asymmetric Bento Grid of Real Capabilities */}
        <section id="capabilities" className={`border-t py-14 sm:py-20 ${dividerColor}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div className="max-w-2xl">
                <div className={`text-xs font-semibold mb-2 ${mutedColor}`}>
                  امکانات فنی و عملیاتی آماده بهره‌برداری در بارفروش
                </div>
                <h2
                  className={`text-2xl sm:text-3xl font-black tracking-tight ${headingColor}`}
                  style={{ textWrap: 'balance' }}
                >
                  هر آنچه یک کسب‌وکار پخش و عمده‌فروشی برای حذف کاغذبازی نیاز دارد
                </h2>
              </div>
              <button
                type="button"
                onClick={() => scrollToSection('consultation', { focusForm: true })}
                className="text-xs sm:text-sm font-bold text-blue-500 hover:underline underline-offset-8 whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
              >
                انتخاب امکانات برای سایت اختصاصی شما ←
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {CAPABILITY_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <article
                    key={card.index}
                    className={`${card.span} rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors ${surfaceCard}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-4 mb-4">
                        <span className="text-sm font-black text-blue-500 num-fa">{card.index}</span>
                        <span
                          className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                            isLight ? 'bg-blue-50 text-blue-600' : 'bg-blue-500/10 text-blue-400'
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                        </span>
                      </div>
                      <h3 className={`text-lg sm:text-xl font-black mb-2.5 ${headingColor}`}>
                        {card.title}
                      </h3>
                      <p className={`text-sm leading-[1.85] ${bodyColor}`}>{card.summary}</p>
                    </div>
                    <div className={`pt-4 border-t text-xs font-medium ${dividerColor} ${mutedColor}`}>
                      {card.meta}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 4: Business Outcomes & Ownership Value */}
        <section id="outcomes" className={`border-t py-14 sm:py-20 ${dividerColor}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5">
                <div className={`text-xs font-semibold mb-2 ${mutedColor}`}>
                  چرا کسب‌وکارها بارفروش را انتخاب می‌کنند
                </div>
                <h2
                  className={`text-2xl sm:text-3xl font-black tracking-tight mb-4 leading-snug ${headingColor}`}
                  style={{ textWrap: 'balance' }}
                >
                  تفاوت داشتن یک سامانه اختصاصی با روش‌های سنتی و پیام‌رسانی
                </h2>
                <p className={`text-sm sm:text-base leading-relaxed mb-6 ${bodyColor}`}>
                  سفارش‌گیری در واتساپ، تماس تلفنی یا فایل‌های اکسل پراکنده باعث خطای قیمت، جا افتادن حواله و گم شدن حساب چک‌ها می‌شود. بارفروش همه مراحل را روی یک زیرساخت واحد، با دامنه و برند خود شما متمرکز می‌کند.
                </p>

                <div className={`rounded-2xl p-5 space-y-3.5 ${surfaceCard}`}>
                  <div className="flex items-center gap-3 text-sm">
                    <Layers className="w-4 h-4 text-blue-500 shrink-0" />
                    <span className={`font-bold ${headingColor}`}>مالکیت کامل با نام، لوگو و دامنه اختصاصی شما</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <BarChart3 className="w-4 h-4 text-blue-500 shrink-0" />
                    <span className={`font-bold ${headingColor}`}>دیتابیس مستقل و امن با تفکیک دسترسی ادمین، انبار و ویزیتور</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <MapPin className="w-4 h-4 text-blue-500 shrink-0" />
                    <span className={`font-bold ${headingColor}`}>تنظیم پویای عنوان مجموعه، لوگو، تخفیف‌ها و سربرگ فاکتور از پنل ادمین</span>
                  </div>
                </div>
              </div>

              {/* Clean Comparison Columns */}
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className={`rounded-2xl p-6 ${surfaceSubtle}`}>
                  <div className={`text-xs font-bold mb-4 ${mutedColor}`}>روش سنتی (تلفن، کاغذ و اکسل پراکنده)</div>
                  <ul className={`space-y-3.5 text-sm ${bodyColor}`}>
                    <li className="pb-3 border-b border-slate-500/15">
                      ثبت دستی سفارش‌ها و احتمال اشتباه در تعداد کارتن یا فی جدید کالا
                    </li>
                    <li className="pb-3 border-b border-slate-500/15">
                      نامشخص بودن بار واقعی خودروی ویزیتور و موجودی لحظه‌ای سردخانه
                    </li>
                    <li className="pb-3 border-b border-slate-500/15">
                      فراموشی سررسید چک‌ها، عدم کنترل سقف اعتبار و تاخیر در پیگیری بدهی
                    </li>
                    <li>
                      نبود سابقه خرید آنلاین برای مشتری و وابستگی کامل به ساعات کاری دفتر
                    </li>
                  </ul>
                </div>

                <div className={`rounded-2xl p-6 ${surfaceCard}`}>
                  <div className="text-xs font-bold mb-4 text-blue-500">با سامانه اختصاصی بارفروش</div>
                  <ul className={`space-y-3.5 text-sm ${headingColor}`}>
                    <li className="pb-3 border-b border-slate-500/15 flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-1" />
                      <span>ثبت سفارش ۲۴ ساعته توسط فروشگاه با قیمت، تخفیف و موجودی واقعی</span>
                    </li>
                    <li className="pb-3 border-b border-slate-500/15 flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-1" />
                      <span>برگه بارگیری دیجیتال، تایید انباردار و فاکتور محل برای ویزیتور</span>
                    </li>
                    <li className="pb-3 border-b border-slate-500/15 flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-1" />
                      <span>دفتر معین مالی، وضعیت چک‌ها، هشدار مشتریان غیرفعال ۳۰ روزه</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-1" />
                      <span>گزارش‌های اکسل، چاپ رسمی A4 و اعلان خودکار در تلگرام و ایتا</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: Interactive Consultation & Custom Setup Form */}
        <section id="consultation" className={`border-t py-14 sm:py-20 ${dividerColor}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className={`rounded-3xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 ${surfaceCard}`}>
              {/* Left Guidance Column */}
              <div className="lg:col-span-5 flex flex-col justify-between gap-6">
                <div>
                  <div className="text-xs font-bold text-blue-500 mb-2">
                    درخواست دمو و راه‌اندازی اختصاصی
                  </div>
                  <h2
                    className={`text-2xl sm:text-3xl font-black tracking-tight mb-4 leading-snug ${headingColor}`}
                    style={{ textWrap: 'balance' }}
                  >
                    می‌خواهید همین سامانه را با برند کسب‌وکار خودتان داشته باشید؟
                  </h2>
                  <p className={`text-sm leading-relaxed mb-6 ${bodyColor}`}>
                    ماژول‌های مورد نیاز مجموعه‌تان را انتخاب کنید و مشخصات تماس را بفرستید. تیم بارفروش دموی اختصاصی متناسب با صنف شما را ارائه می‌دهد و ساختار قیمت، انبار و فاکتور را طبق مدل کاری شما راه‌اندازی می‌کند.
                  </p>
                </div>

                <div className={`rounded-2xl p-5 space-y-3 ${surfaceSubtle}`}>
                  <div className={`text-xs font-bold ${headingColor}`}>مراحل راه‌اندازی پس از ثبت درخواست</div>
                  <ol className={`space-y-2.5 text-xs leading-relaxed ${bodyColor}`}>
                    <li>۱. برگزاری جلسه دموی آنلاین و بررسی جریان فروش و انبار شما</li>
                    <li>۲. تنظیم نام، لوگوی اختصاصی، دامین و اطلاعات فاکتور مجموعه</li>
                    <li>۳. ورود اطلاعات اولیه کالاها و مشتریان از اکسل و شروع کار تیم</li>
                  </ol>
                </div>
              </div>

              {/* Right Interactive Form Column */}
              <div className="lg:col-span-7">
                {submittedRequest ? (
                  <div className={`rounded-2xl p-6 sm:p-8 ${surfaceSubtle}`}>
                    <div className="flex items-center gap-3 mb-4">
                      <span className="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-6 h-6" />
                      </span>
                      <div>
                        <h3 className={`text-lg font-black ${headingColor}`}>
                          درخواست دمو و مشاوره با موفقیت ثبت شد
                        </h3>
                        <p className={`text-xs ${mutedColor}`}>
                          کد پیگیری: <span dir="ltr" className="font-mono font-bold">{submittedRequest.trackingCode}</span>
                        </p>
                      </div>
                    </div>

                    <p className={`text-sm leading-relaxed mb-5 ${bodyColor}`}>
                      {submittedRequest.contactName} عزیز، درخواست راه‌اندازی سامانه برای مجموعه{' '}
                      <strong className={headingColor}>{submittedRequest.businessName}</strong> ({submittedRequest.businessType}) ثبت گردید. هماهنگی جلسه دمو با شماره{' '}
                      <span dir="ltr" className="font-mono font-bold">{submittedRequest.phone}</span> انجام خواهد شد.
                    </p>

                    <div className={`rounded-xl p-4 mb-6 border ${dividerColor} ${isLight ? 'bg-white' : 'bg-[#101930]'}`}>
                      <div className={`text-xs font-bold mb-2 ${mutedColor}`}>ماژول‌های انتخاب‌شده:</div>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {submittedRequest.modules.map((m, idx) => (
                          <li key={idx} className={`flex items-center gap-2 ${headingColor}`}>
                            <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span>{m}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedRequest(null);
                        setContactName('');
                        setBusinessName('');
                        setPhone('');
                        setNotes('');
                      }}
                      className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                    >
                      ثبت درخواست جدید
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitConsultation} className="space-y-5" noValidate>
                    {/* Module Selection Grid */}
                    <div>
                      <label className={`block text-xs font-bold mb-2.5 ${headingColor}`}>
                        ۱. کدام بخش‌ها را برای کسب‌وکار خود نیاز دارید؟
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {SELECTABLE_MODULES.map((mod) => {
                          const checked = selectedModules.includes(mod.id);
                          return (
                            <button
                              key={mod.id}
                              type="button"
                              onClick={() => toggleModule(mod.id)}
                              className={`flex items-center gap-2.5 p-3 rounded-xl border text-right text-xs font-semibold transition-all cursor-pointer ${
                                checked
                                  ? isLight
                                    ? 'bg-blue-50 border-blue-500 text-blue-950'
                                    : 'bg-blue-600/15 border-blue-500 text-white'
                                  : isLight
                                    ? 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                                    : 'bg-[#0B1224] border-slate-700/60 text-slate-300 hover:border-slate-600'
                              }`}
                            >
                              <span
                                className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                                  checked
                                    ? 'bg-blue-600 border-blue-600 text-white'
                                    : 'border-slate-400/60'
                                }`}
                              >
                                {checked && <Check className="w-3 h-3" />}
                              </span>
                              <span className="leading-snug">{mod.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Input Fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="lead-name" className={`block text-xs font-bold mb-1.5 ${headingColor}`}>
                          نام و نام خانوادگی
                        </label>
                        <input
                          id="lead-name"
                          ref={nameInputRef}
                          type="text"
                          value={contactName}
                          onChange={(e) => {
                            setContactName(e.target.value);
                            setFormError('');
                          }}
                          placeholder="مثلاً: علی محمدی"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition ${
                            isLight
                              ? 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                              : 'bg-[#0B1224] border-slate-700 text-white placeholder:text-slate-500'
                          }`}
                        />
                      </div>

                      <div>
                        <label htmlFor="lead-business" className={`block text-xs font-bold mb-1.5 ${headingColor}`}>
                          نام کسب‌وکار یا برند
                        </label>
                        <input
                          id="lead-business"
                          type="text"
                          value={businessName}
                          onChange={(e) => {
                            setBusinessName(e.target.value);
                            setFormError('');
                          }}
                          placeholder="مثلاً: پخش مواد غذایی البرز"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition ${
                            isLight
                              ? 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                              : 'bg-[#0B1224] border-slate-700 text-white placeholder:text-slate-500'
                          }`}
                        />
                      </div>

                      <div>
                        <label htmlFor="lead-phone" className={`block text-xs font-bold mb-1.5 ${headingColor}`}>
                          شماره موبایل (جهت هماهنگی دمو)
                        </label>
                        <input
                          id="lead-phone"
                          type="tel"
                          inputMode="tel"
                          dir="ltr"
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value);
                            setFormError('');
                          }}
                          placeholder="09123456789"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition ${
                            isLight
                              ? 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                              : 'bg-[#0B1224] border-slate-700 text-white placeholder:text-slate-500'
                          }`}
                        />
                      </div>

                      <div>
                        <label htmlFor="lead-type" className={`block text-xs font-bold mb-1.5 ${headingColor}`}>
                          حوزه فعالیت کسب‌وکار
                        </label>
                        <select
                          id="lead-type"
                          value={businessType}
                          onChange={(e) => setBusinessType(e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition ${
                            isLight
                              ? 'bg-white border-slate-300 text-slate-900'
                              : 'bg-[#0B1224] border-slate-700 text-white'
                          }`}
                        >
                          {BUSINESS_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="lead-notes" className={`block text-xs font-bold mb-1.5 ${headingColor}`}>
                        توضیحات یا نیاز اختصاصی (اختیاری)
                      </label>
                      <textarea
                        id="lead-notes"
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="تعداد ویزیتورها، مشتریان تقریبی یا قابلیت خاصی که مد نظر دارید..."
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition ${
                          isLight
                            ? 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                            : 'bg-[#0B1224] border-slate-700 text-white placeholder:text-slate-500'
                        }`}
                      />
                    </div>

                    {formError && (
                      <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{formError}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-md shadow-blue-600/20"
                      >
                        <span>ثبت درخواست دمو و مشاوره</span>
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <span className={`text-xs ${mutedColor}`}>
                        انتخاب {selectedModules.length.toLocaleString('fa-IR')} ماژول فعال
                      </span>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className={`border-t py-8 ${dividerColor}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <img
              src={appLogo}
              alt="بارفروش"
              className="w-8 h-8 rounded-lg object-contain bg-slate-900 p-0.5 shrink-0"
              referrerPolicy="no-referrer"
            />
            <div>
              <div className={`text-sm font-black ${headingColor}`}>
                بارفروش — زیرساخت فروش عمده، پخش مویرگی و انبارداری
              </div>
              <div className={`text-xs ${mutedColor}`}>
                طراحی‌شده برای راه‌اندازی وب‌سایت و اپلیکیشن اختصاصی شرکت‌های پخش و عمده‌فروشان
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => scrollToSection('portals')}
              className={`${bodyColor} hover:text-blue-500 cursor-pointer`}
            >
              پیش‌نمایش پنل‌ها
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('capabilities')}
              className={`${bodyColor} hover:text-blue-500 cursor-pointer`}
            >
              قابلیت‌ها
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('outcomes')}
              className={`${bodyColor} hover:text-blue-500 cursor-pointer`}
            >
              مزایا
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('consultation', { focusForm: true })}
              className={`${bodyColor} hover:text-blue-500 cursor-pointer`}
            >
              درخواست دمو
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
