import type { CSSProperties, ComponentType } from "react";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faHands,
  faStop,
  faUniversalAccess,
  faVolumeHigh,
  faArrowDown,
  faArrowLeft,
  faArrowRight,
  faArrowUp,
  faArrowsUpDown,
  faAward,
  faBars,
  faBell,
  faBolt,
  faBookBookmark,
  faBookOpen,
  faBookOpenReader,
  faBrain,
  faBuilding,
  faCalendar,
  faCalendarDay,
  faCalendarDays,
  faCalendarWeek,
  faChartBar,
  faChartColumn,
  faChartPie,
  faCheck,
  faCheckDouble,
  faChevronDown,
  faChevronLeft,
  faChevronRight,
  faCircle,
  faCircleArrowRight,
  faCircleCheck,
  faCircleDot,
  faCircleExclamation,
  faCircleInfo,
  faCircleXmark,
  faClipboardList,
  faClock,
  faClockRotateLeft,
  faCopy,
  faDatabase,
  faDesktop,
  faDownload,
  faEye,
  faEyeSlash,
  faFileArrowDown,
  faFileCircleExclamation,
  faFileExcel,
  faFileLines,
  faFileSignature,
  faFilter,
  faFlag,
  faFloppyDisk,
  faForwardStep,
  faGaugeHigh,
  faGlobe,
  faGraduationCap,
  faHandHoldingHeart,
  faHandshake,
  faHashtag,
  faHouse,
  faInbox,
  faKey,
  faLayerGroup,
  faLightbulb,
  faLink,
  faLocationDot,
  faLock,
  faMagnifyingGlass,
  faEnvelope,
  faMessage,
  faMobileScreenButton,
  faPaperPlane,
  faPen,
  faPenToSquare,
  faPlay,
  faPlus,
  faRightFromBracket,
  faRightToBracket,
  faRotateLeft,
  faRotateRight,
  faShield,
  faShieldHalved,
  faSpinner,
  faTable,
  faTableCellsLarge,
  faTag,
  faTerminal,
  faToggleOff,
  faToggleOn,
  faTrashCan,
  faArrowTrendDown,
  faArrowTrendUp,
  faTriangleExclamation,
  faUpRightFromSquare,
  faUpload,
  faUser,
  faUserCheck,
  faUserGear,
  faUserPlus,
  faUsers,
  faVideo,
  faWandMagicSparkles,
  faWifi,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";

export interface LucideProps {
  size?: number | string;
  color?: string;
  className?: string;
  style?: CSSProperties;
  strokeWidth?: number | string;
  fill?: string;
  absoluteStrokeWidth?: boolean;
  "aria-hidden"?: boolean | "true" | "false";
  title?: string;
}

export type LucideIcon = ComponentType<LucideProps>;

function createFaIcon(definition: IconDefinition): LucideIcon {
  function FaIcon({
    size = 16,
    color,
    className = "",
    style,
    "aria-hidden": ariaHidden = true,
    title,
  }: LucideProps) {
    const dim = typeof size === "number" ? `${size}px` : size;
    return (
      <FontAwesomeIcon
        icon={definition}
        fixedWidth
        aria-hidden={ariaHidden}
        title={title}
        className={`inline-block shrink-0 ${className}`.trim()}
        style={{
          width: dim,
          height: dim,
          fontSize: dim,
          color: color ?? style?.color,
          ...style,
        }}
      />
    );
  }
  return FaIcon;
}

// ── Mapeamento padronizado de todos os ícones do SIGEP-IFSC (Font Awesome Solid) ──

