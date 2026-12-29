// The app's icons: Tabler line icons, the same set as Catalyst AI (December 2026).
//
// Pages import icons from here under the names they always used (the names of
// lucide-react, the earlier set), so nothing else had to change:
//   import { Users, Plus } from '@/components/icons';
// Each name is a Tabler icon that takes the same props: size, className, color
// and strokeWidth (Tabler calls it "stroke"; the default here is 1.8, the
// lighter line Catalyst uses). To add an icon, pick its Tabler twin at
// tabler.io/icons and add a line below.
import { forwardRef, type ForwardRefExoticComponent, type RefAttributes, type SVGProps } from 'react';
import {
  IconActivity,
  IconAdjustments,
  IconAlarm,
  IconAlertCircle,
  IconAlertOctagon,
  IconAlertTriangle,
  IconArchive,
  IconArrowBackUp,
  IconArrowBarToDown,
  IconArrowDown,
  IconArrowDownRight,
  IconArrowLeft,
  IconArrowRight,
  IconArrowUpRight,
  IconArrowsLeftRight,
  IconArrowsRightLeft,
  IconArrowsShuffle,
  IconAward,
  IconBan,
  IconBed,
  IconBolt,
  IconBook,
  IconBook2,
  IconBookUpload,
  IconBooks,
  IconBriefcase,
  IconBuilding,
  IconBuildingBank,
  IconBuildingCommunity,
  IconBulb,
  IconBulbOff,
  IconCalendar,
  IconCalendarCheck,
  IconCalendarMonth,
  IconCalendarOff,
  IconCalendarTime,
  IconCalendarWeek,
  IconCamera,
  IconCameraOff,
  IconCameraRotate,
  IconCar,
  IconChartBar,
  IconChartPie,
  IconCheck,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronUp,
  IconCircle,
  IconCircleArrowDown,
  IconCircleArrowUp,
  IconCircleCheck,
  IconCircleX,
  IconClipboard,
  IconClipboardCheck,
  IconClipboardList,
  IconClock,
  IconClockHour3,
  IconCloudUpload,
  IconCoffee,
  IconCopy,
  IconCpu,
  IconCreditCard,
  IconDatabase,
  IconDeviceDesktop,
  IconDeviceFloppy,
  IconDeviceMobile,
  IconDots,
  IconDotsVertical,
  IconDownload,
  IconDroplets,
  IconEdit,
  IconEye,
  IconEyeOff,
  IconFaceId,
  IconFeather,
  IconFileAnalytics,
  IconFileCheck,
  IconFileDownload,
  IconFileSearch,
  IconFileSpreadsheet,
  IconFileText,
  IconFileUnknown,
  IconFileUpload,
  IconFileX,
  IconFilter,
  IconFlask,
  IconFolderOpen,
  IconGripVertical,
  IconHash,
  IconHeartHandshake,
  IconHeartbeat,
  IconHelpCircle,
  IconHistory,
  IconHome,
  IconInfoCircle,
  IconKey,
  IconLayoutDashboard,
  IconLayoutGrid,
  IconLayoutList,
  IconLayoutSidebar,
  IconLifebuoy,
  IconList,
  IconListCheck,
  IconListTree,
  IconLoader,
  IconLoader2,
  IconLock,
  IconLockOpen,
  IconLogout,
  IconMail,
  IconMapPin,
  IconMenu2,
  IconMessage,
  IconMessageCircle,
  IconMinus,
  IconNotebook,
  IconPackage,
  IconPackageExport,
  IconPackageImport,
  IconPencil,
  IconPhone,
  IconPhotoPlus,
  IconPhotoUp,
  IconPlane,
  IconPlayerPlay,
  IconPlayerTrackNext,
  IconPlugConnected,
  IconPlugOff,
  IconPlus,
  IconPointFilled,
  IconPower,
  IconPrinter,
  IconReceipt,
  IconRefresh,
  IconRocket,
  IconRotateClockwise,
  IconRotateClockwise2,
  IconScale,
  IconSchool,
  IconScript,
  IconSearch,
  IconSend,
  IconSettings,
  IconShield,
  IconShieldCheck,
  IconShieldExclamation,
  IconShieldOff,
  IconShieldX,
  IconSignature,
  IconSparkles,
  IconSpeakerphone,
  IconSquare,
  IconSquareCheck,
  IconStack2,
  IconStar,
  IconSun,
  IconTable,
  IconTarget,
  IconTemplate,
  IconTool,
  IconTrash,
  IconTrendingDown,
  IconTrendingUp,
  IconTrophy,
  IconUpload,
  IconUser,
  IconUserCheck,
  IconUserCog,
  IconUserMinus,
  IconUserPlus,
  IconUserX,
  IconUsers,
  IconVolume,
  IconVolumeOff,
  IconWallet,
  IconWand,
  IconWorld,
  IconX,
  type TablerIcon,
} from '@tabler/icons-react';

