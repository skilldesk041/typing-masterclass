import React, { useMemo, useState } from "react";
import {
  BarChart3,
  Car,
  Crosshair,
  Flame,
  Gamepad2,
  Layers,
  LayoutGrid,
  Play,
  Rocket,
  Signal,
  Skull,
  Star,
  Swords,
  Target,
  Timer,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLanguage } from "@/contexts/LanguageContext";
import { useStudent } from "@/contexts/StudentContext";
import { getProgressData } from "@/lib/progressTracker";
import {
  FallingWordsArt,
  SpaceTypingArt,
  SpeedRaceArt,
  WordMarathonArt,
  WordShooterArt,
  ZombieTypingArt,
} from "@/components/games/GameIllustrations";

type GameCategory = "all" | "speed" | "word" | "challenge" | "multiplayer" | "special";
type LeaderboardTab = "today" | "week" | "all";

interface GamesHubProps {
  onSelectGame: (gameId: string) => void;
}

interface GameMeta {
  id: string;
  title: string;
  titleHi: string;
  badge: string;
  badgeHi: string;
  description: string;
  descriptionHi: string;
  plays: string;
  rating: string;
  difficulty: "Easy" | "Medium" | "Hard";
  difficultyHi: string;
  categories: GameCategory[];
  icon: React.ComponentType<{ className?: string }>;
  art: React.ComponentType<{ className?: string }>;
}

const GAMES_LIST: GameMeta[] = [
  {
    id: "falling-words",
    title: "Falling Words",
    titleHi: "गिरते शब्द",
    badge: "Arcade",
    badgeHi: "आर्केड",
    description: "Words fall from the top. Type them quickly before they reach the bottom.",
    descriptionHi: "ऊपर से शब्द गिरते हैं। नीचे पहुँचने से पहले उन्हें तेजी से टाइप करें।",
    plays: "12.4K Plays",
    rating: "4.8",
    difficulty: "Easy",
    difficultyHi: "आसान",
    categories: ["all", "word", "special"],
    icon: BarChart3,
    art: FallingWordsArt,
  },
  {
    id: "speed-race",
    title: "Speed Race",
    titleHi: "स्पीड रेस",
    badge: "Racing",
    badgeHi: "रेसिंग",
    description: "Type fast to move your car forward. Complete laps and beat your time.",
    descriptionHi: "अपनी कार को आगे बढ़ाने के लिए तेज टाइप करें और समय का रिकॉर्ड तोड़ें।",
    plays: "9.8K Plays",
    rating: "4.7",
    difficulty: "Medium",
    difficultyHi: "मध्यम",
    categories: ["all", "speed", "multiplayer"],
    icon: Car,
    art: SpeedRaceArt,
  },
  {
    id: "word-shooter",
    title: "Word Shooter",
    titleHi: "वर्ड शूटर",
    badge: "Action",
    badgeHi: "एक्शन",
    description: "Type words to shoot them down before they disappear.",
    descriptionHi: "शब्द गायब होने से पहले उन्हें टाइप करके निशाना साधें।",
    plays: "7.3K Plays",
    rating: "4.6",
    difficulty: "Easy",
    difficultyHi: "आसान",
    categories: ["all", "word", "challenge"],
    icon: Crosshair,
    art: WordShooterArt,
  },
  {
    id: "space-typing",
    title: "Space Typing",
    titleHi: "स्पेस टाइपिंग",
    badge: "Adventure",
    badgeHi: "एडवेंचर",
    description: "Words on alien ships. Defend Earth by typing them correctly.",
    descriptionHi: "एलियन जहाजों पर शब्द। उन्हें सही टाइप करके पृथ्वी की रक्षा करें।",
    plays: "5.9K Plays",
    rating: "4.6",
    difficulty: "Medium",
    difficultyHi: "मध्यम",
    categories: ["all", "speed", "special"],
    icon: Rocket,
    art: SpaceTypingArt,
  },
  {
    id: "zombie-typing",
    title: "Zombie Typing",
    titleHi: "ज़ोंबी टाइपिंग",
    badge: "Survival",
    badgeHi: "सर्वाइवल",
    description: "Type words to defeat zombies before they reach you.",
    descriptionHi: "ज़ोंबी आप तक पहुँचें उससे पहले शब्द टाइप करके उन्हें हराएं।",
    plays: "6.8K Plays",
    rating: "4.7",
    difficulty: "Hard",
    difficultyHi: "कठिन",
    categories: ["all", "challenge", "word"],
    icon: Skull,
    art: ZombieTypingArt,
  },
  {
    id: "word-marathon",
    title: "Word Marathon",
    titleHi: "वर्ड मैराथन",
    badge: "Endurance",
    badgeHi: "सहनशक्ति",
    description: "Type as many words as you can in 60 seconds.",
    descriptionHi: "60 सेकंड में जितने अधिक हो सके उतने शब्द टाइप करें।",
    plays: "15.2K Plays",
    rating: "4.8",
    difficulty: "Medium",
    difficultyHi: "मध्यम",
    categories: ["all", "speed", "challenge"],
    icon: Timer,
    art: WordMarathonArt,
  },
];