export const AlertCircle = createFaIcon(faCircleExclamation);
export const AlertTriangle = createFaIcon(faTriangleExclamation);
export const ArrowDown = createFaIcon(faArrowDown);
export const ArrowLeft = createFaIcon(faArrowLeft);
export const ArrowRight = createFaIcon(faArrowRight);
export const ArrowRightCircle = createFaIcon(faCircleArrowRight);
export const ArrowUp = createFaIcon(faArrowUp);
export const ArrowUpDown = createFaIcon(faArrowsUpDown);
export const Award = createFaIcon(faAward);
export const BarChart2 = createFaIcon(faChartBar);
export const BarChart3 = createFaIcon(faChartColumn);
export const Bell = createFaIcon(faBell);
export const BookMarked = createFaIcon(faBookBookmark);
export const BookOpen = createFaIcon(faBookOpen);
export const BookOpenCheck = createFaIcon(faBookOpenReader);
export const Brain = createFaIcon(faBrain);
export const Building2 = createFaIcon(faBuilding);
export const Calendar = createFaIcon(faCalendar);
export const CalendarClock = createFaIcon(faCalendarDay);
export const CalendarDays = createFaIcon(faCalendarDays);
export const CalendarRange = createFaIcon(faCalendarWeek);
export const Check = createFaIcon(faCheck);
export const CheckCheck = createFaIcon(faCheckDouble);
export const CheckCircle = createFaIcon(faCircleCheck);
export const CheckCircle2 = createFaIcon(faCircleCheck);
export const ChevronDown = createFaIcon(faChevronDown);
export const ChevronLeft = createFaIcon(faChevronLeft);
export const ChevronRight = createFaIcon(faChevronRight);
export const Circle = createFaIcon(faCircle);
export const CircleDot = createFaIcon(faCircleDot);
export const ClipboardList = createFaIcon(faClipboardList);
export const Clock = createFaIcon(faClock);
export const Command = createFaIcon(faTerminal);
export const Copy = createFaIcon(faCopy);
export const Database = createFaIcon(faDatabase);
export const Download = createFaIcon(faDownload);
export const Edit2 = createFaIcon(faPenToSquare);
export const ExternalLink = createFaIcon(faUpRightFromSquare);
export const Eye = createFaIcon(faEye);
export const EyeOff = createFaIcon(faEyeSlash);
export const FileDown = createFaIcon(faFileArrowDown);
export const FileSignature = createFaIcon(faFileSignature);
export const FileSpreadsheet = createFaIcon(faFileExcel);
export const FileText = createFaIcon(faFileLines);
export const FileWarning = createFaIcon(faFileCircleExclamation);
export const Filter = createFaIcon(faFilter);
export const Flag = createFaIcon(faFlag);
export const Globe = createFaIcon(faGlobe);
export const GraduationCap = createFaIcon(faGraduationCap);
export const Hash = createFaIcon(faHashtag);
export const HandHeart = createFaIcon(faHandHoldingHeart);
export const HeartHandshake = createFaIcon(faHandshake);
export const History = createFaIcon(faClockRotateLeft);
export const Home = createFaIcon(faHouse);
export const Inbox = createFaIcon(faInbox);
export const Info = createFaIcon(faCircleInfo);
export const KeyRound = createFaIcon(faKey);
export const Layers = createFaIcon(faLayerGroup);
export const LayoutDashboard = createFaIcon(faGaugeHigh);
export const LayoutGrid = createFaIcon(faTableCellsLarge);
export const Lightbulb = createFaIcon(faLightbulb);
export const Link2 = createFaIcon(faLink);
export const Loader2 = createFaIcon(faSpinner);
export const Lock = createFaIcon(faLock);
export const LogIn = createFaIcon(faRightToBracket);
export const LogOut = createFaIcon(faRightFromBracket);
export const Mail = createFaIcon(faEnvelope);
export const MapPin = createFaIcon(faLocationDot);
export const Menu = createFaIcon(faBars);
export const MessageSquare = createFaIcon(faMessage);
export const MessageSquareText = createFaIcon(faMessage);
export const Monitor = createFaIcon(faDesktop);
export const MonitorSmartphone = createFaIcon(faMobileScreenButton);
export const Pencil = createFaIcon(faPen);
export const PieChart = createFaIcon(faChartPie);
export const Play = createFaIcon(faPlay);
export const Plus = createFaIcon(faPlus);
export const RefreshCw = createFaIcon(faRotateRight);
export const RotateCcw = createFaIcon(faRotateLeft);
export const Save = createFaIcon(faFloppyDisk);
export const Search = createFaIcon(faMagnifyingGlass);
export const Send = createFaIcon(faPaperPlane);
export const Shield = createFaIcon(faShield);
export const ShieldAlert = createFaIcon(faShieldHalved);
export const ShieldCheck = createFaIcon(faShieldHalved);
export const SkipForward = createFaIcon(faForwardStep);
export const Sparkles = createFaIcon(faWandMagicSparkles);
export const Table2 = createFaIcon(faTable);
export const Tag = createFaIcon(faTag);
export const ToggleLeft = createFaIcon(faToggleOff);
export const ToggleRight = createFaIcon(faToggleOn);
export const Trash2 = createFaIcon(faTrashCan);
export const TrendingDown = createFaIcon(faArrowTrendDown);
export const TrendingUp = createFaIcon(faArrowTrendUp);
export const Undo2 = createFaIcon(faRotateLeft);
export const Upload = createFaIcon(faUpload);
export const User = createFaIcon(faUser);
export const UserCheck = createFaIcon(faUserCheck);
export const UserCog = createFaIcon(faUserGear);
export const UserPlus = createFaIcon(faUserPlus);
export const Users = createFaIcon(faUsers);
export const Video = createFaIcon(faVideo);
export const WifiOff = createFaIcon(faWifi);
export const X = createFaIcon(faXmark);
export const XCircle = createFaIcon(faCircleXmark);
export const Zap = createFaIcon(faBolt);
export const Accessibility = createFaIcon(faUniversalAccess);
export const HandsLibras = createFaIcon(faHands);
export const Square = createFaIcon(faStop);
export const Volume2 = createFaIcon(faVolumeHigh);