export interface LucideProps extends Omit<SVGProps<SVGSVGElement>, 'ref' | 'stroke'> {
  size?: number | string;
  strokeWidth?: number | string;
  /** Kept for old call sites; Tabler lines already keep their width. */
  absoluteStrokeWidth?: boolean;
  color?: string;
}
export type LucideIcon = ForwardRefExoticComponent<LucideProps & RefAttributes<SVGSVGElement>>;

function wrap(Tabler: TablerIcon, name: string): LucideIcon {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const C = forwardRef<SVGSVGElement, LucideProps>(({ strokeWidth = 1.8, absoluteStrokeWidth, ...props }, ref) => (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Tabler ref={ref as any} stroke={Number(strokeWidth)} {...(props as any)} />
  ));
  C.displayName = name;
  return C;
}

export const Activity = wrap(IconActivity, 'Activity');
export const AlarmClock = wrap(IconAlarm, 'AlarmClock');
export const AlertCircle = wrap(IconAlertCircle, 'AlertCircle');
export const AlertOctagon = wrap(IconAlertOctagon, 'AlertOctagon');
export const AlertTriangle = wrap(IconAlertTriangle, 'AlertTriangle');
export const Archive = wrap(IconArchive, 'Archive');
export const ArrowDown = wrap(IconArrowDown, 'ArrowDown');
export const ArrowDownCircle = wrap(IconCircleArrowDown, 'ArrowDownCircle');
export const ArrowDownRight = wrap(IconArrowDownRight, 'ArrowDownRight');
export const ArrowDownToLine = wrap(IconArrowBarToDown, 'ArrowDownToLine');
export const ArrowLeft = wrap(IconArrowLeft, 'ArrowLeft');
export const ArrowLeftRight = wrap(IconArrowsLeftRight, 'ArrowLeftRight');
export const ArrowRight = wrap(IconArrowRight, 'ArrowRight');
export const ArrowRightLeft = wrap(IconArrowsRightLeft, 'ArrowRightLeft');
export const ArrowUpCircle = wrap(IconCircleArrowUp, 'ArrowUpCircle');
export const ArrowUpRight = wrap(IconArrowUpRight, 'ArrowUpRight');
export const Award = wrap(IconAward, 'Award');
export const Ban = wrap(IconBan, 'Ban');
export const BarChart3 = wrap(IconChartBar, 'BarChart3');
export const BedDouble = wrap(IconBed, 'BedDouble');
export const Book = wrap(IconBook, 'Book');
export const BookOpen = wrap(IconBook2, 'BookOpen');
export const BookOpenCheck = wrap(IconBookUpload, 'BookOpenCheck');
export const Briefcase = wrap(IconBriefcase, 'Briefcase');
export const Building2 = wrap(IconBuilding, 'Building2');
export const Calendar = wrap(IconCalendar, 'Calendar');
export const CalendarCheck = wrap(IconCalendarCheck, 'CalendarCheck');
export const CalendarClock = wrap(IconCalendarTime, 'CalendarClock');
export const CalendarDays = wrap(IconCalendarMonth, 'CalendarDays');
export const CalendarOff = wrap(IconCalendarOff, 'CalendarOff');
export const CalendarRange = wrap(IconCalendarWeek, 'CalendarRange');
export const Camera = wrap(IconCamera, 'Camera');
export const CameraOff = wrap(IconCameraOff, 'CameraOff');
export const Car = wrap(IconCar, 'Car');
export const Check = wrap(IconCheck, 'Check');
export const CheckCircle = wrap(IconCircleCheck, 'CheckCircle');
export const CheckCircle2 = wrap(IconCircleCheck, 'CheckCircle2');
export const CheckSquare = wrap(IconSquareCheck, 'CheckSquare');
export const ChevronDown = wrap(IconChevronDown, 'ChevronDown');
export const ChevronLeft = wrap(IconChevronLeft, 'ChevronLeft');
export const ChevronRight = wrap(IconChevronRight, 'ChevronRight');
export const ChevronUp = wrap(IconChevronUp, 'ChevronUp');
export const Circle = wrap(IconCircle, 'Circle');
export const ClipboardCheck = wrap(IconClipboardCheck, 'ClipboardCheck');
export const ClipboardList = wrap(IconClipboardList, 'ClipboardList');
export const ClipboardPaste = wrap(IconClipboard, 'ClipboardPaste');
export const Clock = wrap(IconClock, 'Clock');
export const Clock3 = wrap(IconClockHour3, 'Clock3');
export const Coffee = wrap(IconCoffee, 'Coffee');
export const Copy = wrap(IconCopy, 'Copy');
export const Cpu = wrap(IconCpu, 'Cpu');
export const CreditCard = wrap(IconCreditCard, 'CreditCard');
export const Database = wrap(IconDatabase, 'Database');
export const Dot = wrap(IconPointFilled, 'Dot');
export const Download = wrap(IconDownload, 'Download');
export const Droplets = wrap(IconDroplets, 'Droplets');
export const Edit = wrap(IconEdit, 'Edit');
export const Edit3 = wrap(IconPencil, 'Edit3');
export const Eye = wrap(IconEye, 'Eye');
export const EyeOff = wrap(IconEyeOff, 'EyeOff');
export const FastForward = wrap(IconPlayerTrackNext, 'FastForward');
export const Feather = wrap(IconFeather, 'Feather');
export const FileBarChart = wrap(IconFileAnalytics, 'FileBarChart');
export const FileCheck2 = wrap(IconFileCheck, 'FileCheck2');
export const FileDown = wrap(IconFileDownload, 'FileDown');
export const FileQuestion = wrap(IconFileUnknown, 'FileQuestion');
export const FileSearch = wrap(IconFileSearch, 'FileSearch');
export const FileSpreadsheet = wrap(IconFileSpreadsheet, 'FileSpreadsheet');
export const FileText = wrap(IconFileText, 'FileText');
export const FileUp = wrap(IconFileUpload, 'FileUp');
export const FileX = wrap(IconFileX, 'FileX');
export const Filter = wrap(IconFilter, 'Filter');
export const Flashlight = wrap(IconBulb, 'Flashlight');
export const FlashlightOff = wrap(IconBulbOff, 'FlashlightOff');
export const FlaskConical = wrap(IconFlask, 'FlaskConical');
export const FolderOpen = wrap(IconFolderOpen, 'FolderOpen');
export const Globe = wrap(IconWorld, 'Globe');
export const GraduationCap = wrap(IconSchool, 'GraduationCap');
export const Grid = wrap(IconLayoutGrid, 'Grid');
export const GripVertical = wrap(IconGripVertical, 'GripVertical');
export const HandHeart = wrap(IconHeartHandshake, 'HandHeart');
export const Hash = wrap(IconHash, 'Hash');
export const HeartHandshake = wrap(IconHeartHandshake, 'HeartHandshake');
export const HeartPulse = wrap(IconHeartbeat, 'HeartPulse');
export const HelpCircle = wrap(IconHelpCircle, 'HelpCircle');
export const History = wrap(IconHistory, 'History');
export const Home = wrap(IconHome, 'Home');
export const ImagePlus = wrap(IconPhotoPlus, 'ImagePlus');
export const ImageUp = wrap(IconPhotoUp, 'ImageUp');
export const Info = wrap(IconInfoCircle, 'Info');
export const Key = wrap(IconKey, 'Key');
export const KeyRound = wrap(IconKey, 'KeyRound');
export const Landmark = wrap(IconBuildingBank, 'Landmark');
export const Layers = wrap(IconStack2, 'Layers');
export const LayoutDashboard = wrap(IconLayoutDashboard, 'LayoutDashboard');
export const LayoutList = wrap(IconLayoutList, 'LayoutList');
export const LayoutTemplate = wrap(IconTemplate, 'LayoutTemplate');
export const Library = wrap(IconBooks, 'Library');
export const LifeBuoy = wrap(IconLifebuoy, 'LifeBuoy');
export const Lightbulb = wrap(IconBulb, 'Lightbulb');
export const List = wrap(IconList, 'List');
export const ListChecks = wrap(IconListCheck, 'ListChecks');
export const ListTree = wrap(IconListTree, 'ListTree');
export const Loader = wrap(IconLoader, 'Loader');
export const Loader2 = wrap(IconLoader2, 'Loader2');
export const Lock = wrap(IconLock, 'Lock');
export const LogOut = wrap(IconLogout, 'LogOut');
export const Mail = wrap(IconMail, 'Mail');
export const MapPin = wrap(IconMapPin, 'MapPin');
export const Megaphone = wrap(IconSpeakerphone, 'Megaphone');
export const Menu = wrap(IconMenu2, 'Menu');
export const MessageCircle = wrap(IconMessageCircle, 'MessageCircle');
export const MessageSquare = wrap(IconMessage, 'MessageSquare');
export const Minus = wrap(IconMinus, 'Minus');
export const MonitorPlay = wrap(IconDeviceDesktop, 'MonitorPlay');
export const MoreHorizontal = wrap(IconDots, 'MoreHorizontal');
export const MoreVertical = wrap(IconDotsVertical, 'MoreVertical');
export const NotebookPen = wrap(IconNotebook, 'NotebookPen');
export const Package = wrap(IconPackage, 'Package');
export const PackageCheck = wrap(IconPackageExport, 'PackageCheck');
export const PackagePlus = wrap(IconPackageImport, 'PackagePlus');
export const PanelLeft = wrap(IconLayoutSidebar, 'PanelLeft');
export const PenLine = wrap(IconSignature, 'PenLine');
export const Pencil = wrap(IconPencil, 'Pencil');
export const Phone = wrap(IconPhone, 'Phone');
export const PieChart = wrap(IconChartPie, 'PieChart');
export const Plane = wrap(IconPlane, 'Plane');
export const Play = wrap(IconPlayerPlay, 'Play');
export const PlugZap = wrap(IconPlugConnected, 'PlugZap');
export const Plus = wrap(IconPlus, 'Plus');
export const Power = wrap(IconPower, 'Power');
export const PowerOff = wrap(IconPlugOff, 'PowerOff');
export const Printer = wrap(IconPrinter, 'Printer');
export const Receipt = wrap(IconReceipt, 'Receipt');
export const RefreshCw = wrap(IconRefresh, 'RefreshCw');
export const Rocket = wrap(IconRocket, 'Rocket');
export const RotateCcw = wrap(IconRotateClockwise2, 'RotateCcw');
export const RotateCw = wrap(IconRotateClockwise, 'RotateCw');
export const Save = wrap(IconDeviceFloppy, 'Save');
export const Scale = wrap(IconScale, 'Scale');
export const ScanFace = wrap(IconFaceId, 'ScanFace');
export const School = wrap(IconBuildingCommunity, 'School');
export const ScrollText = wrap(IconScript, 'ScrollText');
export const Search = wrap(IconSearch, 'Search');
export const Send = wrap(IconSend, 'Send');
export const Settings = wrap(IconSettings, 'Settings');
export const Shield = wrap(IconShield, 'Shield');
export const ShieldAlert = wrap(IconShieldExclamation, 'ShieldAlert');
export const ShieldCheck = wrap(IconShieldCheck, 'ShieldCheck');
export const ShieldOff = wrap(IconShieldOff, 'ShieldOff');
export const ShieldX = wrap(IconShieldX, 'ShieldX');
export const Shuffle = wrap(IconArrowsShuffle, 'Shuffle');
export const SlidersHorizontal = wrap(IconAdjustments, 'SlidersHorizontal');
export const Smartphone = wrap(IconDeviceMobile, 'Smartphone');
export const Sparkles = wrap(IconSparkles, 'Sparkles');
export const Square = wrap(IconSquare, 'Square');
export const Star = wrap(IconStar, 'Star');
export const Sun = wrap(IconSun, 'Sun');
export const SwitchCamera = wrap(IconCameraRotate, 'SwitchCamera');
export const Table2 = wrap(IconTable, 'Table2');
export const Target = wrap(IconTarget, 'Target');
export const Trash2 = wrap(IconTrash, 'Trash2');
export const TrendingDown = wrap(IconTrendingDown, 'TrendingDown');
export const TrendingUp = wrap(IconTrendingUp, 'TrendingUp');
export const Trophy = wrap(IconTrophy, 'Trophy');
export const Undo2 = wrap(IconArrowBackUp, 'Undo2');
export const Unlock = wrap(IconLockOpen, 'Unlock');
export const Upload = wrap(IconUpload, 'Upload');
export const UploadCloud = wrap(IconCloudUpload, 'UploadCloud');
export const User = wrap(IconUser, 'User');
export const UserCheck = wrap(IconUserCheck, 'UserCheck');
export const UserCog = wrap(IconUserCog, 'UserCog');
export const UserMinus = wrap(IconUserMinus, 'UserMinus');
export const UserPlus = wrap(IconUserPlus, 'UserPlus');
export const UserRound = wrap(IconUser, 'UserRound');
export const UserX = wrap(IconUserX, 'UserX');
export const Users = wrap(IconUsers, 'Users');
export const Volume2 = wrap(IconVolume, 'Volume2');
export const VolumeX = wrap(IconVolumeOff, 'VolumeX');
export const Wallet = wrap(IconWallet, 'Wallet');
export const Wand2 = wrap(IconWand, 'Wand2');
export const Wrench = wrap(IconTool, 'Wrench');
export const X = wrap(IconX, 'X');
export const XCircle = wrap(IconCircleX, 'XCircle');
export const Zap = wrap(IconBolt, 'Zap');