const CATEGORY_TABS: {
  id: GameCategory;
  label: string;
  labelHi: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "all", label: "All Games", labelHi: "सभी गेम्स", icon: LayoutGrid },
  { id: "speed", label: "Speed Games", labelHi: "स्पीड गेम्स", icon: Zap },
  { id: "word", label: "Word Games", labelHi: "वर्ड गेम्स", icon: Target },
  { id: "challenge", label: "Challenge", labelHi: "चैलेंज", icon: Swords },
  { id: "multiplayer", label: "Multiplayer", labelHi: "मल्टीप्लेयर", icon: Users },
  { id: "special", label: "Special", labelHi: "स्पेशल", icon: Layers },
];

const LEADERBOARD_DATA: Record<
  LeaderboardTab,
  { name: string; wpm: number; accuracy: number; initials: string; color: string }[]
> = {
  today: [
    { name: "Ankit Verma", wpm: 78, accuracy: 99, initials: "AV", color: "bg-sky-100 text-sky-700" },
    { name: "Priya Singh", wpm: 72, accuracy: 98, initials: "PS", color: "bg-rose-100 text-rose-700" },
    { name: "Rahul Yadav", wpm: 69, accuracy: 97, initials: "RY", color: "bg-amber-100 text-amber-700" },
  ],
  week: [
    { name: "Priya Singh", wpm: 84, accuracy: 99, initials: "PS", color: "bg-rose-100 text-rose-700" },
    { name: "Ankit Verma", wpm: 81, accuracy: 98, initials: "AV", color: "bg-sky-100 text-sky-700" },
    { name: "Neha Gupta", wpm: 76, accuracy: 98, initials: "NG", color: "bg-emerald-100 text-emerald-700" },
  ],
  all: [
    { name: "Rohan Sharma", wpm: 96, accuracy: 99, initials: "RS", color: "bg-indigo-100 text-indigo-700" },
    { name: "Priya Singh", wpm: 89, accuracy: 99, initials: "PS", color: "bg-rose-100 text-rose-700" },
    { name: "Ankit Verma", wpm: 85, accuracy: 98, initials: "AV", color: "bg-sky-100 text-sky-700" },
  ],
};

const formatShortDate = (date: Date) =>
  date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

const GamesHub: React.FC<GamesHubProps> = ({ onSelectGame }) => {
  const { isHindi } = useLanguage();
  const { profile } = useStudent();

  const [activeCategory, setActiveCategory] = useState<GameCategory>("all");
  const [range, setRange] = useState<"7" | "30">("7");
  const [leaderboardTab, setLeaderboardTab] = useState<LeaderboardTab>("today");

  const stats = useMemo(() => {
    const progress = getProgressData();
    const gameRecords = progress.tests.filter((t) => t.type === "game");
    const sourceRecords = gameRecords.length > 0 ? gameRecords : progress.tests;

    const bestSpeed =
      sourceRecords.length > 0
        ? Math.max(...sourceRecords.map((r) => r.wpm || 0))
        : profile?.bestWpm || 0;
    const bestAccuracy =
      sourceRecords.length > 0
        ? Math.max(...sourceRecords.map((r) => r.accuracy || 0))
        : profile?.bestAccuracy || 0;
    const gamesPlayed = gameRecords.length;

    const avgSpeed =
      sourceRecords.length > 0
        ? Math.round(sourceRecords.reduce((a, b) => a + (b.wpm || 0), 0) / sourceRecords.length)
        : bestSpeed;
    const avgAccuracy =
      sourceRecords.length > 0
        ? Math.round(
            sourceRecords.reduce((a, b) => a + (b.accuracy || 0), 0) / sourceRecords.length
          )
        : bestAccuracy;

    // Streak: count unique consecutive days ending today with at least one game/test
    const uniqueDays = new Set(
      sourceRecords.map((r) => new Date(r.timestamp).toISOString().slice(0, 10))
    );
    let streak = 0;
    const cursor = new Date();
    while (uniqueDays.has(cursor.toISOString().slice(0, 10))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    // Daily challenge: games played today with 90%+ accuracy
    const todayKey = new Date().toISOString().slice(0, 10);
    const challengeDone = Math.min(
      3,
      gameRecords.filter(
        (r) =>
          new Date(r.timestamp).toISOString().slice(0, 10) === todayKey &&
          (r.accuracy || 0) >= 90
      ).length
    );

    // Chart data for last N days
    const daysCount = Number(range);
    const chartPoints: { date: string; wpm: number }[] = [];
    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayKey = d.toISOString().slice(0, 10);
      const dayRecords = sourceRecords.filter(
        (r) => new Date(r.timestamp).toISOString().slice(0, 10) === dayKey
      );
      if (dayRecords.length > 0) {
        const dayAvg = Math.round(
          dayRecords.reduce((a, b) => a + (b.wpm || 0), 0) / dayRecords.length
        );
        chartPoints.push({ date: formatShortDate(d), wpm: dayAvg });
      } else {
        chartPoints.push({ date: formatShortDate(d), wpm: 0 });
      }
    }

    const hasRealChartData = chartPoints.some((p) => p.wpm > 0);
    const finalChartData = hasRealChartData
      ? chartPoints
      : [
          { date: formatShortDate(new Date(Date.now() - 6 * 86400000)), wpm: 12 },
          { date: formatShortDate(new Date(Date.now() - 5 * 86400000)), wpm: 18 },
          { date: formatShortDate(new Date(Date.now() - 4 * 86400000)), wpm: 24 },
          { date: formatShortDate(new Date(Date.now() - 3 * 86400000)), wpm: 28 },
          { date: formatShortDate(new Date(Date.now() - 2 * 86400000)), wpm: 34 },
          { date: formatShortDate(new Date(Date.now() - 1 * 86400000)), wpm: 38 },
          { date: formatShortDate(new Date()), wpm: 42 },
        ];

    return {
      bestSpeed: bestSpeed || 0,
      bestAccuracy: bestAccuracy || 0,
      gamesPlayed,
      streak,
      avgSpeed: avgSpeed || 0,
      avgAccuracy: avgAccuracy || 0,
      challengeDone,
      chartData: finalChartData,
    };
  }, [profile?.bestAccuracy, profile?.bestWpm, range]);

  const filteredGames = useMemo(() => {
    if (activeCategory === "all") return GAMES_LIST;
    return GAMES_LIST.filter((game) => game.categories.includes(activeCategory));
  }, [activeCategory]);

  const userDisplayShort = useMemo(() => {
    if (!profile?.displayName) return "You";
    const firstName = profile.displayName.trim().split(/\s+/)[0];
    return `You (${firstName})`;
  }, [profile?.displayName]);

  const userInitials = useMemo(() => {
    const name = profile?.displayName?.trim() || "YO";
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("");
  }, [profile?.displayName]);

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Top Header Row: Title + 4 Compact Stat Cards */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5 mb-6">
        <div className="flex items-center gap-4 min-w-0">
          <div className="h-14 w-14 rounded-2xl bg-[#dbeafe] dark:bg-primary/15 flex items-center justify-center shrink-0">
            <Gamepad2 className="h-7 w-7 text-[#2563eb] dark:text-primary" />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-[30px] font-bold tracking-tight text-foreground leading-tight">
              {isHindi ? "टाइपिंग गेम्स" : "Typing Games"}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5 leading-snug">
              {isHindi
                ? "इंटरैक्टिव गेम्स के साथ टाइपिंग सीखें। अपनी स्पीड, सटीकता और फोकस सुधारें।"
                : "Learn typing with interactive games. Improve your speed, accuracy and focus."}
            </p>
          </div>
        </div>

        {/* 4 Stat Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
          <div className="bg-card border border-border/80 rounded-2xl px-4 py-3 flex items-center gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] min-w-[145px]">
            <Zap className="h-6 w-6 text-[#162336] dark:text-primary shrink-0 fill-current/10" />
            <div>
              <div className="flex items-baseline gap-1 leading-none">
                <span className="text-xl font-bold text-foreground">{stats.bestSpeed}</span>
                <span className="text-xs font-semibold text-foreground/80">WPM</span>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                {isHindi ? "सर्वश्रेष्ठ गति" : "Best Speed"}
              </p>
            </div>
          </div>

          <div className="bg-card border border-border/80 rounded-2xl px-4 py-3 flex items-center gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] min-w-[145px]">
            <Target className="h-6 w-6 text-[#162336] dark:text-sky-400 shrink-0" />
            <div>
              <div className="leading-none">
                <span className="text-xl font-bold text-foreground">{stats.bestAccuracy}%</span>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                {isHindi ? "सर्वश्रेष्ठ सटीकता" : "Best Accuracy"}
              </p>
            </div>
          </div>

          <div className="bg-card border border-border/80 rounded-2xl px-4 py-3 flex items-center gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] min-w-[145px]">
            <Gamepad2 className="h-6 w-6 text-[#162336] dark:text-indigo-400 shrink-0" />
            <div>
              <div className="leading-none">
                <span className="text-xl font-bold text-foreground">{stats.gamesPlayed}</span>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                {isHindi ? "खेले गए गेम्स" : "Games Played"}
              </p>
            </div>
          </div>

          <div className="bg-card border border-border/80 rounded-2xl px-4 py-3 flex items-center gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] min-w-[138px]">
            <Flame className="h-6 w-6 text-orange-500 fill-orange-400 shrink-0" />
            <div>
              <div className="leading-none">
                <span className="text-xl font-bold text-foreground">{stats.streak}</span>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                {isHindi ? "विन स्ट्रीक" : "Win Streak"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-1 mb-6">
        {CATEGORY_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeCategory === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveCategory(tab.id)}
              className={`h-10 px-4 rounded-xl text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap border transition-all duration-150 shrink-0 ${
                isActive
                  ? "bg-[#162336] text-white border-[#162336] shadow-sm dark:bg-primary dark:border-primary dark:text-primary-foreground"
                  : "bg-card text-foreground/85 border-border/80 hover:bg-muted/60 hover:border-border"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{isHindi ? tab.labelHi : tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Games Card Grid (3 columns on desktop) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 mb-6">
        {filteredGames.map((game) => {
          const Icon = game.icon;
          const Art = game.art;
          return (
            <div
              key={game.id}
              onClick={() => onSelectGame(game.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectGame(game.id);
                }
              }}
              className="group bg-card rounded-2xl border border-border/80 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-primary/40 transition-all duration-200 flex flex-col justify-between cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {/* Top content + Right Illustration */}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-muted flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="h-5 w-5 text-[#162336] dark:text-foreground" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-[17px] font-bold text-foreground leading-snug group-hover:text-[#2563eb] dark:group-hover:text-primary transition-colors">
                        {isHindi ? game.titleHi : game.title}
                      </h2>
                      <span className="inline-flex items-center px-2.5 py-0.5 mt-1 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-muted text-slate-600 dark:text-muted-foreground">
                        {isHindi ? game.badgeHi : game.badge}
                      </span>
                    </div>
                  </div>
                  <p className="text-[13px] text-muted-foreground leading-relaxed mt-3.5 line-clamp-2">
                    {isHindi ? game.descriptionHi : game.description}
                  </p>
                </div>

                {/* Right Bespoke Illustration */}
                <div className="hidden sm:flex items-center justify-center shrink-0 -mr-1">
                  <Art />
                </div>
              </div>

              {/* Bottom Meta Row + Play Now Button */}
              <div className="flex items-center justify-between gap-2 mt-5 pt-1">
                <div className="flex items-center gap-3 text-xs text-muted-foreground font-medium flex-wrap">
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <Gamepad2 className="h-3.5 w-3.5 text-foreground/70" />
                    {game.plays}
                  </span>
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <Star className="h-3.5 w-3.5 text-foreground/70" />
                    {game.rating}
                  </span>
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <Signal className="h-3.5 w-3.5 text-foreground/70" />
                    {isHindi ? game.difficultyHi : game.difficulty}
                  </span>
                </div>

                <Button
                  type="button"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectGame(game.id);
                  }}
                  className="bg-[#162336] hover:bg-[#1f314a] dark:bg-primary dark:hover:bg-primary/90 text-white rounded-lg px-4 h-9 text-xs font-semibold gap-1.5 shrink-0"
                >
                  <Play className="h-3.5 w-3.5 fill-current/20" />
                  {isHindi ? "अभी खेलें" : "Play Now"}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom 3-Column Row: Daily Challenge + Game Progress + Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.2fr_1fr] gap-5">
        {/* 1. Daily Game Challenge */}
        <div className="bg-card rounded-2xl border border-border/80 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <Target className="h-5 w-5 text-[#162336] dark:text-primary shrink-0" />
                <h3 className="text-[16px] font-bold text-foreground truncate">
                  {isHindi ? "दैनिक गेम चैलेंज" : "Daily Game Challenge"}
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-200/80 dark:border-amber-500/30 text-amber-700 dark:text-amber-300 text-[11px] font-semibold whitespace-nowrap shrink-0">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                +50 Points
              </span>
            </div>

            <p className="text-sm text-muted-foreground leading-relaxed mb-5">
              {isHindi
                ? "90%+ सटीकता के साथ कोई भी 3 गेम खेलें और 50 पॉइंट्स कमाएं।"
                : "Play any 3 games with 90%+ accuracy and earn 50 points."}
            </p>

            {/* Progress Bar */}
            <div className="flex items-center gap-3 mb-5">
              <div className="flex-1 h-2.5 rounded-full bg-slate-100 dark:bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#2563eb] transition-all duration-500"
                  style={{ width: `${Math.max(12, (stats.challengeDone / 3) * 100)}%` }}
                />
              </div>
              <span className="text-xs font-semibold text-foreground shrink-0">
                {stats.challengeDone} / 3
              </span>
            </div>
          </div>

          <Button
            type="button"
            onClick={() => onSelectGame("falling-words")}
            className="w-full h-11 rounded-xl bg-[#162336] hover:bg-[#1f314a] dark:bg-primary dark:hover:bg-primary/90 text-white text-sm font-semibold gap-2"
          >
            <Play className="h-4 w-4" />
            {isHindi ? "चैलेंज शुरू करें" : "Start Challenge"}
          </Button>
        </div>

        {/* 2. Your Game Progress (Recharts Area Chart) */}
        <div className="bg-card rounded-2xl border border-border/80 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <BarChart3 className="h-5 w-5 text-[#162336] dark:text-primary shrink-0" />
              <h3 className="text-[16px] font-bold text-foreground truncate">
                {isHindi ? "आपकी गेम प्रगति" : "Your Game Progress"}
              </h3>
            </div>
            <Select value={range} onValueChange={(v) => setRange(v as "7" | "30")}>
              <SelectTrigger className="w-[125px] h-8 text-xs rounded-lg border-border/80">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 Days</SelectItem>
                <SelectItem value="30">Last 30 Days</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch gap-4 flex-1 min-h-[168px]">
            {/* Area Chart */}
            <div className="flex-1 min-w-0 h-[170px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={stats.chartData}
                  margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="gameWpmGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="hsl(var(--border))"
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                    axisLine={false}
                    tickLine={false}
                    interval={range === "30" ? 6 : 0}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "10px",
                      fontSize: "12px",
                    }}
                    formatter={(val: number) => [`${val} WPM`, "Speed"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="wpm"
                    stroke="#2563eb"
                    strokeWidth={2.25}
                    fill="url(#gameWpmGradient)"
                    dot={{ r: 3.5, fill: "#2563eb", stroke: "#ffffff", strokeWidth: 1.5 }}
                    activeDot={{ r: 5, fill: "#1d4ed8" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Right stacked summary boxes */}
            <div className="flex sm:flex-col gap-3 sm:w-[116px] shrink-0 justify-center">
              <div className="flex-1 sm:flex-none bg-slate-50 dark:bg-muted/50 border border-border/70 rounded-xl px-3 py-3 text-center">
                <div className="flex items-baseline justify-center gap-1 leading-none">
                  <span className="text-lg font-bold text-foreground">
                    {stats.avgSpeed || 42}
                  </span>
                  <span className="text-[11px] font-semibold text-foreground/80">WPM</span>
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {isHindi ? "औसत गति" : "Avg. Speed"}
                </p>
              </div>
              <div className="flex-1 sm:flex-none bg-slate-50 dark:bg-muted/50 border border-border/70 rounded-xl px-3 py-3 text-center">
                <div className="leading-none">
                  <span className="text-lg font-bold text-foreground">
                    {stats.avgAccuracy || 97}%
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {isHindi ? "औसत सटीकता" : "Avg. Accuracy"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Leaderboard (Games) */}
        <div className="bg-card rounded-2xl border border-border/80 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col">
          <div className="flex items-center gap-2.5 mb-3.5">
            <Trophy className="h-5 w-5 text-[#162336] dark:text-amber-400 shrink-0" />
            <h3 className="text-[16px] font-bold text-foreground">
              {isHindi ? "लीडरबोर्ड (गेम्स)" : "Leaderboard (Games)"}
            </h3>
          </div>

          {/* Segmented tabs */}
          <div className="grid grid-cols-3 gap-1.5 bg-slate-100/80 dark:bg-muted/60 p-1 rounded-xl mb-3.5">
            {(
              [
                { id: "today", label: isHindi ? "आज" : "Today" },
                { id: "week", label: isHindi ? "इस सप्ताह" : "This Week" },
                { id: "all", label: isHindi ? "सभी समय" : "All Time" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setLeaderboardTab(t.id)}
                className={`h-8 rounded-lg text-xs font-semibold transition-all ${
                  leaderboardTab === t.id
                    ? "bg-[#162336] text-white shadow-sm dark:bg-primary dark:text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Ranks */}
          <div className="space-y-1.5 flex-1">
            {LEADERBOARD_DATA[leaderboardTab].map((player, index) => {
              const badgeColor =
                index === 0
                  ? "bg-amber-100 text-amber-700 border-amber-300"
                  : index === 1
                    ? "bg-slate-200 text-slate-700 border-slate-300"
                    : "bg-orange-100 text-orange-700 border-orange-300";
              return (
                <div
                  key={player.name}
                  className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`h-6 w-6 rounded-full border text-[11px] font-bold flex items-center justify-center shrink-0 ${badgeColor}`}
                    >
                      {index + 1}
                    </span>
                    <div
                      className={`h-7 w-7 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${player.color}`}
                    >
                      {player.initials}
                    </div>
                    <span className="text-sm font-medium text-foreground truncate">
                      {player.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-3.5 text-xs font-semibold shrink-0">
                    <span className="text-foreground">{player.wpm} WPM</span>
                    <span className="text-muted-foreground w-8 text-right">
                      {player.accuracy}%
                    </span>
                  </div>
                </div>
              );
            })}

            {/* Current User Highlighted Row */}
            <div className="flex items-center justify-between gap-2 px-2.5 py-2.5 rounded-xl bg-[#dbeafe]/75 dark:bg-primary/15 border border-[#bfdbfe]/80 dark:border-primary/25 mt-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="h-6 w-6 text-xs font-bold text-foreground flex items-center justify-center shrink-0">
                  4
                </span>
                <div className="h-7 w-7 rounded-full bg-[#2563eb] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  {userInitials}
                </div>
                <span className="text-sm font-semibold text-foreground truncate">
                  {userDisplayShort}
                </span>
              </div>
              <div className="flex items-center gap-3.5 text-xs font-bold shrink-0">
                <span className="text-foreground">{stats.bestSpeed || 66} WPM</span>
                <span className="text-foreground/80 w-8 text-right">
                  {stats.bestAccuracy || 96}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GamesHub;
